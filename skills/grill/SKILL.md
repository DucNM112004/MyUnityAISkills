---
name: grill
description: Interview the user about a new feature or change until every decision is settled, then write the feature spec to docs/features/. Can start from a design document (GDD). Given an existing spec path, amends that spec instead. In rework mode, specs a restructure that keeps what the player sees (often an /audit item). User-invoked entry point for every new piece of work, and for spec changes found later.
argument-hint: "<feature idea in one sentence> [GDD path] | rework <what, or docs/audits/<report>.md R<n>> | <docs/features/<name>.md to amend> [new GDD path]"
disable-model-invocation: true
---

# /grill — turn an idea into a feature spec

Feature idea: $ARGUMENTS

## 1. Load context (facts are your job, not the user's)

- Read `docs/ProjectConfig.yaml` and `CLAUDE.md`.
- Read `docs/GLOSSARY.md`. Find related work by Grep on the idea's nouns across `docs/adr/` and `docs/features/`, and read only the matches. Use the glossary's words.
- If `docs/ARCHITECTURE.md` exists, read its Lookup and only the sections the idea touches (Grep `^## ` for the headings). Use them for `Found:` lines; check a fact in the code before a decision rests on it.
- If `docs/ProjectConfig.yaml` is missing, tell the user to run `/setup` first, and stop.
- If the argument is the path of an existing spec, this is an amend: skip to **Amend an existing spec** below.
- If the argument starts with `rework`, or names an audit report item (`docs/audits/<report>.md R3`), this is a rework: finish this section, then go to **Rework spec** below. If a feature turns out, while grilling, to add nothing the player can see, offer to switch to rework mode.
- **Session note.** For an amend, read the newest note in `docs/sessions/` whose `Spec:` line names the spec. For a new idea, read the newest note with `Spec: none` whose **Where in the flow** shows an unfinished `/grill`, and ask whether this continues it. If you use a note, take its settled answers as settled and its open questions as the next round, and say so in one line (`Resuming from docs/sessions/<note>: …`).
- If a spec in `docs/features/` already covers this idea:
  - still open (status not `done` or `dropped`) → offer to amend it instead of writing a second one;
  - `done` → write a new spec, and link the old one in its Goal (`Builds on docs/features/<old>.md`). Never reopen a `done` spec.
- **Source document.** If the user names or pastes a design document (GDD, design notes, mockups), read it first, before any question. Grep the code for what it names (classes, values, existing features). A link Claude cannot open (Google Docs, Confluence): ask the user to export it as Markdown into the repo (e.g. `docs/gdd/`) or paste it.
- If the idea is empty, ask for a one-sentence brief and confirm it before going on.

## 2. Grill

Use the `grilling` skill's method: work the design tree in short rounds of numbered questions, each with your recommended answer and its reason. Look facts up yourself (code, docs) instead of asking.

**With a source document**, what it settles counts as answered: don't ask it again. Ask only about:
- the branches below that it leaves open (limits, out of scope, what is saved, who tunes what are often missing);
- where it contradicts the current code or another spec, quoting both sides (`GDD §3: coins never go negative` vs `Wallet.Spend allows it (Wallet.cs:42)`);
- what it says vaguely ("fast", "a few", "rare"): ask for a number or a rule.

**Round 1 always includes Scope and Size**, so the depth of later rounds fits the feature: a size S feature usually needs one or two rounds.

Make sure the tree covers, at minimum:

| Branch | Ask about |
|---|---|
| Behaviour | What the player does and sees: the happy path, and the limits (zero, max, spam, disconnect, interrupted). |
| Scope | What is explicitly out of scope? Size (recommend one, see below). |
| Data | What is tunable and who tunes it. What is saved between sessions and what resets. (Where it lives in code is decided in `/design`.) |
| Contract | Only if client and server talk for this feature: endpoint/message names, payloads, error codes, versioning. The **server project owns the contract**. |

**Size** decides whether `/design` runs:
- **S**: fits a pattern the code already has, adds no new type that other code uses, about 1–3 Behaviour lines.
- **M**: new types or a new system, about 4–8 Behaviour lines.
- **L**: more than about 8 Behaviour lines. Propose splitting it into specs that are each playable on their own (which behaviours go where), and grill one at a time. Keep it as one L spec only if the user says it can't be split.

**Deferred decisions.** If the user can't decide something now (it needs a designer, the server team, a playtest), don't block on it: record it under `## Open questions` with who answers it and what it blocks. `/slice` won't plan until the questions that affect tasks are answered. A contract the server project has not settled yet is such a question.

A game it should feel like is useful context: ask only if the idea doesn't say. Skip branches that clearly do not apply, and say which you skipped. Game feel (effects, sound, camera, haptics) is **not** planned here; it is added later, once the mechanic plays.

## 3. Confirm, then write the spec

When the frontier is empty (or what is left is deferred to Open questions), draft the Behaviour lines and check each one:

- One action and one result the player can see. Write an internal requirement as something visible in play (saving → `Quit and reopen → coins still 70`).
- Concrete enough to check by playing (`- [ ] B2: With 0 coins, tap Buy → "Not enough coins" popup, coins unchanged`).
- Every limit asked about (zero, max, spam, disconnect, interrupted) has its own line or is listed under Out of scope.
- If there is a Contract, each error code the client shows is its own line.

Show the user, for confirmation: the **feature name**, Size, Out of scope, the Behaviour lines and any Open questions. The feature name is a short kebab name from the glossary's words (`item-shop`). It is the spec's file name and the commit scope: `/build` commits as `feat(<name>): …` and `/review` finds the feature's commits by it.

After the user's OK:

1. Copy `.claude/skills/grill/templates/feature-spec.md` to `docs/features/<feature-name>.md` and fill it from the answers. If there is a source document, add its path and the sections used to the Goal (`Source: docs/gdd/shop.md §2–4`). Delete optional sections that are empty. Keep it short: every later phase reads this file.
2. Write the Behaviour lines with stable IDs, `B<n>: action → expected result`.
3. New domain terms → add to `docs/GLOSSARY.md` (create from `.claude/skills/setup/templates/GLOSSARY.md` if missing), with `In code` as `—`: `/build` fills it in when it creates the type.
4. A decision that is hard to reverse, surprising, or a real trade-off → write an ADR with `.claude/skills/grill/templates/adr.md` as `docs/adr/NNNN-<kebab-title>.md` (next free number). Do not write ADRs for obvious choices.
5. Set the spec's `Size` and status `specced`. Leave `## Design` empty.

## 4. Finish

Show the spec path and a 3-line summary, then suggest the next command: size M/L → `/design docs/features/<name>.md`; size S → `/slice docs/features/<name>.md`. If `## Open questions` has entries that block tasks, say who must answer them before `/slice`. If `stack` does not name Unity, `/design`, `/slice` and `/build` do not apply: say so, and suggest implementing the spec directly, then `/review`. Do not write code in this skill.

## Rework spec

A rework changes how the code is built while the player sees no difference: an `/audit` priority, an ADR that moves away from a pattern, a system that blocks the next feature. Its spec has `Kind: rework` and lives in `docs/features/` like any spec. The later commands read the same sections (`## Behaviour`, `## Design`, `## Tasks`), so the flow is the same: `/design` (size M/L) → `/slice` → `/build` → `/review`.

1. **Load.** Read the source: the audit report item and the code it cites, the ADR, or the user's description. Find the code involved with Grep (owners, callers, the screens and saves it reaches); on Unity also by GUID and `m_MethodName` in prefabs, scenes and assets. Facts are your job.
2. **Grill** in rounds, as in step 2. Round 1 always includes Problem, Scope and Size. The tree covers:

   | Branch | Ask about |
   |---|---|
   | Problem | What hurts today and its consequence: a bug class, the cost of the next feature, a build break, data at risk. "It is messy" is not a consequence; if none can be named, recommend not doing the rework. |
   | Target | What is true in the code afterwards, checkable by reading or Grep (`only SaveService writes PlayerPrefs`, `nothing in Core/ references a UI type`). |
   | Behaviour to keep | What the player sees that runs through this code. Draft it from the code (screens, flows, saves it reaches), then ask the user to confirm and add what the code can't show. |
   | Must not change | Saved data (keys, format), serialized fields and their Inspector values, asset references and GUIDs, Addressables addresses, public APIs other code uses, the server contract. Find them in the code; the user confirms. Changing one is a migration: it needs an ADR and its own Behaviour line (`Load a save from before the rework → coins still 70`). |
   | Scope | Which owners and folders are in. Out of scope always includes new behaviour (→ a feature spec) and bugs found on the way (→ their own fix or spec). |

   **Size:** S = one owner, about 5 files or fewer, and no type that other code uses changes; M = one system, or types other code uses change; L = several systems: propose splitting into reworks that each leave the game working, and grill one at a time.
3. **Confirm, then write.** Check each line:
   - **Behaviour** (`B<n>`): one action and one result the player sees **today**, concrete enough to play. It must pass on the current code: `/build` plays every line once before the first task, and a line that fails then is a bug, not part of the rework.
   - **Target** (`T<n>`): one statement about the code, with the Grep or read that proves it (`check: Grep "PlayerPrefs.Set" outside Save/ finds nothing`).

   Show the user: the name (kebab, ending in `-rework`, e.g. `save-rework`; it is the file name and the commit scope, and `/build` commits as `refactor(<name>): …`), Size, Target, Behaviour, Must not change, Out of scope and Open questions. After the user's OK, copy `.claude/skills/grill/templates/rework-spec.md` to `docs/features/<name>.md` and fill it, with the source in the Goal (`Source: docs/audits/2026-12-14-all.md R3`). Write an ADR when the rework leaves a pattern the project used on purpose, or changes something under Must not change. Set status `specced`; leave `## Design` empty.
4. **Finish** as in step 4.

Amending a rework spec works as below; `T` IDs follow the same rules as `B` IDs.

## Amend an existing spec

Used when a spec proves wrong or incomplete later (often from `/build` or `/design`), or to answer its Open questions.

If the spec's status is `done`, don't amend it: suggest a new spec that links to it (step 1).

1. Read the spec and its related ADRs. If the user gives a new version of the source document, compare it with the spec and ask only about the differences; update the Source line. Ask only about what changes, in the `grilling` round format. Do not re-grill settled parts.
2. Edit the spec in place, checking new and changed lines as in step 3. Behaviour IDs are stable:
   - a new line takes the next free number;
   - a changed line keeps its ID and is unticked (it needs a new play check);
   - a dropped line is struck through with a reason (`- ~~B4: …~~ dropped: <reason>`), never deleted.
   Remove Open questions that are now answered.
3. Keep the status as it is. If the whole feature is cancelled, set it to `dropped`.
4. Show what changed (IDs added, changed, dropped). Then suggest the next command:
   - the change needs a type the `## Design` sketch lacks → `/design <spec>`;
   - the spec has a `## Tasks` table and a change touches a task, or a line a `done` task covered → `/slice <spec>` to re-slice;
   - otherwise continue where the flow was (e.g. `/build <spec>`).
