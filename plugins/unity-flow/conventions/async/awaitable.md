---
summary: Unity 6 Awaitable with CancellationToken.
---

## Rules

- [ ] `async Awaitable` / `Awaitable<T>`; every async method takes a `CancellationToken` last.
- [ ] MonoBehaviour-owned work passes `destroyCancellationToken`; `async void` only at Unity entry points, catching `OperationCanceledException`.
- [ ] `Awaitable.WaitForSecondsAsync` is scaled time: use unscaled waits when `timeScale` may be 0.

## Patterns

`await Awaitable.NextFrameAsync(ct);` `await Awaitable.WaitForSecondsAsync(0.2f, ct);` `await Awaitable.FromAsyncOperation(op, ct);`

## Translate

Nothing to translate: flow skill examples use Awaitable.

## Detect

- `Awaitable` in game code; no UniTask package.
