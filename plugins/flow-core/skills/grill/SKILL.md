---
name: grill
description: Interview the user about a new feature or design until every decision is settled, then write the feature spec to docs/features/. User-invoked entry point for every new piece of work.
argument-hint: "<feature idea in one sentence>"
disable-model-invocation: true
---

# /grill — turn an idea into a feature spec

Feature idea: $ARGUMENTS

## 1. Load context (facts are your job, not the user's)

- Read `docs/ProjectConfig.yaml` (`stack`, `kind`) and `CLAUDE.md`.
- Read `docs/GLOSSARY.md`. Find related work by Grep on the idea's nouns across `docs/adr/` and `docs/features/`, and read only the matches. Use the glossary's words.
- If `docs/ProjectConfig.yaml` is missing, tell the user to run `/flow-core:setup` first, and stop.
- If the idea is empty, ask for a one-sentence brief and confirm it before going on.

## 2. Grill

Use the `grilling` skill's method: work the design tree in rounds, ask the whole frontier at once, numbered, each with your recommended answer. Look facts up yourself (code, docs) instead of asking.

Make sure the tree covers, at minimum:

| Branch | Ask about |
|---|---|
| Behaviour | The player-visible / caller-visible outcome; the happy path; what happens at the limits (zero, max, spam, disconnect, interrupted). |
| Scope | Prototype or production? What is explicitly out of scope? Size: **S** (one class or a small change in an existing pattern), **M**, or **L** (recommend one). |
| References | 1–3 games, repos or docs that do this well, and what exactly to copy. |
| Data | What is tunable and who tunes it. (Where it lives in code is decided in `/flow-core:design`.) |
| Seams | Which public interfaces the tests will hit (confirm them now; `tdd` only tests at agreed seams). |
| Contract | If client and server talk for this feature: endpoint/message names, payloads, error codes, auth, versioning. The **server project owns the contract**. |
| Feel (`kind: client`) | Sensation (weight, sharpness, elasticity…), then VFX, SFX, camera, haptics, hitstop. Integrate now (default) or file as pending? |
| Ops (`kind: server`) | Persistence, idempotency, rate limits, observability (logs/metrics), migration needs. |

Skip branches that clearly do not apply, and say which you skipped.

## 3. Write the spec

When the frontier is empty and the user confirms shared understanding:

1. Copy `${CLAUDE_PLUGIN_ROOT}/templates/feature-spec.md` to `docs/features/<kebab-name>.md` and fill every section from the answers. Delete sections that do not apply to this project's `kind` (say "n/a" only if a reader would otherwise wonder).
2. Write each behaviour as a Gherkin scenario. These become tests, so make every Then observable at an agreed seam.
3. New domain terms → add to `docs/GLOSSARY.md` (create from `${CLAUDE_PLUGIN_ROOT}/templates/GLOSSARY.md` if missing).
4. A decision that is hard to reverse, surprising, or a real trade-off → write an ADR with `${CLAUDE_PLUGIN_ROOT}/templates/adr.md` as `docs/adr/NNNN-<kebab-title>.md` (next free number). Do not write ADRs for obvious choices.
5. Set the spec's `Size` and status `specced`. Leave `## Design` empty.

## 4. Finish

Show the spec path and a 3-line summary, then suggest the next command: size M/L → `/flow-core:design docs/features/<name>.md`; size S → `/flow-core:plan docs/features/<name>.md`. Do not write code in this skill.
