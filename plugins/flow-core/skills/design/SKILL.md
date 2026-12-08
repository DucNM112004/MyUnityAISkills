---
name: design
description: Pick the code design for a specced feature before planning. Reads the real code, asks how the feature will change in game terms, presents 2–3 options compared by consequences, and records the chosen one in the spec. User-invoked between /flow-core:grill and /flow-core:plan for features of size M or L.
argument-hint: "<path to docs/features/<name>.md>"
disable-model-invocation: true
---

# /design — choose the code design before planning

Spec: $ARGUMENTS (if empty, list `docs/features/*.md` with status `specced` and ask which one).

The user does not need to know pattern names. You translate their answers about the game into code decisions, then show options as concrete consequences.

## 0. Skip check

Read the spec's `Size`. **Size S:** do not run this step. Write `Design: default (size S) — follows <nearest existing file>` into the spec's `## Design` section and suggest `/flow-core:plan`. Stop.

## 1. Read (targeted, not the whole tree)

- The spec, `CLAUDE.md`, `.claude/rules/` and `docs/standards/` (project rules win over everything below), related ADRs.
- The code the feature touches, and the **one or two existing features most like this one**: find them with Grep on the spec's nouns, then read only those files. How they solved it is the strongest input.
- A project skill in `.claude/skills/` for this stack's architecture, if one exists: it maps the table in step 4 to concrete types.

## 2. Ask what will change (game terms only)

Ask, in one `grilling`-format round with your recommended answer each, only the questions the spec and code do not already answer:

| Question (game terms) | Decides |
|---|---|
| Will more types/variants be added later, roughly how many? | `enum` + `switch` vs a class/asset per variant |
| Will designers tune the numbers? Shared across many objects? | field on the object vs a shared data asset/file |
| When this happens, who else needs to know (UI, audio, quests, analytics)? | direct call vs C# event vs event channel |
| What states are there, and how do they transition? | bool/enum vs state machine |
| Is it saved to the save file / database? | whether data is separate from behaviour |
| How many exist at once, spawned how often? | create/destroy vs pool |
| Is it like something the game already has? | follow that feature's shape |

## 3. Present 2–3 options in a fixed format

Option A is always the **default column** of the table in step 4. Each option has exactly these five parts:

- **Sketch:** class names, one line of responsibility each. No code.
- **"Add the next one" test:** which files change when the next variant or requirement arrives.
- **Cost now:** files changed, new classes.
- **Risk:** what is likely to break or be hard to change later.
- Then one shared **Recommendation:** which option and why, citing the user's answers and the existing code, never generic best practice.

Example ("add skills to the character"):

- **A. A `switch` in `PlayerSkills`** — 1 file changed. A 4th skill is one more case; the file keeps growing.
- **B. Each skill is a data asset of type `SkillData`** — 3 new files. A new skill is 1 class + 1 asset, no edits to existing code.
- **Recommend B:** ~15 skills planned and designers tune cooldowns. With 3 fixed skills, A is enough.

Let the user pick. Useful prompts to offer if they hesitate: "What must each option change when we add the next one?", "What is the simplest option that works, and when does it break?"

## 4. Start simple; upgrade only on a named signal

| Situation | Default (simple) | Upgrade only when |
|---|---|---|
| Tunable values | Field on the object, editable where designers work | Shared by many objects, or designers need several value sets → shared data asset/file |
| Notifying other systems | Direct reference, or a C# `event` on the component | Many unrelated listeners, or across scenes → event channel |
| Behaviour variants | `enum` + `switch` | 3–4+ variants and more coming → a class/asset per variant |
| States | `enum` + `switch` in the update loop | More than 3 states with enter/exit logic → state machine |
| Logic | Directly in the object that owns it | Complex, or reused elsewhere → extract a plain class with no engine/framework dependency |
| Creating objects | Create/destroy | Constant spawning, or the profiler shows GC → pool |
| Global access | Reference passed in (editor wiring or constructor) | A truly single service (audio, save) → one access point, the way the project already does it |
| Interfaces | Don't create one | 2+ real implementations (a test fake counts) exist |

**Rule:** you may recommend an upgrade only when you can name the signal that has appeared (from the answers, the spec or the code). If you can't name it, recommend the default. Consistency with how the project already does it beats a "cleaner" pattern. If the only justification is "later we might…", it is not a signal.

## 5. Record the decision

In the spec's `## Design` section, write 1–2 lines plus the sketch:

```markdown
Design: B — ~15 skills planned, designers tune cooldowns.
- `SkillData` (data asset): cooldown, icon, `Execute(caster)`
- `PlayerSkills`: owns slots, calls `Execute`, raises `SkillUsed`
```

Set the spec status to `designed`. Write an ADR only if the choice becomes a rule other features must follow.

## 6. Finish

Show the Design lines and suggest `/flow-core:plan <spec>`. Do not write code here. Later steps hold to this: `/plan` slices along the sketch, the build loop follows it and stops to ask if it proves wrong, `/flow-core:review` checks the code matches it.
