# game-dev-flow

A library of Claude Code skills for a small game team. It is not a plugin: each project installs only the skills it needs into its own `.claude/skills/`, and commits them so the whole team gets the same ones.

The workflow skills run every feature the same way, in any stack: interview → design → slice → test-first build → two-axis review → handoff, plus bug reports, ADRs and a debugging discipline. They know nothing about a specific engine or language. Each project supplies its own stack knowledge (see [Stack knowledge](#stack-knowledge)).

## Install into a project

Requirements: Node.js 18+, Git, and a local clone of this repo.

```
node install.js --list                                 # skills, presets, the hook
node install.js <project> workflow --hook              # the feature workflow + session-start hook
node install.js <project> diagnose bugs                # add single skills later
node install.js <project> --update                     # refresh after pulling this repo
node install.js <project> --remove bugs
```

- Skills a skill depends on are installed with it (`build` brings `tdd` and `design`).
- `.claude/workflow-skills.json` in the project records what was installed. `--update` skips any skill whose files were edited in the project (`--force` overwrites), and the installer never touches a `.claude/skills/` folder it did not install.
- `--hook` copies `hooks/session-start.js` to `.claude/hooks/` and adds it to `.claude/settings.json`.

Then, in the project: `/setup`, and try the loop on a small feature with `/grill <idea>`.

## Skills

| Skill | Type | Needs | What it does | Writes |
|---|---|---|---|---|
| `setup` | command | grilling | One-time setup: detects stack and build/test commands, asks you to confirm | `docs/ProjectConfig.yaml`, `docs/` folders |
| `grill` | command | setup, grilling, adr | Interviews you round by round until every decision is settled | `docs/features/<name>.md`, glossary, ADRs |
| `design` | command | grilling | 2–3 code designs compared by consequences; records your pick | `## Design` in the spec |
| `slice` | command | design | Vertical-slice tasks along the design, each with a seam and a test | task table in the spec |
| `build` | command | tdd, design | Test-first build loop with the project's own commands | code, tests, spec status |
| `review` | command | — | Standards axis + Spec axis (incl. design drift); small diffs inline, large ones in two sub-agents | review report |
| `handoff` | command | — | Session note for a teammate or the next session | `docs/sessions/<date>-<topic>.md` |
| `diagnose` | command | — | Builds a failing loop before any theory, ranks hypotheses, fixes, adds a regression test | fix + test |
| `bugs` | command | — | `report`, `triage`, `verify`, `close` bug reports | `docs/bugs/BUG-NNNN-<title>.md` |
| `adr` | command | — | `new` or `retrofit` architecture decision records | `docs/adr/` |
| `tdd` | knowledge | — | Red→green in vertical slices, good vs bad tests, faking boundaries | — |
| `grilling` | knowledge | — | The round-based interview method | — |

Presets: `workflow` (setup, grill, design, slice, build, review, handoff) and `all`.

`slice`, `bugs` and `diagnose` have these names because `/plan`, `/bug` and `/debug` are Claude Code built-in commands.

## The workflow

```
idea  ──/grill───▶ docs/features/<name>.md   behaviour, scope, size, seams, feel or ops, contract
      ──/design──▶ chosen code design in the spec (size M/L; size S skips it)
      ──/slice───▶ vertical-slice task table along the design
      ──/build───▶ per task: failing test (or play-test check) → code → project build/test commands
      ──/review──▶ Standards review + Spec review (incl. design drift), side by side
      ──PR──▶ merge
bug   ──/bugs report──▶ docs/bugs/BUG-NNNN-*.md ──/diagnose──▶ fix + regression test ──/bugs verify, close
docs  ──/adr new | retrofit──▶ docs/adr/NNNN-*.md
end   ──/handoff──▶ docs/sessions/<date>-<topic>.md (shown to the next session by the hook)
```

Spec status: `specced → designed → planned → in-progress → in-review → done`. With `team.ai_mode: guided` (default) Claude pauses after each task; `autonomous` pauses only for destructive actions or ambiguity.

### The design step

`/design` picks the code design before slicing, without you needing pattern names:

1. It reads the real code and the one or two existing features most like this one.
2. It asks how the feature will change, in game terms: more variants coming? designers tuning numbers? who else must react? saved? spawned often?
3. It shows 2–3 options, each with a sketch, what must change to "add the next one", cost now, and risk, plus a recommendation based on your answers and the existing code.
4. Option A is always the simple default. It recommends an upgrade (data asset, event channel, class per variant, state machine, pool, interface) only when it can name the signal that calls for it.
5. The choice goes into the spec as one line (`Design: B — ~15 skills, designers tune cooldowns`). `/build` follows it and stops to ask if it proves wrong; `/review` checks the code matches it.

## Stack knowledge

The workflow skills read stack facts from the project, in this order of authority:

| Where | What goes there |
|---|---|
| `docs/ProjectConfig.yaml` | stack, client/server, build and test commands, AI mode |
| `CLAUDE.md`, `.claude/rules/` | rules Claude must follow (path-scoped rules load only for matching files) |
| `docs/standards/` | coding and git standards for humans and the review |
| `docs/adr/` | decisions that are costly to reverse |
| `.claude/skills/<name>/SKILL.md` | the project's own stack how-tos (testing, architecture, debugging) |

Write these when a real feature needs them, not up front. Stack skills that prove useful across projects can be moved into this library's `skills/` and installed the same way.

## Repo layout

```
skills/<name>/        one installable skill: SKILL.md + its references/, templates/, scripts/
skills.json           types, summaries, requires, presets, hook
hooks/session-start.js
install.js
```

## Changing a skill

Authoring rules are in [`CLAUDE.md`](CLAUDE.md). Edit the skill, update `skills.json` if its dependencies changed, install into a scratch project to check, commit and push. Projects run `node install.js <project> --update`.

## Credits

Built from ideas in these MIT-licensed projects, adapted for this team:

- [mattpocock/skills](https://github.com/mattpocock/skills): grilling, TDD, two-axis code review, bug diagnosis, handoff
- [devdavv/unity-ai-workflow](https://github.com/devdavv/unity-ai-workflow): feature loop with game feel, ProjectConfig
- [IdoCohen560/claude-unity-game-studio](https://github.com/IdoCohen560/claude-unity-game-studio): the ideas for bug reports and ADR retrofit
