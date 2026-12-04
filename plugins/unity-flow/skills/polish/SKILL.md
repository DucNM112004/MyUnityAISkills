---
name: polish
description: Game feel pass on working Unity features — implement pending feel rows, tune values, check performance. User-invoked; picks up TODO(gamefeel) markers and pending rows in feature specs.
argument-hint: "[docs/features/<name>.md]"
disable-model-invocation: true
---

# /unity-flow:polish

Target: $ARGUMENTS. If empty, find work: `grep -rn "TODO(gamefeel)" Assets/_Project` and spec feel rows with status `pending` or `tuning`, then ask which feature to polish.

## Preconditions

- The feature works and its tests pass. Do not polish broken code: run the tests first.
- Read the spec's feel table, `docs/GDD.md` (feel baseline) and `feel_tools` in `docs/ProjectConfig.yaml`.

## Steps

1. **Audit with the user.** Ask them to play the feature and answer: which actions feel flat, which should hit harder, which input has no visible response? Map each answer to a feel-table row.
2. **Design the sensation.** For each row, name the sensation and its timing (attack, hold, release) using the `unity-game-feel` skill's theory reference. Cite a reference game for each suggestion so the user can look it up.
3. **Implement** with the `unity-game-feel` skill: audio → VFX → camera → tween → hitstop. Remove the matching `TODO(gamefeel)` markers.
4. **Expose every value for tuning.** Durations, strengths and curves go in ScriptableObject feel profiles, never literals, so the team tunes them in Play Mode without code changes.
5. **Tune.** Start exaggerated, then dial back with the user. Record final values in the spec's feel table (status `done`).
6. **Performance check.** Ask for a Profiler capture of the busiest moment (or describe how to take one): no GC Alloc spikes from feel code, pooled particles, tweens killed on disable, no frame drop when several effects fire in one frame. Test on the lowest target device when mobile.

## Output

- Feel rows implemented and tuned, spec updated.
- A short list of what changed and what to play-test.
- Suggest `/flow-core:review` before the PR.
