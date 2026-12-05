---
name: review
description: "Two-axis review of changes since a fixed point (commit, branch, tag or merge-base): Standards (does the code follow this project's documented rules?) and Spec (does it match the feature spec in docs/features/?). Runs both reviews in parallel sub-agents and reports them side by side. User-invoked before committing or opening a PR."
argument-hint: "[fixed point, default: merge-base with main] [spec path]"
disable-model-invocation: true
---

Two-axis review of the changes since a fixed point:

- **Standards**: does the code conform to this project's documented rules?
- **Spec**: does the code faithfully implement the feature spec?

Both axes run as **parallel sub-agents** with fresh context so they don't pollute each other, then this skill aggregates their findings.

Arguments: $ARGUMENTS

## Process

### 1. Pin the fixed point

Use the fixed point the user gave (SHA, branch, tag, `HEAD~3`…). If none, use the merge-base with `main` (or `develop` if the project's `docs/standards/GIT_CONVENTIONS.md` says features branch from it).

The diff is `git diff --merge-base <fixed-point>` plus untracked files (`git ls-files --others --exclude-standard`). List commits with `git log <fixed-point>..HEAD --oneline`.

Confirm the fixed point resolves (`git rev-parse <fixed-point>`) and the diff is non-empty before going further. A bad ref or empty diff fails here, not inside two sub-agents.

Unity projects: ignore `*.meta`, `Library/`, `*.unity`/`*.prefab` YAML noise in the code review; mention scene/prefab changes only as a list.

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
- `.claude/flow/conventions.md` (the project's compiled stack conventions; its Rules sections are the hard standards for this axis)
- Relevant ADRs in `docs/adr/`

On top of what the project documents, the Standards axis always carries the **smell baseline** below (Fowler, _Refactoring_, ch. 3). Two rules bind it:

- **The project overrides.** A documented standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Skip anything tooling already enforces (gofmt, hooks).

- **Mysterious Name**: a name that doesn't reveal what it does or holds. → rename; if no honest name comes, the design is murky.
- **Duplicated Code**: the same logic shape in more than one hunk or file. → extract the shared shape.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move it to the data.
- **Data Clumps**: the same few fields/params keep travelling together. → bundle them into one type.
- **Primitive Obsession**: a primitive standing in for a domain concept. → give it a small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs. → polymorphism or one shared map.
- **Shotgun Surgery**: one logical change forces scattered edits. → gather what changes together.
- **Divergent Change**: one file edited for several unrelated reasons. → split by reason to change.
- **Speculative Generality**: abstraction or hooks the spec doesn't need. → inline until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation. → hide the walk behind one method.
- **Middle Man**: a class that mostly delegates. → call the real target.
- **Refused Bequest**: a subtype that ignores most of what it inherits. → composition.

### 4. Spawn both sub-agents in parallel

Issue both calls together and aggregate what they return.

**Standards sub-agent prompt** includes:

- Both diff commands and the commit list.
- The standards files from step 3 **plus the smell baseline pasted in full** (it has no other access).
- The brief: "Report, per file/hunk, (a) every place the diff violates a documented standard, citing the file and rule; (b) any baseline smell, named, with the hunk quoted. Separate hard violations from judgement calls. Skip anything tooling enforces. Under 400 words."

**Spec sub-agent prompt** includes:

- Both diff commands and the commit list.
- The spec path.
- The brief: "Report: (a) scenarios or requirements missing or partial, including Gherkin scenarios with no matching test; (b) behaviour in the diff the spec did not ask for (scope creep); (c) requirements that look implemented but wrong. For Unity specs, check every Feel-table row is implemented or filed as pending. For contract changes, check both sides match the contract version. Quote the spec line for each finding. Under 400 words."

### 5. Aggregate

Present the reports under `## Standards` and `## Spec`, verbatim or lightly cleaned. Do **not** merge or rerank across axes.

End with one line: findings per axis and the worst issue within each axis. Then offer to fix the hard violations and missing items. Fixes go through the normal loop: test first where behaviour changes.

## Why two axes

Code can follow every standard and build the wrong thing (Standards pass, Spec fail), or build exactly the right thing while breaking conventions (Spec pass, Standards fail). Reporting them separately stops one from masking the other.
