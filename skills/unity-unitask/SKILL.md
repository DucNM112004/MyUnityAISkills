---
name: unity-unitask
description: Traps of the UniTask package (Cysharp.Threading.Tasks) in Unity — lifetime and cancellation, fire-and-forget, awaiting twice, timeouts, time scale, PlayerLoop timing, threads, tests and Editor use. Use when writing, changing or reviewing code that uses UniTask, UniTaskVoid, GetCancellationTokenOnDestroy, .Forget() or other Cysharp.Threading.Tasks APIs.
---

# UniTask: traps

Checked against UniTask 2.5.11 (its README, December 2026). Read the project's version: `com.cysharp.unitask` in `Packages/manifest.json` is usually a git URL whose `#<tag>` is the version (no tag: see `Packages/packages-lock.json`), or the package was imported under `Assets/Plugins/UniTask`; if it is much older, say so before using an API below. Engine rules (main thread, no blocking waits, async outliving its object) are in `.claude/skills/unity/SKILL.md` and still apply. The project's own conventions win.

Each item: the rule, what goes wrong, the safe way.

## Lifetime and cancellation

- **A UniTask does not stop with its GameObject.** It runs on the PlayerLoop, not on the MonoBehaviour: unlike a coroutine it keeps going when the object is disabled or destroyed, and then touches a destroyed object. → every async method that can outlive its caller takes a `CancellationToken` as its last parameter and passes it down to every await; the root passes `destroyCancellationToken` (Unity 2022.2+) or `this.GetCancellationTokenOnDestroy()`, or the project's own token (one cancelled in `OnDisable` when work must stop on disable).
- **Cancelling stops the await, not always the work.** `WithCancellation` / `ToUniTask(cancellationToken: …)` end the await with `OperationCanceledException`; an operation like a scene load still finishes. Do not assume cancelled means undone.
- **Player-loop methods notice cancellation late.** `UniTask.Delay`, `Yield` and similar check the token on the next PlayerLoop step, not when it fires. → `cancelImmediately: true` only where that frame matters (it costs more).
- **Cancellation is an exception, and `catch (Exception)` eats it.** A broad catch turns a cancel into "carry on", so code after it runs on a destroyed object. → filter: `catch (Exception ex) when (ex is not OperationCanceledException)`, or catch `OperationCanceledException` first and return. Where throwing is too costly, `SuppressCancellationThrow()` on the first awaited call returns `(isCanceled, result)`.

## Fire and forget

- **No `async void`.** It runs outside UniTask's error handling. → `async UniTaskVoid` for fire-and-forget methods, `UniTask.Action(async () => …)` / `UniTask.UnityAction(async () => …)` for event and `onClick` lambdas.
- **Never drop a UniTask silently.** A call that is neither awaited nor ended with `.Forget()` hides its failure and gets warning CS4014. → `await` it, or call `.Forget()` on purpose. Unhandled exceptions from forgotten tasks go to `UniTaskScheduler.UnobservedTaskException` (logged by default; `OperationCanceledException` is ignored there), so a forgotten task that should not fail silently catches and handles its own errors.

## Awaiting

- **Await a UniTask once.** Awaiting the same instance twice throws (it is pooled, like `ValueTask`); so does reading its result twice. → `.Preserve()` for several awaits of one result, `UniTask.Lazy` for a field, `UniTaskCompletionSource` for many awaiters.
- **Timeouts:** never `CancellationTokenSource.CancelAfter` (it uses a thread timer). → `CancelAfterSlim(TimeSpan)`, or a reused `TimeoutController`; combine with another token through `CreateLinkedTokenSource`. Avoid `.Timeout()`: it stops waiting but does not stop the task.
- **Time scale:** `UniTask.Delay` uses scaled time by default, so it freezes at `Time.timeScale = 0`. → `ignoreTimeScale: true` or `DelayType.Realtime` for pause menus and UI during pause.
- **Frames:** `UniTask.Yield()` resumes at the next run of its PlayerLoop timing, which can be the same frame; `UniTask.NextFrame()` always waits for the next frame. `PlayerLoopTiming.Update` runs before `MonoBehaviour.Update`. `PlayerLoopTiming.LastPostLateUpdate` is not `WaitForEndOfFrame`: for screen captures and `ReadPixels` use `UniTask.WaitForEndOfFrame()` (Unity 2023.1+), or `UniTask.WaitForEndOfFrame(this)` with a MonoBehaviour on older versions.
- **Scene loads:** awaiting `SceneManager.LoadSceneAsync(...)` directly resumes at Unity's native timing; through `WithCancellation` / `ToUniTask` it resumes at a UniTask timing, so the new scene's `Start` order relative to your code differs. Keep the one the existing code uses.

## Threads and platforms

- `UniTask.RunOnThreadPool` (not the obsolete `UniTask.Run`) and `SwitchToThreadPool` leave the main thread; no Unity API until `await UniTask.SwitchToMainThread()`. Thread pools do not work on WebGL.
- **Startup:** UniTask injects its PlayerLoop in a `BeforeSceneLoad` initializer, whose order is not defined. Code that awaits UniTask in its own `BeforeSceneLoad` method may run before it is ready; the Entities package can also replace the PlayerLoop. `PlayerLoopHelper.IsInjectedUniTaskPlayerLoop()` tells; the README shows how to re-initialize.
- **Optional integrations** live in their own assemblies: Addressables and TextMeshPro turn on by themselves; DOTween needs the scripting define `UNITASK_DOTWEEN_SUPPORT`. A compile error on awaiting a tween usually means the define is missing: ask before adding it (Project Settings change).

## Tests and the Editor

- `[UnityTest]` needs an `IEnumerator`: wrap async tests as `UniTask.ToCoroutine(async () => { … })`.
- In Edit mode all PlayerLoop timings run on `EditorApplication.update`, and `Delay` switches to real time.
- A batchmode run with `-quit` stops after one frame, so Editor code awaiting UniTask never finishes; such runs end with `EditorApplication.Exit(0)` instead.
- Leaks: the **Window → UniTask Tracker** lists running tasks (turn tracking and stack traces off again after; they are slow). Suggest it to the user when a task seems to run forever.
