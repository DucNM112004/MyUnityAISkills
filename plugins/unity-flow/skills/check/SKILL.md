---
name: check
description: Compile the Unity project or run its EditMode/PlayMode tests from the command line and report compile errors and failing tests. Uses the Editor that is already open (Unity CLI + Pipeline package), falling back to cold batch mode when no Editor runs. User-invoked; other unity-flow skills follow the same steps when they need a compile or test result.
argument-hint: "[compile | test [editmode|playmode] [filter] | console]"
disable-model-invocation: true
---

# /unity-flow:check: compile and test from the command line

Arguments: $ARGUMENTS (default: `compile`, then `test editmode`).

There are two runners. Both print only what matters: compile errors with file and line, and failing tests with their message and first stack frame. Exit codes are the same for both: 0 ok, 1 compile errors or failing tests, 3 could not run.

| Runner | When | Speed |
|---|---|---|
| **live**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-cli.js"` | The project is open in the Editor (or in a headless Editor). Default. | Recompile ~2–7 s, EditMode run ~3 s, PlayMode ~8 s. The Editor stays open. |
| **cold**: `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js"` | No Editor has the project open, or CI, or a machine without the Unity CLI. | Starts Unity each time: 25 s to minutes. Needs the project **closed**. |

Use `unity.runner` in `docs/ProjectConfig.yaml` (`cli` by default, or `batch`).

## 1. Preconditions (live runner)

- Run from the Unity project root (the folder with `ProjectSettings/`).
- **Unity CLI 1.x** (`unity --version`). If it is missing, the runner prints the install command. Installing is the user's choice, so ask first.
- **Pipeline package `com.unity.pipeline` ≥ 1.0.0** in the project (Unity 6.0+). Older 0.x packages use other command names. The runner exits 3 and names the fix: `unity pipeline install` or `unity pipeline upgrade`. Both edit `Packages/manifest.json`, so run them only after the user agrees. The Editor recompiles afterwards; wait for `unity status --until-ready`.
- **An Editor has the project open.** If the runner exits 3 with "No Unity Editor ... open", offer:
  1. open the project in the Editor (`unity open . --until-ready`), or
  2. a headless Editor that stays warm across runs: `unity open . --batchmode --until-ready`, stopped later with `unity close .`, or
  3. a one-off cold run with `unity-batch.js` (section 4).
- Tests need the **Test Framework** package (`com.unity.test-framework`). The runner checks `Packages/packages-lock.json` and exits 3 if it is missing. Offer to add it, and edit the manifest only after the user agrees.
- `TestResults/` must be in `.gitignore`; add it if missing.

## 2. Run (live)

| Argument | Command |
|---|---|
| `compile` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-cli.js" compile` |
| `test editmode [filter]` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-cli.js" test --platform EditMode [--filter "<text>"]` |
| `test playmode [filter]` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-cli.js" test --platform PlayMode [--filter "<text>"]` |
| `console` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-cli.js" console --level error --tail 50` |

- `compile` makes the open Editor import changed files and recompile, then returns its compile errors. This works while the Editor is unfocused or minimised.
- `test` recompiles first and **stops on compile errors**. Otherwise the Editor would run the last assemblies that compiled, and the results would describe old code. Use `--no-compile` only right after a successful `compile`.
- `--filter` is a case-insensitive partial match on test names. Add `--filter-type Assembly` or `--filter-type Category` to match by assembly or category instead.
- PlayMode tests enter and leave Play Mode in the user's Editor. Tell the user before a PlayMode run: an unsaved scene can raise a save dialog. If the runner reports "A dialog is blocking the Editor", ask the user to answer the dialog and run again.
- Results are written to `TestResults/<platform>.json`.
- **Known Pipeline 1.0.1 issue:** when a PlayMode run has a failing test, the Editor cannot report the failure details. The runner then prints only the totals, taken from the Editor log line `Run finished: N total, X passed, Y failed`, plus a note. Get the failing test's name from the user (Test Runner window) or from a cold PlayMode run with the Editor closed. EditMode runs are not affected.

## 3. Report

- Exit 0: say it passed and quote the summary line (`COMPILE OK`, `Tests (EditMode): Passed — 42/42`).
- Exit 1: list each compile error or failing test. For each, read the file at the reported line before proposing a fix. Fix only what the user asked for; ask before touching code outside the current task.
- Exit 3: explain why it could not run, using the runner's message: no CLI, no or old Pipeline package, no Editor, Editor busy, a blocking dialog, Safe Mode, no test matched. Never report a pass you did not see.

If an Editor call times out or the Editor never becomes ready, tell the user what you ran and what failed. Do not retry in a loop, and do not switch silently to another Editor or runner. `unity bug` sends logs to Unity, so suggest it only with the user's consent.

## 4. Cold runner (no Editor open, or CI)

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js" compile
node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js" test --platform EditMode [--filter "<regex or ;-separated names>"]
node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js" parse-results TestResults/editmode.xml   # re-read, no Unity
```

- Editor path, in order: `unity.editor_path` in `docs/ProjectConfig.yaml`, then `$UNITY_EDITOR`, then the Hub default for `ProjectVersion.txt`.
- If the project is open in an Editor, the cold runner exits 3. Use the live runner instead. Never pass `--force`.
- The first run imports the whole project and can take many minutes, so run it in the background and wait for the notification.

## Limits

- The live runner drives one Editor per project, so pass `--project <path>` when several projects are open. Two open Editors can both claim port 7800; `unity status` shows which one is reachable.
- Runtime inspection (scene hierarchy, components, screenshots, play mode) is available through `unity command` (`unity command --query <term>` searches the commands). Use it for reading state here; for *changing* scenes or prefabs (wiring references, adding components) use `unity-scene-wiring`, which drives the same Editor with `script eval`.
