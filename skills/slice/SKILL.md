---
name: slice
description: Break a Unity client feature spec from docs/features/ into ordered vertical-slice tasks, each with its editor wiring, a concrete "done when" play check and a size, written back into the spec. User-invoked after /grill (and /design for size M/L). Unity client projects only.
argument-hint: "<path to docs/features/<name>.md>"
disable-model-invocation: true
---

# /slice — slice a spec into tasks

Spec: $ARGUMENTS (if empty, list `docs/features/*.md` with status `specced`, `designed` or `in-progress` and ask which one).

This skill is for **Unity client** projects. If `stack` in `docs/ProjectConfig.yaml` does not name Unity, say so and stop: on other stacks the flow is `/grill` → implement the spec directly → `/review`.

## 1. Read and check

- The spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, related ADRs.
- `docs/ARCHITECTURE.md`, if it exists: its Lookup, the sections the design touches, and **Debug and test access** (how a tester reaches a state, for step 4). Check in the code what a task depends on.
- **Session note.** Grep `docs/sessions/` for notes whose `Spec:` line names this spec, and read the newest one, if any. If it shows an unconfirmed `/slice` draft, start from that draft and the changes the user asked for. Ignore parts the spec or git already show as finished. If you use it, say so in one line (`Resuming from docs/sessions/<note>: …`).
- The spec's `## Design`. If it is empty and `Size` is M or L, stop and suggest `/design` first. Size S: use the defaults table in `.claude/skills/design/references/patterns/index.md` and the shape of the nearest existing feature.
- The code the feature touches: the real scripts, prefabs and scenes. Do not plan against imagined structure. Find which prefabs and scenes use a script or asset by Grepping the `guid` from its `.meta` in `*.prefab`, `*.unity` and `*.asset`, and Inspector callbacks by `m_MethodName: <Method>`; these are where Editor steps land. Note how the game lets a tester reach a state (debug menu, cheat commands, test scenes); step 4 needs it.
- The spec's existing `## Tasks` table, if any (see re-slicing in step 4).

Before slicing:
- **Behaviour IDs.** Every Behaviour line needs a stable ID (`B1`, `B2`, …). If an older spec has none, number them in order, write the IDs into the spec and tell the user.
- **Open questions.** If `## Open questions` is not empty, list them and ask the user to answer them first. Only a question that cannot change any task (pure polish) may stay open; say which ones you left.

## 2. Slice vertically

Each task is a **tracer bullet**: one thin path through every layer it needs (data, logic, UI, scene), ending in something the user can see or play. Never "all data, then all logic, then all UI".

Stay inside the design: every new type that **other code sees or depends on** (a MonoBehaviour, ScriptableObject, event, public class) must be one the sketch names. If a task needs one the sketch lacks, the design is incomplete: ask, don't add it. Private helpers inside one class are fine.

Order:
1. **Contract** (only if the spec has a `## Contract`): update the client's copy to the contract version the server project owns. The error codes the client shows are Behaviour lines; later tasks cover them.
2. The smallest slice that proves the core behaviour end to end.
3. Remaining Behaviour lines, one or two per task.
4. Limits and edge cases from the Behaviour lines.

Size S feature: one task per Behaviour line (one task in all if there are only one or two); no ordering discussion.

**Rework spec** (`Kind: rework`): there is nothing new to see, so slice by safe steps instead of tracer bullets. Every task leaves the game compiling and playing as before: build the new owner next to the old one, move callers over a few at a time, and remove the old path in the last task. The **Behaviour** column lists the `B` lines whose code the task touches (found by Grep and GUID) and the `T` lines it completes; **Done when** replays those B lines (`replay B2, B3: <setup and action>`). The last task's Done when replays every B line. Coverage: every B and every T line appears in at least one task.

**Too big:** more than ~8 tasks means the feature is too big for one spec. Propose a split into two specs, each playable on its own (which Behaviour lines go where), and ask before slicing further.

## 3. Editor wiring

For each task, list the Unity Editor work it needs: prefabs to create or change, objects to add to a scene, Inspector references to assign, ScriptableObject assets to create. Write it as short concrete steps in the **Editor** column (`ShopPanel prefab: assign ItemList; add to HUD scene`), or `—` if there is none. More than two steps: write `see Editor #<task>` in the cell and put the numbered steps in an `Editor steps` list under the table.

The user does these steps unless the project's `CLAUDE.md` or a project skill says the agent can edit scenes and prefabs.

## 4. Write the task table into the spec

```markdown
| # | Task | Behaviour | Editor | Done when | Size | Depends on | Status |
|---|------|-----------|--------|-----------|------|-----------|--------|
| 1 | Shop opens with item list | B1 | see Editor #1 | Play, tap Shop | S | — | todo |
| 2 | Buy with enough coins | B2 | — | Play, set `Wallet.coins` to 100 in the Inspector, open the shop, buy the 30-coin sword | S | 1 | todo |
| 3 | Not enough coins | B3 | — | Play with 0 coins (debug menu → Reset wallet), open the shop, tap Buy | S | 2 | todo |

Editor steps
- #1: 1. Create `ShopPanel` prefab from `UI/PanelTemplate`. 2. Assign `ItemList` and `CloseButton`. 3. Add it to the HUD scene, inactive. 4. Assign it to `HudController.shopPanel`.
```

Rules:
- **Behaviour** lists Behaviour IDs (`B2`, `B3, B4`), never line positions.
- **Done when** is the steps to see the task's Behaviour lines happen: setup (state, scene, menu) and the action. Don't restate the expected result; it is in the Behaviour line the column points to.
- **Reachable setup:** every setup in Done when uses a way the game already has (Inspector value in Play mode, debug menu, cheat, test scene) and names it. If there is none, add the way to the task's Editor steps, or add a small debug task before it.
- **Size:** S = 1–2 Behaviour lines and a few scripts; M = up to ~4 lines or ~6 scripts; larger = split it.
- A task with no visible result (pure plumbing) is fine only if a later task makes it visible; say so in Done when (`compiles; shown by #3`).
- **Status** is one of `todo` → `built` (compiles, play check not yet confirmed) → `done` (user confirmed the play check). `/build` updates it.
- **Coverage:** every Behaviour ID (except struck-through ones) appears in at least one task's Behaviour column. List any that don't and ask before writing.

**Re-slicing** (the spec already has tasks, e.g. after a design change):
- Keep every `built` and `done` row unchanged, with its number. Never edit a finished row.
- If the new design makes a finished task's code wrong, add a new task `Rework #<n> to the new design` that says what changes. Its **Behaviour** column lists the already ticked lines whose code the rework touches (from task #n and any other task sharing that code; find them by Grep and GUID, not by guess), and its **Done when** replays their checks (`replay B2, B3: <setup and action>`). A rework keeps behaviour; `/build` unticks any line the replay breaks.
- Replace only `todo` rows; number new tasks after the highest existing number.
- Tell the user which `todo` tasks were dropped or changed and which rework tasks were added.

**Size M/L:** show the draft table and wait for the user's OK or changes to order and split before writing it. Size S: write it directly.

Write the table (and any Editor steps list) into the spec's `## Tasks` section. Set the spec status to `planned` (leave `in-progress` as it is when re-slicing).

## 5. Finish

Show the table. Point out the tasks with Editor steps, and any debug tasks added for setup. Suggest `/build <spec>`.
