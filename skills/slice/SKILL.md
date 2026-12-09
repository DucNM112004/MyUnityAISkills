---
name: slice
description: Break a feature spec from docs/features/ into ordered vertical-slice tasks with seams, acceptance criteria and sizes, written back into the spec. User-invoked after /grill.
argument-hint: "<path to docs/features/<name>.md>"
disable-model-invocation: true
---

# /slice — slice a spec into tasks

Spec: $ARGUMENTS (if empty, list `docs/features/*.md` with status `specced` and ask which one).

## 1. Read

- The spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, related ADRs.
- The spec's `## Design`. If it is empty and `Size` is M or L, stop and suggest `/design` first. Size S: use the defaults table in `.claude/skills/design/references/patterns/index.md` and the shape of the nearest existing feature.
- The code the feature touches: find the real modules, packages and existing tests. Do not plan against imagined structure.

## 2. Slice vertically

Slice along the chosen design's sketch: tasks create only the classes it names. A class the sketch lacks means the design is incomplete: ask, don't add it.

Each task is a **tracer bullet**: one thin path through every layer it needs, ending in something testable or playable. Never "all models, then all logic, then all UI".

Order:
1. **Contract first** when client and server talk (server project defines/changes the contract; client project updates its copy).
2. The smallest slice that proves the core scenario end to end.
3. Remaining scenarios, one or two per task.
4. Edge cases from the spec's limits.
5. (`kind: client`) game feel per the spec's feel table, if "integrate now". It belongs inside the feature, not in a later phase.

## 3. Write the task table into the spec

Replace the spec's `## Tasks` section with:

```markdown
| # | Task | Scenario(s) | Seam / test | Size | Depends on | Status |
|---|------|-------------|-------------|------|-----------|--------|
| 1 | Add `DamageRequest` to contract v1.3 | — | contract compiles, golden JSON test | S | — | todo |
| 2 | Player takes damage (logic) | Player takes damage | `Health.TakeDamage` unit test | S | — | todo |
```

Rules:
- Size S ≈ under an hour of agent work, M ≈ half a day, L = split it.
- Every task names its seam and the test that proves it. A task without a test is a spike: mark it `spike` and timebox it.
- Note tasks that need the other project (client vs server) in the Depends column, e.g. `server#3`.

Set the spec status to `planned`.

## 4. Finish

Show the table. Suggest `/build <spec>`.
