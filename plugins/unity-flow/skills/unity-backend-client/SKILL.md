---
name: unity-backend-client
description: Unity client code that talks to the game server — typed API clients behind interfaces, UnityWebRequest with Awaitable and cancellation, auth tokens, retries with backoff, error-code mapping, WebSocket sessions, and consuming the server project's contract (OpenAPI/JSON or protobuf). Use when a Unity feature calls a backend, sends/receives network messages, logs in, syncs data, or when the contract version changes.
---

# Unity Backend Client

Read `backend` in `docs/ProjectConfig.yaml` and the feature spec's **API contract** section. The **server project owns the contract**: the client never invents endpoints, fields or error codes. If the spec's contract is missing or unclear, stop and resolve it with the server side first.

## Layers

```
Feature logic ──uses──▶ IShopApi (interface, in Core or the feature)  ◀── fake in tests
                              ▲
                        ShopApi (HTTP impl) ──▶ BackendHttp (transport: auth, retries, errors, JSON)
```

- Gameplay and UI code depend on **specific interfaces** (`IShopApi.Buy`), never on `UnityWebRequest` or URLs.
- One transport class owns base URL, headers, token, timeouts, retries and error mapping.
- Tests use a hand-written fake `IShopApi` (see `tdd` mocking guidance). No real network in tests.

## Contract → C# types

| `contract_format` | How the client gets types |
|---|---|
| `openapi` | Generate C# DTOs from the server's OpenAPI file, or hand-write them in `backend.contract_copy` with the contract version in a header comment. Serialize with Newtonsoft JSON (`com.unity.nuget.newtonsoft-json`) or `JsonUtility` for simple flat types. |
| `protobuf` | Generate C# from the server's `.proto` files with `protoc --csharp_out` into `backend.contract_copy`; reference `Google.Protobuf.dll` as a precompiled assembly. Check IL2CPP/AOT notes for the version you use (`[UNVERIFIED]`). |

Record the contract version the client was built against in one constant (`ContractVersion.Current = "1.3"`) and send it in a header so the server can reject incompatible clients.

## HTTP transport (Unity 6, Awaitable)

```csharp
using System;
using System.Text;
using System.Threading;
using UnityEngine;
using UnityEngine.Networking;

namespace MyGame.Core.Backend
{
    public sealed class BackendException : Exception
    {
        public long Status { get; }
        public string Code { get; }   // contract error code, e.g. "ERR_INSUFFICIENT_FUNDS"

        public BackendException(long status, string code, string message) : base(message)
        {
            Status = status;
            Code = code;
        }
    }

    public sealed class BackendHttp
    {
        private const int MaxAttempts = 3;
        private readonly string _baseUrl;
        private readonly Func<string> _getToken;
        private readonly int _timeoutSeconds;

        public BackendHttp(string baseUrl, Func<string> getToken, int timeoutSeconds = 10)
        {
            _baseUrl = baseUrl.TrimEnd('/');
            _getToken = getToken;
            _timeoutSeconds = timeoutSeconds;
        }

        public async Awaitable<string> PostJsonAsync(string path, string json, string idempotencyKey, CancellationToken ct)
        {
            for (var attempt = 1; ; attempt++)
            {
                using var request = new UnityWebRequest(_baseUrl + path, UnityWebRequest.kHttpVerbPOST)
                {
                    uploadHandler = new UploadHandlerRaw(Encoding.UTF8.GetBytes(json)),
                    downloadHandler = new DownloadHandlerBuffer(),
                    timeout = _timeoutSeconds
                };
                request.SetRequestHeader("Content-Type", "application/json");
                request.SetRequestHeader("X-Contract-Version", ContractVersion.Current);
                request.SetRequestHeader("Idempotency-Key", idempotencyKey);
                var token = _getToken();
                if (!string.IsNullOrEmpty(token)) request.SetRequestHeader("Authorization", "Bearer " + token);

                await SendAsync(request, ct);

                if (request.result == UnityWebRequest.Result.Success) return request.downloadHandler.text;

                var retryable = request.result == UnityWebRequest.Result.ConnectionError
                    || request.responseCode == 429 || request.responseCode >= 500;
                if (!retryable || attempt >= MaxAttempts)
                {
                    throw new BackendException(request.responseCode,
                        ErrorCodeFrom(request.downloadHandler.text), request.error);
                }

                // Exponential backoff with jitter: ~0.5s, ~1s (+ up to 250 ms).
                var delay = 0.5f * (1 << (attempt - 1)) + UnityEngine.Random.Range(0f, 0.25f);
                await Awaitable.WaitForSecondsAsync(delay, ct);
            }
        }

        private static async Awaitable SendAsync(UnityWebRequest request, CancellationToken ct)
        {
            using (ct.Register(request.Abort))
            {
                await request.SendWebRequest();
            }
            ct.ThrowIfCancellationRequested();
        }

        private static string ErrorCodeFrom(string body)
        {
            // Parse the contract's error envelope, e.g. {"error":{"code":"ERR_X","message":"..."}}
            return string.IsNullOrEmpty(body) ? "ERR_NETWORK" : ErrorEnvelope.ParseCode(body);
        }
    }
}
```

Notes:
- Only retry **idempotent** requests, or POSTs with an `Idempotency-Key` the server honours (check the contract). Never blindly retry purchases.
- `Awaitable.WaitForSecondsAsync` is scaled time: if the game can pause (`timeScale = 0`) during requests, use an unscaled delay.
- `UnityWebRequest` must be used from the main thread; Awaitable continuations return there by default.
- `ErrorEnvelope` and `ContractVersion` are small types generated or hand-written from the contract.

## Typed API on top

```csharp
public interface IShopApi
{
    Awaitable<BuyResponse> BuyAsync(string itemId, CancellationToken ct);
}

public sealed class ShopApi : IShopApi
{
    private readonly BackendHttp _http;

    public ShopApi(BackendHttp http) => _http = http;

    public async Awaitable<BuyResponse> BuyAsync(string itemId, CancellationToken ct)
    {
        var body = JsonConvert.SerializeObject(new BuyRequest { ItemId = itemId });
        var json = await _http.PostJsonAsync("/v1/shop/buy", body, Guid.NewGuid().ToString("N"), ct);
        return JsonConvert.DeserializeObject<BuyResponse>(json);
    }
}
```

## Error handling in the game

Map each contract error code to what the player sees, in the presenter, not deep in the transport:

| Code | Player sees | Client action |
|---|---|---|
| `ERR_NETWORK` / timeout | "Connection problem" + Retry | keep local state, allow retry |
| `ERR_UNAUTHORIZED` | nothing (silent) | refresh token once, then re-login |
| `ERR_VERSION_UNSUPPORTED` | "Update required" | open store page |
| domain codes (`ERR_INSUFFICIENT_FUNDS`) | specific message | per spec |

Server is authoritative: show optimistic UI only where the spec allows, and roll back on error.

## Auth tokens

- Store refresh tokens with platform-secure storage where available; never in plain `PlayerPrefs` for anything valuable, and never log tokens (`GameDebug` included).
- Access token in memory only; refresh on `401` once, then fail to login.

## WebSocket / real-time

Unity has no built-in WebSocket client for all platforms. Pick a library per target (e.g. a maintained NativeWebSocket fork for WebGL support): `[UNVERIFIED]` until checked against the project's platforms. Whatever the library:
- Wrap it behind `IRealtimeSession` (`ConnectAsync`, `Send(message)`, `event MessageReceived`, `event Disconnected`).
- Dispatch received messages on the main thread (many libraries need a `DispatchMessageQueue()` call in `Update`).
- Heartbeat/ping per the contract; reconnect with backoff; resubscribe and resync state after reconnect.
- Decode protobuf/JSON once at the edge; gameplay sees typed messages.

## Environments

Base URLs per environment in a `BackendConfig` ScriptableObject (dev/staging/prod assets), selected per build. No URLs or keys in code. Local dev default: `backend.base_url_dev`.

## Tests

- Feature logic against fake `IShopApi` (EditMode).
- `BackendHttp` error mapping and retry policy: extract the decision ("retry? which code?") into a pure function and unit-test it.
- Contract drift: a test that deserializes the server's example payloads (copied with the contract) into the client DTOs.
