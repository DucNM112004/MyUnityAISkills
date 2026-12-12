---
name: build
description: Build a planned feature task by task from its spec in docs/features/ — contract change first when there is one, then the code that follows the spec's chosen design, verified by compiling and by the user's play check. User-invoked after /slice.
argument-hint: "<docs/features/<name>.md> [task number]"
disable-model-invocation: true
---

# /build — the build loop

Spec and task: $ARGUMENTS. If no spec is given, list specs with status `planned` or `in-progress` and ask.

## 0. Preconditions

- Read the spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, `.claude/rules/` that match the code roots, `docs/standards/`, and ADRs for the area. Use any project skill in `.claude/skills/` that covers this stack or area (including a testing skill, if the project has one); it wins over generic advice here.
- The spec needs a task table (`/slice`). Size M/L also needs a `## Design` line (`/design`).
- Branch `feature/<spec-name>` from `team.main_branch`; set the spec status to `in-progress`.
- `team.ai_mode: guided` → confirm the task list, pause after each task. `autonomous` → continue; pause only for destructive actions (data-dropping migrations, force pushes, deleting assets) or spec ambiguity.

## 1. Follow the design

Build exactly the spec's `## Design` option (size S: the defaults table in `.claude/skills/design/references/patterns/index.md`, shaped like the nearest existing feature). Create only the types its sketch names. If it proves wrong or incomplete partway through, **stop and ask**: show what broke and the smallest change to the design, then update the spec's Design line once the user agrees. Never change the design silently.

When something happens that other systems may later react to (a landing, a hit, a purchase), expose it the way the design says (event, callback) so feedback such as effects and sounds can be added later without reworking this code.

## 2. Contract first (only if the spec has a Contract section)

The contract is task 1 of the table: bring this project's copy up to the contract version in the spec. The server project owns the contract: if the contract itself must change (new field, new error code), stop and tell the user it is changed there first (version bump: additive → minor, breaking → major + ADR; changelog entry; example payload), then continue here.

## 3. Per task: the loop

For the next `todo` task:

1. **Implement** the task's code, inside the design and no more.
2. **Editor steps.** If the task's **Editor** column has steps (or points to the `Editor steps` list under the table), give them to the user as a checklist and wait until they say they are done (in `autonomous` mode, list them in the hand-back and mark the task `built`). Do them yourself only if `CLAUDE.md` or a project skill says the agent can edit scenes and prefabs.
3. **Compile.** Run `commands.build` (plus `commands.lint` and `commands.test` if set). Never claim it compiles without real output. If `commands.build` is empty or needs a tool you can't run (an open editor), give the user the exact steps and wait for their result.
4. **Play check.** Give the user the task's **Done when** check as concrete steps ("Enter Play mode, open the shop with 0 coins, tap Buy → expect the 'Not enough coins' popup"). In `guided` mode, wait for their answer: the task is done only when they confirm. In `autonomous` mode, a clean compile marks it `built`, and the check goes into the hand-back list.
5. **Update the spec.** Task → `done` (or `built`); tick the Behaviour lines (by ID, e.g. `B3`) the user confirmed.
6. **Commit** if the user agreed: `feat(<feature>): <task summary>` (see `docs/standards/GIT_CONVENTIONS.md`); otherwise list the files to commit.

If the spec turns out wrong or incomplete, stop and fix it with the user (a short `/grill` round), then continue.

## 4. Hand back

Compile once more, list any Editor steps not yet done and every Behaviour line not yet confirmed (by ID) as play steps for the user, set the spec to `in-review`, and suggest `/review`, then a PR.
