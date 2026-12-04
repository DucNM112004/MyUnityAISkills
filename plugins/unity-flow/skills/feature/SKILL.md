---
name: feature
description: Build a planned Unity feature end to end — test-first logic, thin MonoBehaviours, uGUI, backend calls and game feel in the same pass — task by task from its spec in docs/features/. User-invoked after /flow-core:plan.
argument-hint: "<docs/features/<name>.md> [task number]"
disable-model-invocation: true
---

# /unity-flow:feature — the build loop

Spec and task: $ARGUMENTS. If no spec is given, list specs with status `planned` or `in-progress` and ask.

A feature is done when it **plays well**, not when it compiles: code, tests, feel and docs ship together.

## 0. Preconditions

- Read the spec, `docs/ProjectConfig.yaml`, `CLAUDE.md` and `.claude/rules/`.
- The spec must have a task table (run `/flow-core:plan` first) and a game feel section (or an explicit "pending").
- Create or switch to `feature/<spec-name>` (see `docs/standards/GIT_CONVENTIONS.md`). Set the spec status to `in-progress`.
- `team.ai_mode: guided` → confirm the task list before starting and pause after each task. `autonomous` → run all tasks, pause only for destructive actions or a spec ambiguity.

## 1. Per task: the loop

For the next `todo` task in the table:

1. **Module.** If the feature has no assembly yet, scaffold it with the `unity-architecture` skill (`references/feature-module.md`).
2. **Red.** Using the `tdd` skill and the `unity-testing` skill, write the test for this task's scenario at its agreed seam. Run it; it must fail for the right reason.
3. **Green.** Write the minimal code to pass. Put rules in plain C# classes; MonoBehaviours only wire Unity events, references and data. Load the skill for the kind of code you write:

| Need | Skill |
|---|---|
| Data, events, runtime sets, state machines, module layout | `unity-architecture` |
| Screens, HUD, popups, lists | `unity-ugui` |
| Calling the game server | `unity-backend-client` |
| Custom inspectors, gizmos, tools for designers | `unity-editor-tools` |

4. **Run tests.** All tests for the feature, not just the new one. Never mark a task done without a real result (batch-mode run or the user's pasted Test Runner output).
5. **Update the spec.** Task status → `done`. New tunables go into the spec's data table.
6. **Commit** (if the user agreed to commits for this run): `feat(<feature>): <task summary>`. Otherwise list the files to commit.

## 2. Game feel (inside the feature, not after it)

When the core scenarios are green and the spec's feel section says **now**:

- Use the `unity-game-feel` skill with the spec's feel table as the source of truth.
- Rule of three: each meaningful event gets visual + audio + kinesthetic feedback at minimum.
- Order: audio → VFX → camera → tween/squash → hitstop. Start values exaggerated; note them in the table for tuning.
- Missing assets: use placeholders and mark `// ASSET: <description>`; list them in the spec.

If the section says **pending**: add `// TODO(gamefeel): <feature> — see docs/features/<name>.md` at the event's call site and leave the feel table rows as `pending`. `/unity-flow:polish` picks them up.

## 3. Hand back for review

When all tasks are done:

1. Run the full test suite.
2. Set the spec status to `in-review`.
3. Tell the user what to play-test in the Editor (scenes, inputs, what they should feel), because tests do not prove feel.
4. Suggest `/flow-core:review`, then a PR.

## Rules for this loop

- One task at a time; don't start the next until the current one is green.
- Never edit `.meta` files, scenes or prefabs by hand-writing YAML. For scene/prefab wiring, tell the user exactly what to drag where, or write an editor menu script that does it with `Undo` support.
- If the spec turns out wrong or incomplete, stop and fix the spec with the user (mini `/flow-core:grill`), then continue.
