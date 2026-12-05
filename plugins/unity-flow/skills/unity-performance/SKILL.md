---
name: unity-performance
description: Find and fix Unity performance problems on mobile with measurements, not guesses — frame budgets, Profiler on device, ProfilerMarker/ProfilerRecorder instrumentation, GC allocation hunting, Memory Profiler snapshots, Frame Debugger, and the usual CPU/GPU/UI/memory fixes. Use when the game stutters, runs hot, drops frames, uses too much memory, loads slowly, or before a release performance pass.
---

# Unity performance and profiling

**Conventions first.** If `.claude/flow/conventions.md` exists, read it. Its architecture module names the per-frame methods (for example `Tick` under `dacodelaac` instead of `Update`); treat those as the hot paths below.

## Rule zero: measure on the target device

Editor numbers mislead (Editor overhead, desktop CPU/GPU, no thermal throttling). Never claim a fix improved performance without a before/after number from the same device, build type and scene.

1. **Budget.** 60 fps = 16.67 ms per frame, 30 fps = 33.33 ms. On phones plan for ~65% of that (about 10.8 ms at 60 fps) to leave room for thermal throttling. Record the budget in the feature spec or `docs/ProjectConfig.yaml` notes.
2. **Reproduce.** A fixed scenario: scene, save, actions, duration. Prefer a scripted or repeatable run.
3. **Capture.** Development build + *Autoconnect Profiler* (or attach from **Window → Analysis → Profiler**, target dropdown). Capture 300+ frames including the spike.
4. **Classify** the frame: CPU main thread, render thread, GPU, or GC/memory. Fix only the bound one; GPU-bound frames do not improve from C# changes.
5. **Fix one thing, re-measure, record** the before/after in the PR or `docs/bugs/BUG-NNNN` (perf bugs are bugs: `/flow-core:bug report`).

The user runs the device captures; ask them for Profiler screenshots, the `.data` capture's top markers, or Memory Profiler snapshot diffs. Claude reads code, plans what to capture and interprets results.

## Which tool answers which question

| Question | Tool |
|---|---|
| Which frame spikes and what runs in it? | Profiler → CPU Usage, Hierarchy view sorted by *Self ms*, *GC Alloc* column |
| Where does a C# method spend time? | `ProfilerMarker` around the suspect block (below). Deep Profile only on short Editor captures: it distorts timings |
| Allocations per frame? | Profiler *GC Alloc* column, Hierarchy filtered to non-zero; call stacks via *Call Stacks* toggle (GC.Alloc) |
| Why is memory growing? | Memory Profiler package: snapshot A, play the loop twice, snapshot B, **Compare**; look at new Texture2D/Mesh/AudioClip and managed objects held by statics or events |
| Why are draw calls high / batching broken? | Frame Debugger (**Window → Analysis → Frame Debugger**): each draw shows why it did not batch |
| GPU or fill-rate bound? | Lower resolution test (`Screen.SetResolution` or render scale on URP); if frame time drops a lot, it is GPU/fill-rate. Platform GPU tools (Android GPU Inspector, Xcode) for detail |
| Loading spikes? | Profiler around the load with markers; Addressables module (see `unity-addressables`) |
| Stats in a QA build without the Profiler? | `ProfilerRecorder` overlay (below) |

## Instrument code

```csharp
using Unity.Profiling;
using UnityEngine;

namespace MyGame.Combat
{
    public sealed class DamageSystem : MonoBehaviour
    {
        private static readonly ProfilerMarker s_resolveHitsMarker = new ProfilerMarker("MyGame.Combat.ResolveHits");

        private void Update()
        {
            using (s_resolveHitsMarker.Auto())
            {
                ResolveHits();
            }
        }

        private void ResolveHits()
        {
            // ...
        }
    }
}
```

- Markers cost almost nothing when the Profiler is not recording, and nothing measurable in release builds; leave them in hot systems.
- Name markers `<Root>.<Feature>.<Action>` so they group in the Hierarchy view.

### In-game stats overlay (development builds)

```csharp
using Unity.Profiling;
using UnityEngine;

namespace MyGame.DebugTools
{
    public sealed class PerfOverlay : MonoBehaviour
    {
        private ProfilerRecorder _mainThread;
        private ProfilerRecorder _gcAllocInFrame;
        private ProfilerRecorder _systemMemory;
        private ProfilerRecorder _drawCalls;
        private string _text = string.Empty;
        private float _nextRefresh;

        private void OnEnable()
        {
            _mainThread = ProfilerRecorder.StartNew(ProfilerCategory.Internal, "Main Thread", 15);
            _gcAllocInFrame = ProfilerRecorder.StartNew(ProfilerCategory.Memory, "GC Allocated In Frame");
            _systemMemory = ProfilerRecorder.StartNew(ProfilerCategory.Memory, "System Used Memory");
            _drawCalls = ProfilerRecorder.StartNew(ProfilerCategory.Render, "Draw Calls Count");
        }

        private void OnDisable()
        {
            _mainThread.Dispose();
            _gcAllocInFrame.Dispose();
            _systemMemory.Dispose();
            _drawCalls.Dispose();
        }

        private void Update()
        {
            if (Time.unscaledTime < _nextRefresh)
            {
                return;
            }
            _nextRefresh = Time.unscaledTime + 0.5f;
            _text = $"CPU {AverageMs(_mainThread):F1} ms | GC {_gcAllocInFrame.LastValue / 1024f:F1} KB/frame | " +
                    $"Mem {_systemMemory.LastValue / (1024 * 1024)} MB | DC {_drawCalls.LastValue}";
        }

        private void OnGUI()
        {
            GUI.Label(new Rect(10f, 10f, 700f, 30f), _text);
        }

        private static double AverageMs(ProfilerRecorder recorder)
        {
            int count = recorder.Capacity;
            if (count == 0)
            {
                return 0;
            }
            double sum = 0;
            unsafe
            {
                ProfilerRecorderSample* samples = stackalloc ProfilerRecorderSample[count];
                recorder.CopyTo(samples, count);
                for (int i = 0; i < count; i++)
                {
                    sum += samples[i].Value;
                }
            }
            return sum / count * 1e-6;
        }
    }
}
```

The `unsafe` block needs *Allow 'unsafe' Code* on the assembly. Without it, show `recorder.LastValue * 1e-6` (last frame only). Exclude the overlay from release builds (`#if DEVELOPMENT_BUILD || UNITY_EDITOR`, or the project's debug-tools assembly).

## Fix catalogue (apply only what the capture points at)

**CPU, main thread**
- Per-frame methods (Update/Tick/LateUpdate): no `GetComponent`, `Find*`, LINQ, `foreach` over non-List interfaces, string building, `new` of reference types, boxing (`enum` as dictionary keys without a comparer, `string.Format` with value types). Cache in the init hook.
- Many small `Update` methods: one manager loop (the project's ticker under `dacodelaac`) is cheaper than hundreds of Unity messages.
- Physics: raise `Fixed Timestep` only if gameplay allows; use layers and the collision matrix; `Physics.RaycastNonAlloc` / `OverlapSphereNonAlloc` with a reused buffer.
- Animation: cull off-screen animators (`cullingMode`); Animancer/Animator on many crowd units → consider baked animation or fewer bones.

**GC / memory**
- Target 0 B allocated per frame in steady gameplay. Spikes from GC show as `GC.Collect` in the Profiler.
- Pool spawned objects (the project's pool, or `UnityEngine.Pool.ObjectPool<T>`); reuse lists and `StringBuilder`s.
- Textures: ASTC on mobile, max size per platform, mipmaps off for UI, Read/Write off. Audio: streaming for music, compressed in memory for SFX, force mono where possible.
- Unload what you load: Addressables handles released (see `unity-addressables`); `Resources.UnloadUnusedAssets()` only at loading screens.

**Rendering / GPU**
- Draw calls: SRP Batcher compatible shaders (URP), GPU instancing for repeated meshes, atlases for 2D/UI.
- Overdraw: big transparent particles and full-screen UI images; check with the Scene view *Overdraw* mode.
- Post-processing and shadows are the usual mobile GPU cost; tie them to quality levels.
- `Application.targetFrameRate` must be set on mobile (default is 30 on many devices). Lower it in menus to save battery and heat.

**UI (uGUI)**
- Split static and frequently changing elements into separate Canvases; a change rebuilds the whole canvas.
- Turn off *Raycast Target* on non-interactive Graphics; avoid Layout Groups on elements that change every frame.
- Update text only when the value changes, not every frame. See `unity-ugui`.

**Loading**
- Async loads with a loading screen; spread heavy init over frames; warm up shaders (`ShaderVariantCollection.WarmUp`) at load, not on first use.

More detail and device notes: `references/mobile-checklist.md`.

## Report format

```
Scenario: <scene, steps, device, build>
Budget: 16.7 ms (60 fps)  Before: 24.1 ms avg / 41 ms p99, 3.2 KB GC per frame
Bound by: CPU main thread — EnemyAI.Tick 7.8 ms (300 enemies, GetComponent per tick)
Change: cached components in Initialize; NonAlloc overlap with shared buffer
After: 15.2 ms avg / 19 ms p99, 0 B GC per frame
```
