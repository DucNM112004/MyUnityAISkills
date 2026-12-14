---
name: build
description: Build a planned feature task by task from its spec in docs/features/ — the code that follows the spec's chosen design, compiled, wired in the editor, and confirmed by the user's play check, one task at a time. User-invoked after /slice. Unity client projects only.
argument-hint: "<docs/features/<name>.md> [task number]"
disable-model-invocation: true
---

# /build — the build loop

Spec and task: $ARGUMENTS. If no spec is given, list specs with status `planned` or `in-progress` and ask.

## 0. Preconditions

- **Unity client only.** If `stack` in `docs/ProjectConfig.yaml` does not name Unity, say so and stop: on other stacks the user implements the spec directly, then runs `/review`.
- Read the spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, `.claude/rules/` that match the code roots, `docs/standards/`, and ADRs for the area. Use any project skill in `.claude/skills/` that covers this stack or area; it wins over generic advice here.
- **Session note.** Grep `docs/sessions/` for notes whose `Spec:` line names this spec, and read the newest one, if any. Take from it what only the note holds: a half-done task (files changed, what is left), an open fix loop (the bug as reported, what was tried, fix attempts used), Editor steps given but not confirmed. Start there. Ignore parts the spec or git already show as finished. If you use it, say so in one line (`Resuming from docs/sessions/<note>: …`).
- The spec needs a task table (`/slice`). Size M/L also needs a `## Design` line (`/design`).
- Work on the **current branch**, the one the user set. Do not create or switch branches.
- Set the spec status to `in-progress` (it may already be, when resuming).
- **Where to start:** the given task number, or else the first task that is not `done` (a `built` task only needs its play check). A given task's **Depends on** tasks must be `done` or `built`; if not, say which and ask.
- Ask once: commit after each task, or leave committing to the user?
- **Rework spec** (`Kind: rework`) whose Behaviour section says `Baseline: not played yet`: before the first task, give the user every B line as a play check on the **current** code. All work → write `Baseline: played YYYY-MM-DD, all lines work`. A line that fails today is a bug, not part of the rework: stop, and let the user strike it with a reason (`/grill <spec>`) or fix it as its own change first. Never fix it inside the rework.

## 1. Follow the design

Build exactly the spec's `## Design` option (size S: the defaults table in `.claude/skills/design/references/patterns/index.md`, shaped like the nearest existing feature). Create only the types its sketch names. If it proves wrong or incomplete partway through, **stop and ask**: show what broke and the smallest change to the design, then have the user run `/design <spec>` to record the new design (it keeps the old line struck through). If tasks that are not `done` change, the user runs `/slice <spec>` to re-slice before you continue. Never change the design silently.

When something happens that other systems may later react to (a landing, a hit, a purchase), expose it the way the design says (event, callback) so feedback such as effects and sounds can be added later without reworking this code.

**Contract:** the server project owns it. If the spec has a `## Contract`, task 1 brings this project's copy up to that version. If the contract itself must change (new field, new error code), stop: it is changed in the server project first.

**Saved data.** Some edits lose data with no compile error. Before any of these, stop and ask, naming what is at risk (which prefabs, scenes, assets or saves):
- renaming, retyping or deleting a serialized field (`public` or `[SerializeField]`, also on a base class or inside a `[Serializable]` type), or removing a `[FormerlySerializedAs]`: Inspector values are lost. Offer to keep the name, or `[FormerlySerializedAs("old")]`, or a migration in the Editor;
- inserting, removing or reordering values of a serialized or saved enum: the stored numbers shift. Append at the end instead;
- changing a save or PlayerPrefs key, Addressables address, localization key or store product ID.

Never create or edit a `.meta` file (Unity generates it on import; its `guid` is what references point to), and move or rename an asset only together with its `.meta`. Never write a new prefab or scene file by hand; when the agent may edit them, change only an existing value in their YAML and keep every `fileID` and `guid`.

## 2. Per task: the loop

Show the task (number, Behaviour IDs, Done when) and start. For each task, in this order:

1. **Implement** the task's code, inside the design and no more. When you create a type for a term in `docs/GLOSSARY.md`, fill that term's `In code` cell.
2. **Compile.** Run `commands.build` (plus `commands.lint` and `commands.test` if set). Never claim it compiles without real output. If `commands.build` is empty, give the user the exact steps and wait for their result. Fix compile errors before going on: Unity only shows new components and serialized fields after a clean compile. A test run that found zero tests is not a pass: report it as not run. A batchmode run can rewrite assets (scenes, settings, font atlases): compare `git status` before and after, and show the user any file the run changed that the task did not; restore those only on their yes.
3. **Editor steps.** If the task's **Editor** column has steps (or points to the `Editor steps` list under the table), give them to the user as a checklist and wait until they say they are done. Do them yourself only if `CLAUDE.md` or a project skill says the agent can edit scenes and prefabs. Task → `built`.
4. **Play check.** Give the user the task's **Done when** as concrete steps, with the expected result from its Behaviour lines ("Enter Play mode, set coins to 0 in the Inspector, open the shop, tap Buy → expect the 'Not enough coins' popup"). Wait for their answer.
   - **Works** → task `done`; tick its Behaviour lines (by ID, e.g. `B3`) in the spec.
   - **Bug** → the fix loop below.
   - **Rework task** (`Rework #n`, added by `/slice` after a design change): its Behaviour lines are already ticked, and its play check replays them to prove the rework kept them working. Works → task `done`, lines stay ticked. A line that no longer works → untick it, then the fix loop.
   - **Rework spec** task: the play check replays its B lines. Works → task `done`, tick those B lines, and tick each `T` line the task completes after running the check that line names (say what the Grep or read showed). A replayed line that a later task breaks is unticked again.
5. **Commit** (if the user chose per-task commits): `feat(<feature>): <task summary>`, or `refactor(<feature>): …` for a rework spec, where `<feature>` is the spec's file name without `.md` (see `docs/standards/GIT_CONVENTIONS.md`). Otherwise list the files to commit. Either way the set includes:
   - every new or changed file of the task **with its `.meta` file** (a new script or asset without its `.meta` breaks references for teammates);
   - the spec;
   - scenes and prefabs only if this task's Editor steps changed them. If `git diff` shows other changes in them too, ask before including them.

Then move to the next task.

### Fix loop (the user reports a bug)

1. Take what the user reports: what they did, what they saw, and any Console error with its stack trace. Ask for whatever is missing.
2. Find the cause before changing code: read the code path the report points to and say what is wrong and why. Keep what the user saw apart from what they think caused it.
3. Fix it inside the design, recompile, and give the same play check again. Fixed means that same check now passes, not that the code changed.
   - Each new attempt names what is different from the last one: new evidence (a log line, an Inspector value, an answer from the user) or a new hypothesis. Repeating the same idea is not an attempt; get new evidence first.
4. After **two** failed fixes for the same check (attempts recorded in a session note count), stop patching. Ask whether the design or the Behaviour line is wrong, and fix that with the user (`/design <spec>`, or `/grill <spec>` to amend the Behaviour line) before continuing.

If the spec turns out wrong or incomplete at any point, stop: the user runs `/grill <spec>` to amend it, then `/slice <spec>` if tasks change. Continue after that.

## 3. Hand back

When the last task is `done`: compile once more, set the spec to `in-review`, and suggest `/review`, then a PR. Suggest running `/review` in a fresh session (`/clear` or a new one): a review in this context shares the assumptions the code was built on.

Stopping before that (end of session, user leaves): list the tasks still `built` (play check pending) and any Editor steps not done, and suggest `/handoff`.
