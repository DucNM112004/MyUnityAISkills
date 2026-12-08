# game-dev-flow

A Claude Code workflow for a small game team, packaged as a plugin marketplace named **`game-dev-flow`** with one plugin, **flow-core** (0.4.0).

flow-core runs every feature the same way, in any stack: interview → design → plan → test-first build → two-axis review → handoff, plus bug reports, ADRs and a debugging discipline. It knows nothing about a specific engine or language. Each project supplies its own stack knowledge (see [Stack knowledge](#stack-knowledge)).

## Install

```
/plugin marketplace add DucNM112004/MyUnityAISkills
/plugin install flow-core@game-dev-flow
```

While editing this repo, add the marketplace from disk: `/plugin marketplace add E:/MyUnityAISkills`. Update after a push: `/plugin marketplace update game-dev-flow`.

Requirements: Claude Code, Node.js 18+ (the session-start hook), Git.

## Getting started

1. In the game project: `/flow-core:setup`. It detects the stack and the build/test commands, asks you to confirm, and writes `docs/ProjectConfig.yaml` plus the `docs/` folders.
2. Existing codebase: `/flow-core:adr retrofit` records the decisions already in the code.
3. Try the loop on a small feature: `/flow-core:grill <idea>`.

## The workflow

```
idea  ──/flow-core:grill───▶ docs/features/<name>.md   behaviour, scope, size, seams, feel or ops, contract
      ──/flow-core:design──▶ chosen code design in the spec (size M/L; size S skips it)
      ──/flow-core:plan────▶ vertical-slice task table along the design
      ──/flow-core:build───▶ per task: failing test (or play-test check) → code → project build/test commands
      ──/flow-core:review──▶ Standards review + Spec review (incl. design drift), side by side
      ──PR──▶ merge
bug   ──/flow-core:bug report──▶ docs/bugs/BUG-NNNN-*.md ──/flow-core:debug──▶ fix + regression test ──bug verify/close
docs  ──/flow-core:adr new | retrofit──▶ docs/adr/NNNN-*.md
end   ──/flow-core:handoff──▶ docs/sessions/<date>-<topic>.md (shown to the next session automatically)
```

Spec status: `specced → designed → planned → in-progress → in-review → done`. With `team.ai_mode: guided` (default) Claude pauses after each task; `autonomous` pauses only for destructive actions or ambiguity.

### The design step

`/flow-core:design` picks the code design before planning, without you needing pattern names:

1. It reads the real code and the one or two existing features most like this one.
2. It asks how the feature will change, in game terms: more variants coming? designers tuning numbers? who else must react? saved? spawned often?
3. It shows 2–3 options, each with a sketch, what must change to "add the next one", cost now, and risk, plus a recommendation based on your answers and the existing code.
4. Option A is always the simple default. It recommends an upgrade (data asset, event channel, class per variant, state machine, pool, interface) only when it can name the signal that calls for it.
5. The choice goes into the spec as one line (`Design: B — ~15 skills, designers tune cooldowns`). `/build` follows it and stops to ask if it proves wrong; `/review` checks the code matches it.

## Commands

| Command | What it does | Writes |
|---|---|---|
| `/flow-core:setup` | One-time project setup: stack, build/test commands, AI mode | `docs/ProjectConfig.yaml`, `docs/` folders |
| `/flow-core:grill <idea>` | Interviews you round by round until every decision is settled | `docs/features/<name>.md`, glossary terms, ADRs |
| `/flow-core:design <spec>` | 2–3 designs compared by consequences; records your pick | `## Design` in the spec |
| `/flow-core:plan <spec>` | Vertical slices along the design, each with a seam and a test | task table in the spec |
| `/flow-core:build <spec> [task]` | Test-first build loop using the project's own commands | code, tests, spec status |
| `/flow-core:review [ref]` | Standards axis + Spec axis; small diffs inline, large ones in two sub-agents | review report |
| `/flow-core:debug <symptom>` | Builds a failing loop before any theory, ranks hypotheses, fixes, adds a regression test | fix + test |
| `/flow-core:bug report\|triage\|verify\|close` | Files, ranks, verifies and closes bug reports | `docs/bugs/BUG-NNNN-<title>.md` |
| `/flow-core:adr retrofit [path]\|new <title>` | Records architecture decisions; `retrofit` finds the ones already in the code | `docs/adr/` |
| `/flow-core:handoff [next focus]` | Session note for a teammate or the next session | `docs/sessions/<date>-<topic>.md` |

Knowledge skills that load automatically: `tdd` (red→green in vertical slices, good vs bad tests, faking boundaries), `grilling` (the interview method behind `grill`, `design` and `setup`).

The session-start hook prints one line of project config, the branch, active specs and the newest handoff note. It is silent in projects without `docs/ProjectConfig.yaml`.

## Stack knowledge

flow-core reads stack facts from the project, in this order of authority:

| Where | What goes there |
|---|---|
| `docs/ProjectConfig.yaml` | stack, client/server, build and test commands, AI mode |
| `CLAUDE.md`, `.claude/rules/` | rules Claude must follow (path-scoped rules load only for matching files) |
| `docs/standards/` | coding and git standards for humans and the review |
| `docs/adr/` | decisions that are costly to reverse |
| `.claude/skills/<name>/SKILL.md` | reusable stack how-tos (testing, architecture, debugging) |

Write these when a real feature needs them, not up front. Once a few projects share the same stack skills, they can be lifted into a stack plugin in this marketplace.

## Repo layout

```
.claude-plugin/marketplace.json     marketplace "game-dev-flow"
plugins/flow-core/
├── skills/      setup, grill, grilling, design, plan, build, tdd, review, debug, bug, adr, handoff
├── templates/   ProjectConfig.yaml, feature-spec, adr, bug, session, GLOSSARY, GIT_CONVENTIONS
├── scripts/     session-start.js
└── hooks/hooks.json
```

## Changing the workflow

Authoring rules are in [`CLAUDE.md`](CLAUDE.md). Edit the skill or template, run `claude plugin validate plugins/flow-core` and `claude plugin validate .`, bump `version`, commit and push.

## Credits

Built from ideas in these MIT-licensed projects, adapted for this team:

- [mattpocock/skills](https://github.com/mattpocock/skills): grilling, TDD, two-axis code review, bug diagnosis, handoff
- [devdavv/unity-ai-workflow](https://github.com/devdavv/unity-ai-workflow): feature loop with game feel, ProjectConfig
- [IdoCohen560/claude-unity-game-studio](https://github.com/IdoCohen560/claude-unity-game-studio): the ideas for bug reports and ADR retrofit
