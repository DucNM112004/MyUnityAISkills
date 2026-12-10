---
name: slice
description: Break a Unity client feature spec from docs/features/ into ordered vertical-slice tasks, each with its editor wiring, a concrete "done when" play check and a size, written back into the spec. User-invoked after /grill (and /design for size M/L). Unity client projects only.
argument-hint: "<path to docs/features/<name>.md>"
disable-model-invocation: true
---

# /slice — slice a spec into tasks

Spec: $ARGUMENTS (if empty, list `docs/features/*.md` with status `specced`, `designed` or `in-progress` and ask which one).

This skill is for **Unity client** projects. If `stack` in `docs/ProjectConfig.yaml` does not name Unity, say so and stop.

## 1. Read

- The spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, related ADRs.
- The spec's `## Design`. If it is empty and `Size` is M or L, stop and suggest `/design` first. Size S: use the defaults table in `.claude/skills/design/references/patterns/index.md` and the shape of the nearest existing feature.
- The code the feature touches: the real scripts, prefabs and scenes. Do not plan against imagined structure.
- The spec's existing `## Tasks` table, if any (see step 4).

## 2. Slice vertically

Each task is a **tracer bullet**: one thin path through every layer it needs (data, logic, UI, scene), ending in something the user can see or play. Never "all data, then all logic, then all UI".

Stay inside the design: every new type that **other code sees or depends on** (a MonoBehaviour, ScriptableObject, event, public class) must be one the sketch names. If a task needs one the sketch lacks, the design is incomplete: ask, don't add it. Private helpers inside one class are fine.

Order:
1. The smallest slice that proves the core behaviour end to end.
2. Remaining Behaviour lines, one or two per task.
3. Limits and edge cases from the Behaviour lines.

Size S feature: one task per Behaviour line (one task in all if there are only one or two); no ordering discussion.

## 3. Editor wiring

For each task, list the Unity Editor work it needs: prefabs to create or change, objects to add to a scene, Inspector references to assign, ScriptableObject assets to create. Write it as short concrete steps in the **Editor** column (`ShopPanel prefab: assign ItemList; add to HUD scene`), or `—` if there is none. The user does these steps unless the project's `CLAUDE.md` or a project skill says the agent can edit scenes and prefabs.

## 4. Write the task table into the spec

```markdown
| # | Task | Behaviour | Editor | Done when | Size | Depends on | Status |
|---|------|-----------|--------|-----------|------|-----------|--------|
| 1 | Shop opens with item list | 1 | ShopPanel prefab: assign ItemList; add to HUD scene | Play, tap Shop → shop opens | S | — | todo |
| 2 | Buy with enough coins | 2 | — | Set coins to 100, open shop, buy the 30-coin sword | S | 1 | todo |
```

Rules:
- **Done when** is the steps to see the task's Behaviour lines happen: setup (state, scene, menu) and the action. Don't restate the expected result; it is in the Behaviour line the column points to.
- **Size:** S = 1–2 Behaviour lines and a few scripts; M = up to ~4 lines or ~6 scripts; larger = split it.
- A task with no visible result (pure plumbing) is fine only if a later task makes it visible; say so in Done when (`compiles; shown by #3`).
- **Status** is one of `todo` → `built` (compiles, play check not yet confirmed) → `done` (user confirmed the play check). `/build` updates it.
- **Coverage:** every Behaviour line number appears in at least one task's Behaviour column. List any that don't and ask before writing.

**Re-slicing** (the spec already has tasks, e.g. after a design change): keep every `built` and `done` row unchanged with its number. Replace only `todo` rows; number new tasks after the highest existing number. Tell the user which `todo` tasks were dropped or changed.

**Size M/L:** show the draft table and wait for the user's OK or changes to order and split before writing it. Size S: write it directly.

Write the table into the spec's `## Tasks` section. Set the spec status to `planned` (leave `in-progress` as it is when re-slicing).

## 5. Finish

Show the table. Point out the tasks with Editor steps for the user. Suggest `/build <spec>`.
