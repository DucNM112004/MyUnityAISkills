---
name: design
description: Pick the code design for a specced Unity client feature before planning. Reads the real code, asks how the feature will change in game terms, presents the simple default and any game programming pattern whose signal appears, compared by consequences, and records the chosen one in the spec. User-invoked between /grill and /slice for features of size M or L. Unity client projects only.
argument-hint: "<path to docs/features/<name>.md>"
disable-model-invocation: true
---

# /design — choose the code design before planning

Spec: $ARGUMENTS (if empty, list `docs/features/*.md` with status `specced`, plus `designed`, `planned` or `in-progress` for a re-design, and ask which one).

This skill is for **Unity client** projects. The user does not need to know pattern names. You translate their answers about the game into code decisions, then show options as concrete consequences.

## 0. Check whether this skill runs

Read `docs/ProjectConfig.yaml` and the spec's `Size`. Find the nearest existing feature with Grep on the spec's nouns.

- **Not a Unity client** (`stack` in `docs/ProjectConfig.yaml` does not name Unity): this skill does not apply. Write `Design: default (/design is Unity-client only) — follows <nearest existing feature>` into the spec's `## Design` section, and tell the user why: `/design`, `/slice` and `/build` are Unity-client only, so on this project they implement the spec directly and then run `/review`. Stop.
- **Size S:** write `Design: default (size S) — follows <nearest existing file>` into the spec's `## Design` section and suggest `/slice`. Stop.

Otherwise run the whole skill.

**Rework spec** (`Kind: rework`): the same steps, with three changes. In step 2, ask what the rework should make easy (the next change the team expects) instead of how the feature will change. Option A is the smallest change that makes every Target line true. "Add the next one" uses that expected change, and "Risk" names the spec's Must not change items each option touches.

## 1. Read (targeted, not the whole tree)

- The spec, `CLAUDE.md`, `.claude/rules/` and `docs/standards/` (project rules win over everything below), and related ADRs in `docs/adr/`.
- `docs/ARCHITECTURE.md`, if it exists: Grep `^## ` for its headings, then read the Lookup and only the sections this feature touches. Their owners, plug-in points and example features are where to start reading code below. The map is navigation, not proof: check in the code what the design depends on. If it is missing on a project with much existing code, suggest `/map` once and go on.
- **Session note.** Grep `docs/sessions/` for notes whose `Spec:` line names this spec, and read the newest one, if any. If it shows `/design` stopped with answers given or options awaiting a choice, continue from there: re-check the options against the code, then present them again instead of starting over. Ignore parts the spec or git already show as finished. If you use it, say so in one line (`Resuming from docs/sessions/<note>: …`).
- The code the feature touches, and the **one or two existing features most like this one**: find them with Grep on the spec's nouns, then read only those files. How they solved it is the strongest input. To see where a script, prefab or ScriptableObject is used, Grep the `guid` from its `.meta` in `*.prefab`, `*.unity` and `*.asset`; Inspector callbacks appear as `m_MethodName: <Method>`. A C# search alone misses both.
- A project skill in `.claude/skills/` for this project's architecture, if one exists: where it disagrees with the pattern catalog, it wins.
- The pattern catalog's index, `.claude/skills/design/references/patterns/index.md`: the defaults (option A) and the signal that justifies each pattern. Do not read the other files in that folder up front.

## 2. Ask what will change (game terms only)

Turn the index signals that touch this feature, and that the spec and code do not already settle, into game-terms questions. Always ask "Is it like something the game already has?" unless the code already shows it. Ask in the `grilling` round format, each with your recommended answer. Ask one round; ask a second only if an answer opens a new decision (for example "yes, it has states" → which states, and what happens on entering each).

## 3. Match signals to patterns

**Rule:** you may recommend a pattern only when you can name the signal that has appeared (from the answers, the spec or the code), it matches the pattern's **Use when**, and none of its **Not when** applies. Read the pattern's file to check. If you can't name a signal, recommend the default. Consistency with how the project already does it beats a "cleaner" pattern. If the only justification is "later we might…", it is not a signal.

## 4. Present the options

Option A is always the index's **default** for this situation. Add B (and at most C) only for a pattern whose signal you can name; put the pattern's name in the option title, so the user learns the vocabulary. If no answer names a signal, present A alone and add one line saying what would make an upgrade worth it, e.g. "Type Object (a ScriptableObject per skill) pays off once more than ~4 skills are planned."

Each option has exactly these four parts (start from the catalog entry, then make it specific to this feature and this code):

- **Sketch:** class names, one line of responsibility each. No code.
- **Add the next one:** which files change when the next variant or requirement arrives.
- **Cost now:** files changed, new classes.
- **Risk:** what is likely to break or be hard to change later.

Then one shared **Recommendation:** which option and why, citing the user's answers and the existing code, never generic best practice.

Example ("add skills to the character"):

**A. Default: a `switch` in `PlayerSkills`**
- Sketch: `PlayerSkills` (MonoBehaviour): holds the skills as an `enum`, runs each one in a `switch`.
- Add the next one: edit `PlayerSkills`: one more enum value, one more case.
- Cost now: 1 file changed, no new classes.
- Risk: the file grows with every skill; designers can't add a skill without code.

**B. Type Object: each skill is a `SkillData` ScriptableObject**
- Sketch: `SkillData` (ScriptableObject): cooldown, icon, `Execute(caster)`. `PlayerSkills` (MonoBehaviour): owns the slots, calls `Execute`.
- Add the next one: 1 new `SkillData` subclass + 1 asset; no existing file changes.
- Cost now: 3 new files, `PlayerSkills` reworked.
- Risk: more indirection; a skill that needs scene objects must get them through `caster`.

**Recommend B:** ~15 skills are planned and designers tune cooldowns (Q1, Q2). With 3 fixed skills, A would be enough.

Then **wait for the user to choose**. If they hesitate, offer: "What must each option change when we add the next one?", "What is the simplest option that works, and when does it break?" If they pick an upgrade with no named signal, that is their call: record their reason.

## 5. Record the decision

In the spec's `## Design` section, write 1–2 lines plus the sketch:

```markdown
Design: B (Type Object) — ~15 skills planned, designers tune cooldowns.
- `SkillData` (ScriptableObject): cooldown, icon, `Execute(caster)`
- `PlayerSkills` (MonoBehaviour): owns slots, calls `Execute`, raises `SkillUsed`
```

Set the spec status to `designed` only if it was `specced`; otherwise leave it as it is.

**Re-design** (the spec already has a `## Tasks` table, e.g. `/build` found the design wrong): strike through the old Design line and keep it above the new one, so the history stays visible. Then suggest `/slice <spec>` to re-slice: it keeps finished tasks and adds rework tasks.

Write an ADR only if the choice becomes a rule other features must follow: use `.claude/skills/grill/templates/adr.md` and save it as `docs/adr/NNNN-<kebab-title>.md` (next free number).

## 6. Finish

Show the Design lines and suggest `/slice <spec>`. Do not write code here. Later steps hold to this: `/slice` slices along the sketch, the build loop follows it and stops to ask if it proves wrong, `/review` checks the code matches it.
