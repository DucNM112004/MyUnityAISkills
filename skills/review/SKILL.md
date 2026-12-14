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

Ignore generated and serialized-asset noise (engine metadata files, scene/prefab/asset YAML, lock files) in the code review; mention those changes only as a list. Exception on Unity projects: the data-safety checks in `unity-smells.md` (step 3) do look at `.meta` files.

### 2. Identify the spec

In order:

1. A spec path the user passed.
2. `docs/features/*.md` with status `in-review` (where `/build` leaves it), then `in-progress`. If several match, use the branch name and commit scopes to pick, or ask.
3. Feature names in commit messages (`feat(<feature>): ...`).
4. Otherwise ask. If there is none, the **Spec** axis is skipped and reported as "no spec available".

### 3. Identify the standards sources

Collect every file that says how code should be written:

- `CLAUDE.md`
- `.claude/rules/*.md` (path-scoped rules: include only those whose `paths` match files in the diff)
- `docs/standards/*.md` (coding, naming, git conventions)
- Relevant ADRs in `docs/adr/`

On top of those, the Standards axis carries the smell baseline in `.claude/skills/review/references/smells.md`, plus `.claude/skills/review/references/unity-smells.md` when `stack` in `docs/ProjectConfig.yaml` names Unity. Smells are judgement calls; the Unity file's data-safety checks are hard violations. Project rules override both. Pass their **paths**, not their text, to a sub-agent.

### 4. Run both axes

**Small diff** (under ~300 changed lines, excluding generated/asset files): review both axes yourself in this context, one after the other, with the same briefs below. Sub-agents start cold and re-read everything, so they only pay off on big diffs.

**Large diff:** spawn two sub-agents in one message and aggregate what they return. Each prompt gets the diff commands, the commit list and its brief; the Standards one also gets the standards file paths and the smell baseline path.

**Standards brief:** "Report, per file/hunk, (a) every place the diff violates a documented standard, citing the file and rule; (b) any baseline data-safety violation or smell, named, with the hunk quoted. Data-safety violations are hard violations; smells are judgement calls. Separate hard violations from judgement calls. Skip anything tooling enforces. Under 400 words."

**Spec brief:** "Report: (a) Behaviour lines (cite their IDs, e.g. B3) or requirements missing or partial; (b) behaviour in the diff the spec did not ask for (scope creep); (c) requirements that look implemented but wrong; (d) **design drift**: code that departs from the spec's `## Design` option, and any abstraction (interface, base class, event channel, pool, state machine, manager) the design does not name. For contract changes, check both sides match the contract version. Quote the spec line for each finding. Then, as a separate list, (e) **not verified in play**: tasks in `## Tasks` that are not `done`, and Behaviour lines not ticked (by ID). A ticked line can still be wrong in code; report it under (c), but the user has played it. Under 400 words."

### 5. Aggregate

Present the reports under `## Standards` and `## Spec`, verbatim or lightly cleaned. Do **not** merge or rerank across axes.

End with one line: findings per axis and the worst issue within each axis. Then offer to fix the hard violations and missing items. Fixes go through the normal loop: compile, then the user's play check.

### 6. Close the feature

When the Spec axis has no findings, every task is `done`, every Behaviour line is ticked, and Standards has no hard violations (judgement calls may remain), offer to set the spec's status to `done`. Set it only when the user says yes. Otherwise leave it `in-review` and say what is still in the way.

## Why two axes

Code can follow every standard and build the wrong thing (Standards pass, Spec fail), or build exactly the right thing while breaking conventions (Spec pass, Standards fail). Reporting them separately stops one from masking the other.
