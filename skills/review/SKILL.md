---
name: review
description: "Two-axis review of changes since a fixed point (commit, branch, tag or merge-base): Standards (does the code follow this project's documented rules?) and Spec (does it match the feature spec in docs/features/?). Reports both axes side by side; also checks the code matches the spec's chosen design, and offers to close the spec as done when both pass. User-invoked after /build, before a PR or before closing the feature."
argument-hint: "[fixed point, default: merge-base with main] [spec path]"
disable-model-invocation: true
---

Two-axis review of the changes since a fixed point:

- **Standards**: does the code conform to this project's documented rules?
- **Spec**: does the code faithfully implement the feature spec?

Large diffs run each axis in its own sub-agent so they don't pollute each other; small diffs are reviewed inline (step 4).

Arguments: $ARGUMENTS

## Process

### 1. Pin the fixed point

Use the fixed point the user gave (SHA, branch, tag, `HEAD~3`…). If none:

- **On another branch:** the merge-base with `team.main_branch` from `docs/ProjectConfig.yaml` (default `main`).
- **On the main branch itself** (the merge-base would be `HEAD`, an empty diff): find where the feature started. Identify the spec first (step 2), then `git log --oneline --grep "(<feature>)"`, where `<feature>` is the spec's file name without `.md`; the fixed point is the parent of the oldest match. Show it with its commit subject and ask the user to confirm. If nothing matches, ask for a commit.

The diff is `git diff --merge-base <fixed-point>` plus untracked files (`git ls-files --others --exclude-standard`). List commits with `git log <fixed-point>..HEAD --oneline`.

Confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty before going further. A bad ref or empty diff fails here, not inside two sub-agents.

Ignore generated and serialized-asset noise (engine metadata files, scene/prefab/asset YAML, lock files) in the code review; mention those changes only as a list. Exception on Unity projects: the hard checks in `unity-smells.md` (step 3) do look at `.meta` and `.asmdef` files.

### 2. Identify the spec

In order:

1. A spec path the user passed.
2. `docs/features/*.md` with status `in-review` (where `/build` leaves it), then `in-progress`. If several match, use the branch name and commit scopes to pick, or ask.
3. Feature names in commit messages (`feat(<feature>): ...`, or `refactor(<feature>): ...` for a rework spec).
4. Otherwise ask. If there is none, the **Spec** axis is skipped and reported as "no spec available".

### 3. Identify the standards sources

Collect every file that says how code should be written:

- `CLAUDE.md`
- `.claude/rules/*.md` (path-scoped rules: include only those whose `paths` match files in the diff)
- `docs/standards/*.md` (coding, naming, git conventions)
- Relevant ADRs in `docs/adr/`

On top of those, the Standards axis carries the smell baseline in `.claude/skills/review/references/smells.md`, plus `.claude/skills/review/references/unity-smells.md` when `stack` in `docs/ProjectConfig.yaml` names Unity. Smells are judgement calls; the Unity file's hard checks are hard violations. Project rules override both. The Spec axis carries the bug patterns in `.claude/skills/review/references/defects.md`. Pass their **paths**, not their text, to a sub-agent.

### 4. Run both axes

**Small diff** (under ~300 changed lines, excluding generated/asset files): review both axes yourself in this context, one after the other, with the same briefs below. Sub-agents start cold and re-read everything, so they only pay off on big diffs.

**Large diff:** spawn two sub-agents in one message and aggregate what they return. Each prompt gets the diff commands, the commit list, its brief and the finding rules below; the Standards one also gets the standards file paths and the smell baseline paths, the Spec one the `defects.md` path.

**Standards brief:** "Report, per file/hunk, (a) every place the diff violates a documented standard, citing the file and rule; (b) any baseline hard check or smell, named, with the hunk quoted. Hard checks are hard violations; smells are judgement calls. Separate hard violations from judgement calls. Skip anything tooling enforces. Under 400 words."

**Spec brief:** "Report: (a) Behaviour lines (cite their IDs, e.g. B3) or requirements missing or partial; (b) behaviour in the diff the spec did not ask for (scope creep); (c) requirements that look implemented but wrong, including the bug patterns in `defects.md`. Look past the changed lines: base and derived classes, which override actually runs, the callers, and whether a new field or reference reaches every flow that needs it (a derived class can inherit the behaviour without the reference it needs); (d) **design drift**: code that departs from the spec's `## Design` option, and any abstraction (interface, base class, event channel, pool, state machine, manager) the design does not name. For contract changes, check both sides match the contract version. Quote the spec line for each finding. Then, as a separate list, (e) **not verified in play**: tasks in `## Tasks` that are not `done`, and Behaviour lines not ticked (by ID). A ticked line can still be wrong in code; report it under (c), but the user has played it. Under 400 words."

**Rework spec** (`Kind: rework`): add to the Spec brief: "(a) also covers the Target lines (T IDs): run each line's named check and report the ones that fail. (b) is any change the player could see, since a rework must change none. Report every change to an item under `## Must not change` as a hard violation, quoting the item."

**Finding rules (both axes):** "Write each finding as trigger → what goes wrong → consequence, with `file:line`. Before reporting one, look for what would disprove it (a guard, a caller, an override, a value assigned at runtime or in the Inspector) and drop it if you find that. A claim about every case ('never unsubscribed', 'no caller reaches it') needs every site read. Report nothing about code you did not read: list it as not verified. Mark each finding confirmed (you saw it happen in the code) or possible (it depends on a condition you could not check)."

### 5. Check the findings

Before presenting, re-read the cited code for every hard violation and every Spec finding under (a), (c) and (d). Sub-agents start cold and over-report; so does a long session. Drop or downgrade what the re-read disproves, and say in one line how many findings were dropped and why.

### 6. Aggregate

Present the reports under `## Standards` and `## Spec`, verbatim or lightly cleaned. Do **not** merge or rerank across axes.

End with one line: findings per axis and the worst issue within each axis. Then offer to fix the hard violations and missing items. Fixes go through the normal loop: compile, then the user's play check.

### 7. Close the feature

When the Spec axis has no findings, every task is `done`, every Behaviour line (and, in a rework spec, every Target line) is ticked, and Standards has no hard violations (judgement calls may remain), offer to set the spec's status to `done`. Set it only when the user says yes. Otherwise leave it `in-review` and say what is still in the way.

**Knowledge check** (when the spec is set to `done`): did this feature teach something a future session would get wrong without being told? Look at the diff, this conversation and the spec's session notes in `docs/sessions/`: a new entry point or command, who owns a system now, a convention settled in chat, a correction the user made to Claude in the fix loop ("we don't use singletons here"). Propose each as one line with its target file (`CLAUDE.md`, `.claude/rules/<area>.md`, `docs/standards/<file>.md`; on Unity, conventions go in `.claude/rules/unity.md` if it exists), and write only the lines the user accepts. A Unity fact that would hold in any Unity project, or for a package in any project using it, is also a candidate for the skill library's `unity` or `unity-<package>` skill: say so, and leave that change to the library. If `docs/ARCHITECTURE.md` exists and the feature changed an area's owner, plug-in point or lifecycle, or added a reusable building block, propose the change to that section (with a new `Checked:` date) the same way. Skip what the spec, an ADR or the code already says. If nothing qualifies, say `Knowledge: no changes` and write nothing.

## Why two axes

Code can follow every standard and build the wrong thing (Standards pass, Spec fail), or build exactly the right thing while breaking conventions (Spec pass, Standards fail). Reporting them separately stops one from masking the other.
