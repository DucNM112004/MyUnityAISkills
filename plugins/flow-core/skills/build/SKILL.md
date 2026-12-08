---
name: build
description: Build a planned feature task by task from its spec in docs/features/ — contract change first when there is one, then a failing test, then the minimal code that follows the spec's chosen design, verified with the project's own build and test commands. User-invoked after /flow-core:plan.
argument-hint: "<docs/features/<name>.md> [task number]"
disable-model-invocation: true
---

# /build — the build loop

Spec and task: $ARGUMENTS. If no spec is given, list specs with status `planned` or `in-progress` and ask.

## 0. Preconditions

- Read the spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, `.claude/rules/` that match the code roots, `docs/standards/`, and ADRs for the area. Use any project skill in `.claude/skills/` that covers this stack or area; it wins over generic advice here.
- The spec needs a task table (`/flow-core:plan`). Size M/L also needs a `## Design` line (`/flow-core:design`).
- Branch `feature/<spec-name>` from `team.main_branch`; set the spec status to `in-progress`.
- `team.ai_mode: guided` → confirm the task list, pause after each task. `autonomous` → continue; pause only for destructive actions (data-dropping migrations, force pushes, deleting assets) or spec ambiguity.

## 1. Follow the design

Build exactly the spec's `## Design` option (size S: the simple defaults from `/flow-core:design`, shaped like the nearest existing feature). Create only the types its sketch names. If it proves wrong or incomplete partway through, **stop and ask**: show what broke and the smallest change to the design, then update the spec's Design line once the user agrees. Never change the design silently.

## 2. Contract first (only if the spec has an API contract section)

Change the contract in the project that owns it, bump its version (additive → minor, breaking → major + ADR), add a changelog entry and an example payload with a test that encodes/decodes it exactly. Note in the spec what the other side must do.

## 3. Per task: the loop

For the next `todo` task:

1. **Red.** With the `tdd` skill, write the test at the seam the task names. Run it with `commands.test_one`; it must fail for the right reason. Behaviour no automated test can reach (feel, scene wiring, device-only): write the play-test checklist line in the spec *before* the code.
2. **Green.** The minimal code that passes, inside the design.
3. **Verify.** `commands.build` and `commands.test` (plus `commands.lint` if set). Never mark a task done without real output. If a command is empty or needs a tool you can't run, give the user the exact steps and wait for their result.
4. **Update the spec.** Task → `done`. Feel-table rows built in this task → `done` or `pending`.
5. **Commit** if the user agreed: `feat(<feature>): <task summary>` (see `docs/standards/GIT_CONVENTIONS.md`); otherwise list the files to commit.

If the spec turns out wrong or incomplete, stop and fix it with the user (a short `/flow-core:grill` round), then continue.

## 4. Hand back

Run the full suite, list unticked play-test checklist lines for the user to play through, set the spec to `in-review`, and suggest `/flow-core:review`, then a PR.
