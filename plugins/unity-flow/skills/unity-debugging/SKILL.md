---
name: unity-debugging
description: Unity-specific debugging knowledge — the GameDebug logging wrapper, reading Editor and player logs, common Unity failure causes (execution order, destroyed objects, domain reload, timeScale, physics timing, IL2CPP stripping) and profiling. Use alongside /flow-core:debug for any Unity bug, error, exception, crash, or performance problem, and during project setup to generate GameDebug.
---

# Unity Debugging

The method (feedback loop → reproduce → hypotheses → instrument → fix → clean up) is `/flow-core:debug`. This skill is the Unity toolbox.

## Where the evidence is

| Source | Location (Windows) |
|---|---|
| Editor log | `%LOCALAPPDATA%\Unity\Editor\Editor.log` |
| Player log (Windows build) | `%USERPROFILE%\AppData\LocalLow\<Company>\<Product>\Player.log` |
| Android device | `adb logcat -s Unity` |
| iOS device | Xcode console |
| Batch-mode test run | the `-logFile` you passed (see `unity-testing`) |

Ask the user to paste the full Console entry **with the stack trace**, not just the first line.

## GameDebug wrapper

Generated once during `/unity-flow:setup` into `Assets/_Project/Core/Scripts/Debug/GameDebug.cs`. Calls are compiled out unless `ENABLE_LOGS` is defined, so they cost nothing in release builds.

```csharp
using System.Diagnostics;
using System.Runtime.CompilerServices;

namespace MyGame.Core
{
    public enum LogTopic { General, Gameplay, UI, Audio, Network, Physics, AI }

    public static class GameDebug
    {
        [Conditional("ENABLE_LOGS"), Conditional("UNITY_EDITOR")]
        public static void Log(string message, LogTopic topic = LogTopic.General,
            UnityEngine.Object context = null,
            [CallerFilePath] string file = "", [CallerMemberName] string member = "", [CallerLineNumber] int line = 0)
        {
            UnityEngine.Debug.Log(Format(topic, message, file, member, line), context);
        }

        [Conditional("ENABLE_LOGS"), Conditional("UNITY_EDITOR")]
        public static void LogWarning(string message, LogTopic topic = LogTopic.General,
            UnityEngine.Object context = null,
            [CallerFilePath] string file = "", [CallerMemberName] string member = "", [CallerLineNumber] int line = 0)
        {
            UnityEngine.Debug.LogWarning(Format(topic, message, file, member, line), context);
        }

        // Errors are never stripped: release builds still report them.
        public static void LogError(string message, LogTopic topic = LogTopic.General,
            UnityEngine.Object context = null,
            [CallerFilePath] string file = "", [CallerMemberName] string member = "", [CallerLineNumber] int line = 0)
        {
            UnityEngine.Debug.LogError(Format(topic, message, file, member, line), context);
        }

        private static string Format(LogTopic topic, string message, string file, string member, int line)
        {
            var fileName = System.IO.Path.GetFileNameWithoutExtension(file);
            return $"[{topic}] {fileName}.{member}:{line} — {message}";
        }
    }
}
```

- Two `[Conditional]` attributes are OR-ed: logs work in the Editor always and in builds with `ENABLE_LOGS` (development builds).
- Because the call is stripped, the interpolated string argument is never built in release builds either.
- Pass `context: this` so clicking the log selects the object.
- Temporary debug logs use a tag prefix (`[DEBUG-a4f2]`) and are removed at the end of `/flow-core:debug`.

## Common causes checklist

| Symptom | Usual cause |
|---|---|
| `NullReferenceException` in `Awake`/`Start` | Execution order between scripts; unassigned `[SerializeField]`; reading another object's state in `Awake` before it initialised (move to `Start`, or set `[DefaultExecutionOrder]`) |
| `MissingReferenceException` | Using a destroyed object (event subscriber not removed in `OnDisable`; async work continuing after destroy: use `destroyCancellationToken`) |
| Works first Play, breaks the second | Enter Play Mode Options with domain reload off: statics and SO runtime state survive. Reset in `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]` |
| Awaitable/timer never finishes | `Time.timeScale == 0` with scaled waits; or the token was cancelled and the exception swallowed |
| Physics jitter or missed collisions | Moving Rigidbodies in `Update`; transform moves on physics bodies; interpolation off; fast objects without continuous collision |
| Input "sometimes" missed | Reading input in `FixedUpdate`; action map not enabled |
| Works in Editor, fails in build | Editor-only API (`UnityEditor`, `AssetDatabase`); IL2CPP stripping of reflection-only types (add `link.xml` or `[Preserve]`); platform-specific paths; missing scene in Build Profiles |
| UI click does nothing | Another Graphic with Raycast Target on top; no EventSystem; `CanvasGroup.blocksRaycasts` false |
| GC spikes / stutter | Allocations in `Update` (LINQ, strings, closures, `new`), `Instantiate` bursts, uGUI canvas rebuilds |

## Profiling

- Profiler (CPU + Memory, "GC Alloc" column) in a **development build on the target device**, not only in the Editor.
- Deep Profile only to locate a hotspot, then turn it off (it distorts timings).
- Frame Debugger for draw calls/batching; Memory Profiler package for leaks.
- Record a baseline capture before changing anything; compare after.

## Visual debugging

`OnDrawGizmos`/`OnDrawGizmosSelected` for raycasts, ranges, AI sight; `Debug.DrawRay` for one-frame lines. See `unity-editor-tools` for Handles.
