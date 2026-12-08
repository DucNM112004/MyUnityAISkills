---
name: review
description: "Two-axis review of changes since a fixed point (commit, branch, tag or merge-base): Standards (does the code follow this project's documented rules?) and Spec (does it match the feature spec in docs/features/?). Reports both axes side by side; also checks the code matches the spec's chosen design. User-invoked before committing or opening a PR."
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

Use the fixed point the user gave (SHA, branch, tag, `HEAD~3`…). If none, use the merge-base with `team.main_branch` from `docs/ProjectConfig.yaml` (default `main`).

The diff is `git diff --merge-base <fixed-point>` plus untracked files (`git ls-files --others --exclude-standard`). List commits with `git log <fixed-point>..HEAD --oneline`.

Confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty before going further. A bad ref or empty diff fails here, not inside two sub-agents.

Ignore generated and serialized-asset noise (engine metadata files, scene/prefab/asset YAML, lock files) in the code review; mention those changes only as a list.

### 2. Identify the spec

In order:

1. A spec path the user passed.
2. `docs/features/*.md` whose name matches the branch name (`feature/<name>`) or whose status is `in-progress`.
3. Feature names in commit messages (`feat(<feature>): ...`).
4. Otherwise ask. If there is none, the **Spec** axis is skipped and reported as "no spec available".

### 3. Identify the standards sources

Collect every file that says how code should be written:

- `CLAUDE.md`
- `.claude/rules/*.md` (path-scoped rules: include only those whose `paths` match files in the diff)
- `docs/standards/*.md` (coding, naming, git conventions)
- Relevant ADRs in `docs/adr/`

On top of those, the Standards axis carries the smell baseline in `${CLAUDE_PLUGIN_ROOT}/skills/review/references/smells.md` (judgement calls, project rules override). Pass its **path**, not its text, to a sub-agent.

### 4. Run both axes

**Small diff** (under ~300 changed lines, excluding generated/asset files): review both axes yourself in this context, one after the other, with the same briefs below. Sub-agents start cold and re-read everything, so they only pay off on big diffs.

**Large diff:** spawn two sub-agents in one message and aggregate what they return. Each prompt gets the diff commands, the commit list and its brief; the Standards one also gets the standards file paths and the smell baseline path.

**Standards brief:** "Report, per file/hunk, (a) every place the diff violates a documented standard, citing the file and rule; (b) any baseline smell, named, with the hunk quoted. Separate hard violations from judgement calls. Skip anything tooling enforces. Under 400 words."

**Spec brief:** "Report: (a) scenarios or requirements missing or partial, including Gherkin scenarios with no matching test; (b) behaviour in the diff the spec did not ask for (scope creep); (c) requirements that look implemented but wrong; (d) **design drift**: code that departs from the spec's `## Design` option, and any abstraction (interface, base class, event channel, pool, state machine, manager) the design does not name. If the spec has a Game feel table, check every row is implemented or filed as pending. For contract changes, check both sides match the contract version. Quote the spec line for each finding. Under 400 words."

### 5. Aggregate

Present the reports under `## Standards` and `## Spec`, verbatim or lightly cleaned. Do **not** merge or rerank across axes.

End with one line: findings per axis and the worst issue within each axis. Then offer to fix the hard violations and missing items. Fixes go through the normal loop: test first where behaviour changes.

## Why two axes

Code can follow every standard and build the wrong thing (Standards pass, Spec fail), or build exactly the right thing while breaking conventions (Spec pass, Standards fail). Reporting them separately stops one from masking the other.
