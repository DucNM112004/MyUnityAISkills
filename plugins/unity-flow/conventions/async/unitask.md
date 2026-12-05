---
summary: Cysharp UniTask (allocation-free async) with CancellationToken.
---

## Rules

- [ ] `async UniTask` / `UniTask<T>`; never mix `Awaitable` or `Task` into game code (`Task` only at third-party API edges, converted with `.AsUniTask()`).
- [ ] No `async void`. Entry points that cannot return a task (UI button handlers, Unity messages, overridden `void` hooks) call `DoThingAsync(ct).Forget()`, or are `async UniTaskVoid`.
- [ ] Every async method takes a `CancellationToken` as its last parameter and passes it to every await (`cancellationToken: ct`).
- [ ] Token source matches the object's lifetime:
  - destroyed objects: `destroyCancellationToken` (or `this.GetCancellationTokenOnDestroy()`);
  - **pooled or re-enabled objects** (never destroyed between uses): a `CancellationTokenSource` created on enable and cancelled + disposed on disable (under `architecture: dacodelaac`: `DoEnable` / `DoDisable`);
  - timeouts: `CancellationTokenSource.CreateLinkedTokenSource(ct)` + `cts.CancelAfterSlim(TimeSpan, DelayType.UnscaledDeltaTime)`.
- [ ] Cancellation is not an error: let `OperationCanceledException` propagate, or use `.SuppressCancellationThrow()` where the caller just stops. Never `catch (Exception)` that swallows cancellation.
- [ ] Waits that must ignore hitstop/pause: `UniTask.Delay(ms, ignoreTimeScale: true, cancellationToken: ct)` or `DelayType.UnscaledDeltaTime`.
- [ ] Parallel work: `UniTask.WhenAll(a, b)` / `UniTask.WhenAny`; no unawaited sibling tasks.
- [ ] Bridges: Addressables `handle.ToUniTask(cancellationToken: ct)` (enabled automatically when Addressables is installed); DOTween `tween.ToUniTask(cancellationToken: ct)` needs the `UNITASK_DOTWEEN_SUPPORT` scripting define; `AsyncOperation.ToUniTask(cancellationToken: ct)`.

## Patterns

```csharp
private async UniTask PlayIntroAsync(CancellationToken ct)
{
    await UniTask.Delay(TimeSpan.FromSeconds(0.5f), ignoreTimeScale: true, cancellationToken: ct);
    await SceneManager.LoadSceneAsync("Gameplay").ToUniTask(cancellationToken: ct);
    await UniTask.NextFrame(ct);
}
```

Pooled object (no destroy between uses):

```csharp
private CancellationTokenSource _lifetimeCts;

private void OnEnable()
{
    _lifetimeCts = new CancellationTokenSource();
    BlinkAsync(_lifetimeCts.Token).Forget();
}

private void OnDisable()
{
    _lifetimeCts.Cancel();
    _lifetimeCts.Dispose();
    _lifetimeCts = null;
}
```

Timeout around a network call:

```csharp
using (var cts = CancellationTokenSource.CreateLinkedTokenSource(ct))
{
    cts.CancelAfterSlim(TimeSpan.FromSeconds(10), DelayType.UnscaledDeltaTime);
    (bool canceled, Profile profile) = await _api.GetProfileAsync(cts.Token).SuppressCancellationThrow();
    if (canceled)
    {
        ShowRetry();
        return;
    }
    Show(profile);
}
```

API checked against UniTask 2.x source (`UniTask.Delay`, `NextFrame`, `WhenAll`, `SuppressCancellationThrow`, `CancelAfterSlim`, `GetCancellationTokenOnDestroy`, Addressables/DOTween `ToUniTask`).

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `async Awaitable` / `Awaitable<T>` | `async UniTask` / `UniTask<T>` |
| `Awaitable.WaitForSecondsAsync(s, ct)` | `UniTask.Delay(TimeSpan.FromSeconds(s), cancellationToken: ct)` |
| `Awaitable.NextFrameAsync(ct)` | `UniTask.NextFrame(ct)` |
| `Awaitable.FromAsyncOperation(op, ct)` | `op.ToUniTask(cancellationToken: ct)` |
| `await request.SendWebRequest()` | `await request.SendWebRequest().ToUniTask(cancellationToken: ct)` |
| `await handle.Task` (Addressables) | `await handle.ToUniTask(cancellationToken: ct)` |
| `async void Start()` | `async UniTaskVoid Start()` or `StartAsync(destroyCancellationToken).Forget()` |
| `Task.WhenAll(...)` | `UniTask.WhenAll(...)` |

## Detect

- `com.cysharp.unitask` in `Packages/manifest.json`; `using Cysharp.Threading.Tasks` in game code.
