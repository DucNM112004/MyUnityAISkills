---
name: slice
description: Break a feature spec from docs/features/ into ordered vertical-slice tasks, each with a concrete "done when" play check and a size, written back into the spec. User-invoked after /grill (and /design for size M/L).
argument-hint: "<path to docs/features/<name>.md>"
disable-model-invocation: true
---

# /slice — slice a spec into tasks

Spec: $ARGUMENTS (if empty, list `docs/features/*.md` with status `specced` or `designed` and ask which one).

## 1. Read

- The spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, related ADRs.
- The spec's `## Design`. If it is empty and `Size` is M or L, stop and suggest `/design` first. Size S: use the defaults table in `.claude/skills/design/references/patterns/index.md` and the shape of the nearest existing feature.
- The code the feature touches: find the real modules and packages. Do not plan against imagined structure.

## 2. Slice vertically

Slice along the chosen design's sketch: tasks create only the classes it names. A class the sketch lacks means the design is incomplete: ask, don't add it.

Each task is a **tracer bullet**: one thin path through every layer it needs, ending in something the user can see or play. Never "all models, then all logic, then all UI".

Order:
1. **Contract first** when client and server talk (the server project defines/changes the contract; the client project updates its copy).
2. The smallest slice that proves the core behaviour end to end.
3. Remaining Behaviour lines, one or two per task.
4. Limits and edge cases from the Behaviour lines.

## 3. Write the task table into the spec

Replace the spec's `## Tasks` section with:

```markdown
| # | Task | Behaviour | Done when | Size | Depends on | Status |
|---|------|-----------|-----------|------|-----------|--------|
| 1 | Shop opens with item list | 1 | Open shop → 3 items with prices shown | S | — | todo |
| 2 | Buy with enough coins | 2 | 100 coins, buy 30-coin item → 70 coins, item in inventory | S | 1 | todo |
```

Rules:
- **Done when** is one concrete check a person can do in the game or editor: action → expected result. It comes from the task's Behaviour lines.
- Size S ≈ under an hour of agent work, M ≈ half a day, L = split it.
- A task with no visible result (pure plumbing) is fine only if the next task makes it visible; say so in its Done when (`compiles; shown by #3`).
- Note tasks that need the other project (client vs server) in the Depends column, e.g. `server#3`.

Set the spec status to `planned`.

## 4. Finish

Show the table. Suggest `/build <spec>`.
