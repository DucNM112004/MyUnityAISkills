---
name: adr
description: Record architecture decisions as ADRs in docs/adr/. "retrofit" finds decisions an existing codebase already made (frameworks, packages, patterns, conventions) and drafts ADRs for them with evidence; "new" records a decision being made now. User-invoked, usually right after adopting an existing project.
argument-hint: "[retrofit [path] | new <decision title>]"
disable-model-invocation: true
---

# /flow-core:adr — architecture decision records

Arguments: $ARGUMENTS. The first word picks the mode: `retrofit` (default when the repo has code and `docs/adr/` is empty) or `new`.

ADRs live in `docs/adr/NNNN-<kebab-title>.md` from `${CLAUDE_PLUGIN_ROOT}/templates/adr.md`. Numbers are four digits, never reused: next = highest + 1. Create `docs/adr/` and `docs/adr/README.md` (the index) if missing.

An ADR records **one** decision that is costly to reverse: a framework, a package that spreads through the code, a data or save format, a network protocol, an assembly or module layout, a pattern every feature must follow. Not: a bug fix, a naming tweak, a single class design.

## retrofit [path]

Goal: make the decisions that are already in the code explicit, so new teammates and Claude stop re-litigating them. Scope: `path` if given, else `code_roots` in `docs/ProjectConfig.yaml` plus manifests.

### 1. Gather evidence (read-only)

- Manifests, lock files and vendored libraries (whatever the stack uses: `package.json`, `go.mod`, `*.csproj`, an engine's package manifest, plugin folders).
- Project and build settings that encode decisions (engine settings, module/assembly layout, content-loading setup, `contracts/`).
- Code patterns: base classes most types derive from, how events and data flow, how async and DI are done, how saving and networking work. Count occurrences so the evidence is concrete (`212 classes derive from BaseMono`).
- `CLAUDE.md`, `.claude/rules/` and `docs/standards/`: each rule there that encodes a costly-to-reverse choice is a candidate ADR.
- `git log --diff-filter=A --format='%h %ad %an' --date=short -- <file>` on the key files dates a decision and names who made it. Treat it as a hint only.

### 2. Propose a list (do not write yet)

Show a table and let the user pick, merge or drop rows:

```
| # | Decision | Evidence | Confidence |
|---|---|---|---|
| 1 | All gameplay objects derive from `BaseMono` and tick from one `Ticker` | 212 subclasses; 0 direct update loops | high |
| 2 | Load content through the async asset system, never by path at runtime | package 2.9.1 in manifest; 0 path-based loads | high |
```

Aim for the 5–12 decisions that matter. Confidence is `low` when the evidence is mixed, for example two patterns coexist. Ask about those instead of guessing which one is intended.

### 3. Interview, then write

For each accepted row, ask in one round what the code cannot tell: **why** it was chosen, which alternatives were rejected, and known pain points. "Don't know" is a valid answer; write `Unknown (retrofitted)` rather than inventing a reason.

Write each ADR with:

- `Status: accepted (retrofitted YYYY-MM-DD)` and `Date:` the original date if known, else `unknown`.
- **Context**: the forces as far as known.
- **Decision**: what the code does, stated as a rule ("All gameplay objects derive from BaseMono and use Tick, not their own update loop").
- **Evidence**: file paths and counts from step 1, so a reader can check it.
- **Consequences**: include the costs visible in the code today (for example lint rules that exist because of it, workarounds).

### 4. Index and link

- Add every ADR to `docs/adr/README.md`: `| NNNN | Title | Status | Date |`.
- Where a rule in `CLAUDE.md` or `docs/standards/` states the decision, add `(ADR-NNNN)` next to it.
- Report: the paths written and the rows the user dropped or left for later.

## new <title>

1. Ask what forced the decision now, the options considered (at least two) and the trade-offs. If this is still open, write `Status: proposed` and list the open questions.
2. Write the ADR and update the index.
3. If it replaces an older ADR, set the old one to `superseded by NNNN` and link both ways. Never delete or rewrite an accepted ADR's decision; supersede it.
4. If the decision changes a project rule, propose the exact edit to `CLAUDE.md`, `.claude/rules/` or `docs/standards/`.

## Rules

- One decision per ADR, written so it still makes sense in a year.
- Facts from the code carry evidence; reasons come from people. Never present a guessed reason as fact.
- ADRs are short: one screen. Detail goes in specs or standards, linked.
