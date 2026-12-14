---
name: map
description: Map an existing project's architecture into docs/ARCHITECTURE.md (where each system lives, how new code plugs in, its lifecycle, one working example) so /grill, /design and /slice read one section instead of searching the code. Re-run to refresh the whole map or one area. User-invoked after /setup on a project that already has code.
argument-hint: "[area to refresh, e.g. \"saving\"; empty = whole project]"
disable-model-invocation: true
---

# /map — the project's architecture map

Area: $ARGUMENTS (empty: the whole project).

`docs/ARCHITECTURE.md` describes **what exists now and how it connects**. It is navigation, not law:

- **Rules** (how to write code) stay in `CLAUDE.md`, `.claude/rules/` and `docs/standards/`.
- **Decisions and their reasons** stay in ADRs (`docs/adr/`). The map links to them and never restates them.
- **Terms** stay in `docs/GLOSSARY.md`.

Each fact lives in one place. Do not change code in this skill.

## 0. Preconditions

- `docs/ProjectConfig.yaml` missing → tell the user to run `/setup` first, and stop.
- Read `docs/ProjectConfig.yaml` (`stack`, `code_roots`) and `CLAUDE.md`. List, don't read: the files in `.claude/rules/` and `docs/standards/`, and ADR titles (Grep `^# ` in `docs/adr/`). Read one only when an area touches it.
- **Session note.** Read the newest note in `docs/sessions/` with `Spec: none` whose **Where in the flow** shows an unfinished `/map`. If there is one, continue from it (areas done, questions open) and say so in one line (`Resuming from docs/sessions/<note>: …`).
- `docs/ARCHITECTURE.md` exists → this is a refresh (step 4).
- Almost no code yet → say the map would be empty, suggest running `/map` after the first features, and stop.

## 1. Pick the areas

- **Unity** (`stack` names Unity): the areas in `.claude/skills/map/references/unity-areas.md`.
- **Other stacks:**

| Area | Look for |
|---|---|
| Entry points | main, server start, request routing, CLI commands |
| Configuration | config files, environment variables, how settings load and which one wins |
| Data and persistence | database access, migrations, caches; who owns each table or store |
| Messaging | events, queues, pub/sub, webhooks |
| External services | SDKs, other services, the client–server contract |
| Build, test, deploy | the commands, CI, environments |
| Shared building blocks | libraries, helpers, middleware meant for reuse |

With an argument, map only the matching area or areas.

## 2. Trace each area

Facts are your job, as in the `grilling` skill's "Facts first". Per area:

- Find the owner with Grep (the area's hints, glossary terms, inside `code_roots`), not by reading folders. Read the owner and **one representative usage**: an existing feature that uses it. Add a second example only when it uses the area in a materially different way. Never read every similar implementation.
- Fill the section format from the template: Owner, Plug in, Lifecycle, Example, Links.
- Give it a **Status**:
  - **Traced**: followed from the owner to a real consumer.
  - **Located**: owner found, flow not followed; say what is missing.
  - **Absent**: searched and not found; name the searches. Never call an area absent without searching.

  Traced is not tested: the map says how code connects, not that it works.
- **Conflicts:** where the code contradicts an ADR or a rule, quote both sides (`ADR 0003: saves go through SaveService` vs `Wallet.cs:42 writes PlayerPrefs`). Never edit the ADR or the rule to match the code.
- **Intent questions:** what the code cannot tell you ("Is `GameManager` the way forward, or legacy?"). Note them; don't guess.

**Large project** (more than ~6 areas with substantial code, or several code roots): spawn one sub-agent per group of areas, in one message. Each gets the area list with its hints, the section format, the budget above, and "under 250 words per area". Before writing, read each owner file they cite: a sub-agent's report is not evidence.

## 3. Ask about intent (one round)

If there are conflicts or intent questions, ask them in one `grilling` round (at most ~5, most important first), each with your recommended answer. Each answer becomes:

- a fact in the map (`legacy; new features use Services`), or
- a rule, if it binds future code: propose one line for `CLAUDE.md` or `.claude/rules/<area>.md`, or an ADR from `.claude/skills/grill/templates/adr.md`. Write it only on the user's yes.

Unanswered questions go under the map's `## Open questions`, with who can answer.

## 4. Write or refresh

**New map:** copy `.claude/skills/map/templates/ARCHITECTURE.md` to `docs/ARCHITECTURE.md` and fill it. The Lookup table comes first: later commands read it and jump to one section. Keep each area to about 5–12 lines; link paths and types instead of pasting code. Delete template sections that don't apply.

**Refresh** (the map exists): read its Lookup and the sections in scope. Mark each area unchanged, changed, new or gone. Show the user that list, then update only the changed, new and gone sections, each with a new `Checked:` date. Keep the other sections and their dates as they are; don't rewrite the file.

The top `Checked:` line (date and short commit) changes only on a full run.

## 5. Finish

Show the path; the counts of Traced, Located and Absent areas, naming the Located ones and what is missing; and any open questions. Suggest committing the map.

Tell the user: `/grill`, `/design` and `/slice` now read the Lookup first; `/review`'s knowledge check proposes map updates when a feature changes an area; run `/map <area>` when an area changes outside the feature flow. If `.claude/skills/audit/` is installed, `/audit` can now assess the code area by area.

Stopping before the end: suggest `/handoff`, so the next `/map` resumes from the note.
