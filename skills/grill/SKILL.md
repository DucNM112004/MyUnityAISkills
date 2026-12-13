---
name: grill
description: Interview the user about a new feature or design until every decision is settled, then write the feature spec to docs/features/. Given an existing spec path, amends that spec instead. User-invoked entry point for every new piece of work, and for spec changes found later.
argument-hint: "<feature idea in one sentence> | <docs/features/<name>.md to amend>"
disable-model-invocation: true
---

# /grill — turn an idea into a feature spec

Feature idea: $ARGUMENTS

## 1. Load context (facts are your job, not the user's)

- Read `docs/ProjectConfig.yaml` and `CLAUDE.md`.
- Read `docs/GLOSSARY.md`. Find related work by Grep on the idea's nouns across `docs/adr/` and `docs/features/`, and read only the matches. Use the glossary's words.
- If `docs/ProjectConfig.yaml` is missing, tell the user to run `/setup` first, and stop.
- If the argument is the path of an existing spec, this is an amend: skip to **Amend an existing spec** below.
- If the idea is empty, ask for a one-sentence brief and confirm it before going on.

## 2. Grill

Use the `grilling` skill's method: work the design tree in rounds, ask the whole frontier at once, numbered, each with your recommended answer. Look facts up yourself (code, docs) instead of asking.

Make sure the tree covers, at minimum:

| Branch | Ask about |
|---|---|
| Behaviour | What the player does and sees: the happy path, and the limits (zero, max, spam, disconnect, interrupted). |
| Scope | What is explicitly out of scope? Size: **S** (one class or a small change in an existing pattern), **M**, or **L** (recommend one). |
| Data | What is tunable and who tunes it. (Where it lives in code is decided in `/design`.) |
| Contract | Only if client and server talk for this feature: endpoint/message names, payloads, error codes, versioning. The **server project owns the contract**. |

A game it should feel like is useful context: ask only if the idea doesn't say. Skip branches that clearly do not apply, and say which you skipped. Game feel (effects, sound, camera, haptics) is **not** planned here; it is added later, once the mechanic plays.

## 3. Write the spec

When the frontier is empty and the user confirms shared understanding:

1. Copy `.claude/skills/grill/templates/feature-spec.md` to `docs/features/<kebab-name>.md` and fill it from the answers. Delete optional sections that are empty. Keep it short: every later phase reads this file.
2. Write each behaviour as one checkbox line with a stable ID, `B<n>: action → expected result`, concrete enough that a person can check it by playing (`- [ ] B2: With 0 coins, tap Buy → "Not enough coins" popup, coins unchanged`). If there is a Contract, each error code the client shows is its own Behaviour line.
3. New domain terms → add to `docs/GLOSSARY.md` (create from `.claude/skills/setup/templates/GLOSSARY.md` if missing).
4. A decision that is hard to reverse, surprising, or a real trade-off → write an ADR with `.claude/skills/grill/templates/adr.md` as `docs/adr/NNNN-<kebab-title>.md` (next free number). Do not write ADRs for obvious choices.
5. Set the spec's `Size` and status `specced`. Leave `## Design` empty.

## 4. Finish

Show the spec path and a 3-line summary, then suggest the next command: size M/L → `/design docs/features/<name>.md`; size S → `/slice docs/features/<name>.md`. If `stack` does not name Unity, `/design`, `/slice` and `/build` do not apply: say so, and suggest implementing the spec directly, then `/review`. Do not write code in this skill.

## Amend an existing spec

Used when a spec proves wrong or incomplete later (often from `/build` or `/design`).

1. Read the spec and its related ADRs. Ask only about what changes, in the `grilling` round format. Do not re-grill settled parts.
2. Edit the spec in place. Behaviour IDs are stable:
   - a new line takes the next free number;
   - a changed line keeps its ID and is unticked (it needs a new play check);
   - a dropped line is struck through with a reason (`- ~~B4: …~~ dropped: <reason>`), never deleted.
3. Keep the status as it is. If the whole feature is cancelled, set it to `dropped`.
4. Show what changed (IDs added, changed, dropped). Then suggest the next command:
   - the change needs a type the `## Design` sketch lacks → `/design <spec>`;
   - the spec has a `## Tasks` table and a change touches a task, or a line a `done` task covered → `/slice <spec>` to re-slice;
   - otherwise continue where the flow was (e.g. `/build <spec>`).
