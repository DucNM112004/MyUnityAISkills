# Mobile performance checklist

Use as a release pass or when a capture does not point at one obvious cause. Tick only items you checked on a device.

## Build and player settings

- [ ] Profile **development builds** for diagnosis, but confirm final numbers on a **release** (non-development) build: development builds are slower.
- [ ] Android: IL2CPP, ARM64, *Optimized Frame Pacing* on, Vulkan with GLES3 fallback only if the device list needs it.
- [ ] iOS: IL2CPP (only option), Metal; check *Accelerometer Frequency* is off if unused.
- [ ] Managed stripping level at least *Low*; `link.xml` for reflection-only types.
- [ ] `Application.targetFrameRate` set explicitly (60 gameplay, 30 menus if the design allows).
- [ ] Incremental GC enabled (default in Unity 6) unless a capture shows it hurts.

## Frame time

- [ ] Steady gameplay inside the budget on the **lowest** target device, after 10 minutes of play (thermal state).
- [ ] p99 frame time recorded, not only the average: hitches matter more than the mean.
- [ ] No per-frame GC allocation in steady gameplay.
- [ ] No frame above 100 ms outside loading screens.

## Memory

- [ ] Peak memory under the platform limit for the lowest device (rule of thumb: stay below ~50–60% of its RAM).
- [ ] Opening/closing each main screen twice does not grow memory (Memory Profiler compare).
- [ ] Textures: ASTC (4x4–8x8), max size set per platform, UI without mipmaps, no Read/Write.
- [ ] Audio: music *Streaming*, short SFX *Decompress On Load*, others *Compressed In Memory*; mono where stereo is not needed.
- [ ] Meshes: Read/Write off unless runtime access is needed; LODs on large 3D props.
- [ ] Addressables handles released when screens close (`unity-addressables`).

## Rendering

- [ ] Draw calls and SetPass calls in budget for the device tier (check Frame Debugger for batches broken by material or keyword differences).
- [ ] URP asset per quality level: render scale, MSAA, shadows, HDR, post-processing tuned for low/medium/high.
- [ ] Transparent overdraw checked in the heaviest scene (particles, full-screen UI).
- [ ] Shader variants: strip unused keywords; warm up needed variants at load.

## UI

- [ ] Canvases split by update frequency; no Layout Group on per-frame-updated elements.
- [ ] Raycast Target off on decorative graphics; masks used sparingly.
- [ ] Scroll lists with many items recycle cells.

## Loading and battery

- [ ] Cold start to first interactive screen measured; heavy init spread over frames.
- [ ] Device temperature and battery drain checked over a 20–30 minute session; lower frame rate or quality when the device heats (Adaptive Performance package on supported Android devices).

## Recording results

Write results to the feature spec or a perf bug (`/flow-core:bug report`, area `performance`) using the report format in the skill, with device model, OS, build number and scenario.
