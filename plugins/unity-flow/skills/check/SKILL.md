---
name: check
description: Compile the Unity project or run its EditMode/PlayMode tests from the command line (Unity batch mode, no Editor MCP) and report compile errors and failing tests. User-invoked; other unity-flow skills follow the same steps when they need a compile or test result.
argument-hint: "[compile | test [editmode|playmode] [filter]]"
disable-model-invocation: true
---

# /unity-flow:check — Unity from the command line

Arguments: $ARGUMENTS (default: `compile`, then `test editmode`).

The runner is `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js"`. It starts Unity with `-batchmode`, writes logs and NUnit XML to `TestResults/`, and prints only what matters: compile errors with file and line, failing tests with message and first stack frame.

## 1. Preconditions

- Run from the Unity project root (the folder with `ProjectSettings/`).
- Editor path: `unity.editor_path` in `docs/ProjectConfig.yaml`, else `$UNITY_EDITOR`, else the Unity Hub default for `ProjectSettings/ProjectVersion.txt`. If the runner says it cannot find Unity, ask the user for the path and offer to write it to `unity.editor_path`.
- **Unity opens a project in one instance only.** If the runner exits 3 with "open in the Unity Editor", do not retry and do not pass `--force`. Offer the user:
  1. close the Editor and run again, or
  2. use a second checkout for batch runs (`git worktree add ../<Project>-ci <branch>`; it imports its own `Library/` once, which takes a while), passing `--project ../<Project>-ci`, or
  3. run **Window → General → Test Runner** in the Editor and paste the result.
- Tests need the **Test Framework** package (`com.unity.test-framework`, direct or pulled in by another package). `test` checks `Packages/packages-lock.json` and exits 3 with the exact manifest line to add when it is missing. Offer to add that line to `Packages/manifest.json`; edit it only after the user agrees.
- `TestResults/` must be in `.gitignore`; add it if missing.

## 2. Run

| Argument | Command |
|---|---|
| `compile` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js" compile` |
| `test editmode [filter]` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js" test --platform EditMode [--filter "<filter>"]` |
| `test playmode [filter]` | `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js" test --platform PlayMode [--filter "<filter>"]` |

- The first run imports the whole project and can take many minutes: run it in the background and wait for the notification. Later runs take about a minute.
- `--filter` is Unity's `-testFilter`: a regex or `;`-separated full test names (`MyGame.Movement.Tests`).
- To re-read results without starting Unity: `parse-log TestResults/compile.log` or `parse-results TestResults/editmode.xml`.

## 3. Report

- Exit 0: say it passed and quote the summary line (`COMPILE OK`, `Tests: Passed — 42/42`).
- Exit 1: list each compile error or failing test. For each, read the file at the reported line before proposing a fix. Fix only what the user asked for; ask before touching code outside the current task.
- Exit 3: explain why it could not run (Editor open, Unity not found, package resolution or licence error from the log). Never report a pass you did not see.

## Limits (what batch mode cannot do)

Batch mode is a one-shot process. It cannot see the live Console of an open Editor, inspect a scene or the hierarchy at runtime, or press Play. For runtime bugs use `/flow-core:debug` with logs the user captures, or a PlayMode test that reproduces the bug.
