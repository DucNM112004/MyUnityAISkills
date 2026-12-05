---
summary: Unity Gaming Services — Authentication, Cloud Code (C# modules), Cloud Save, Leaderboards, Remote Config — through the official SDKs.
---

## Rules

- [ ] Call services through their SDK service singletons (`AuthenticationService.Instance`, `CloudSaveService.Instance`, `LeaderboardsService.Instance`, Cloud Code generated bindings) wrapped behind a small project interface, so gameplay code does not depend on SDK types.
- [ ] Initialise `UnityServices.InitializeAsync()` and sign in once, in the launcher/boot flow, before any service call; handle "not signed in" and offline explicitly.
- [ ] Server-authoritative logic (rewards, leaderboards scores, anti-cheat checks) lives in Cloud Code modules, not on the client. The client only requests.
- [ ] Cloud Code module changes: keep request/response DTOs in sync with the generated bindings (regenerate bindings after module changes) and run the module's own tests (`dotnet test`).
- [ ] Never ship service-account keys or admin secrets in the client or in tracked files; Cloud Code reads secrets from UGS Secret Manager or environment.
- [ ] Every service call can fail: wrap in try/catch for the SDK's exception types, map to player-facing messages, never block gameplay on a non-critical call.

## Patterns

```csharp
public interface ILeaderboardApi
{
    UniTask<double> SubmitScoreAsync(string leaderboardId, double score, CancellationToken ct);
}
```

Wrap the SDK call in the implementation; check the exact SDK method names against the installed package version `[UNVERIFIED]`, and copy patterns from existing service calls in the project first.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `BackendHttp` + `UnityWebRequest` | UGS SDK calls / Cloud Code bindings behind an interface |
| Server project's OpenAPI/protobuf contract | Cloud Code module DTOs + generated bindings |
| Go server tests | `dotnet test` on the Cloud Code solution |

## Detect

- `com.unity.services.*` packages (cloudcode, cloudsave, leaderboards, authentication); `.ccmr` Cloud Code module references; a C# Cloud Code solution in the repo.
