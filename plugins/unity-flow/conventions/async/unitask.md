---
summary: Cysharp UniTask (allocation-free async) with CancellationToken.
---

## Rules

- [ ] `async UniTask` / `UniTask<T>`; never mix `Awaitable` or `Task` into game code.
- [ ] Every async method takes a `CancellationToken`; MonoBehaviour work uses `this.GetCancellationTokenOnDestroy()` (or `destroyCancellationToken`).
- [ ] Fire-and-forget only via `.Forget()` on a UniTask whose exceptions are handled; `async UniTaskVoid` for entry points.
- [ ] Timescale-independent waits: `UniTask.Delay(ms, ignoreTimeScale: true, cancellationToken: ct)` or `DelayType.UnscaledDeltaTime`.

## Patterns

```csharp
private async UniTask PlayIntroAsync(CancellationToken ct)
{
    await UniTask.Delay(TimeSpan.FromSeconds(0.5f), ignoreTimeScale: true, cancellationToken: ct);
    await SceneManager.LoadSceneAsync("Gameplay").ToUniTask(cancellationToken: ct);
    await UniTask.NextFrame(ct);
}
```

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `async Awaitable` / `Awaitable<T>` | `async UniTask` / `UniTask<T>` |
| `Awaitable.WaitForSecondsAsync(s, ct)` | `UniTask.Delay(TimeSpan.FromSeconds(s), cancellationToken: ct)` |
| `Awaitable.NextFrameAsync(ct)` | `UniTask.NextFrame(ct)` |
| `Awaitable.FromAsyncOperation(op, ct)` | `op.ToUniTask(cancellationToken: ct)` |
| `await request.SendWebRequest()` | `await request.SendWebRequest().ToUniTask(cancellationToken: ct)` |
| `async void Start()` | `async UniTaskVoid Start()` or `StartAsync().Forget()` |

## Detect

- `com.cysharp.unitask` in `Packages/manifest.json`; `using Cysharp.Threading.Tasks` in game code.
