# game-dev-flow

A library of Claude Code skills for a small game team. It is not a plugin: each project installs only the skills it needs into its own `.claude/skills/`, and commits them so the whole team gets the same ones.

The workflow skills run every feature the same way: interview → design → slice → build (compile + your play check) → two-axis review → handoff. There are no automated tests in the flow: you verify by playing, and a project can add its own testing skill later. They assume no engine or language, except `/design`, `/slice` and `/build`, which are for Unity client projects. On other stacks (e.g. the game server) the flow is `/grill` → implement → `/review` → `/handoff`. Unity engine and package facts come from the `unity` skills; each project supplies its own conventions (see [Stack knowledge](#stack-knowledge)).

## Install into a project

Requirements: Node.js 18+, Git, and a local clone of this repo.

```
node install.js --list                                 # skills, presets, the hook
node install.js <project> workflow --hook              # the feature workflow + session-start hook
node install.js <project> review                       # add single skills later
node install.js <project> unity unity-skills           # Unity: engine skill + /unity-skills to pick package skills (the workflow preset has both)
node install.js --list <project>                       # marks what is installed there and which skills fit it (e.g. its Unity packages)
node install.js <project> --update                     # refresh after pulling this repo
node install.js <project> --remove handoff
```

- Skills a skill depends on are installed with it (`build` brings `design`).
- `.claude/workflow-skills.json` in the project records what was installed. `--update` skips any skill whose files were edited in the project (`--force` overwrites), and the installer never touches a `.claude/skills/` folder it did not install.
- `--hook` copies `hooks/session-start.js` to `.claude/hooks/` and adds it to `.claude/settings.json`.

Then, in the project: `/setup`; on a project with much existing code, `/map` once; then try the loop on a small feature with `/grill <idea>`.

## Skills

| Skill | Type | Needs | What it does | Writes |
|---|---|---|---|---|
| `setup` | command | grilling | One-time setup: detects stack, build command and branch policy, checks a Unity repo's git settings, asks you to confirm | `docs/ProjectConfig.yaml`, `docs/` folders |
| `map` | command | setup, grilling, grill | Maps an existing project: per area the owner, where new code plugs in, lifecycle and one working example; `/map <area>` refreshes one area | `docs/ARCHITECTURE.md` |
| `grill` | command | setup, grilling | Interviews you round by round until every decision is settled; with a spec path, amends that spec; `/grill rework …` specs a restructure that keeps what the player sees | `docs/features/<name>.md`, glossary, ADRs |
| `design` | command | grilling, grill, unity | 2–3 code designs compared by consequences; records your pick | `## Design` in the spec |
| `slice` | command | design, unity | Vertical-slice tasks along the design, each with its editor steps and a "done when" play check (Unity client) | task table in the spec |
| `build` | command | design, unity | Per task: code inside the design, compile, editor steps, your play check (Unity client) | code, spec status |
| `review` | command | — | Standards axis + Spec axis (incl. design drift); small diffs inline, large ones in two sub-agents | review report |
| `audit` | command | map, review | Report-only audit of existing code, part by part from the map, with `/review`'s check lists; separates risks from the project's own conventions, ranks fixes, proposes rule lines. Never changes code | `docs/audits/<date>-<scope>.md` |
| `handoff` | command | — | Session note for a teammate or the next session | `docs/sessions/<date>-<time>-<topic>.md` |
| `grilling` | knowledge | — | The round-based interview method | — |
| `unity` | knowledge | — | Unity engine facts for every Unity project: hard rules for serialized data, `.meta`, prefabs and player builds; tracing usage through assets; Editor steps and compile checks; lifecycle and async; APIs that changed between versions | — |
| `unity-unitask` | knowledge | unity | UniTask traps: work that outlives its GameObject, cancellation and `catch`, `async UniTaskVoid` and `.Forget()`, awaiting twice, timeouts, time scale, PlayerLoop timing, threads, tests | — |
| `unity-addressables` | knowledge | unity | Addressables traps: release every load and instance, release the exact result, `AssetReference` loads once, `await handle.Task` doesn't throw, `WaitForCompletion` deadlocks, Play Mode scripts hiding build problems, bundle memory and duplicates | — |
| `unity-vcontainer` | knowledge | unity | VContainer traps: register in the right `LifetimeScope`, the scope tree, lifetimes and disposal, `[Inject]` on MonoBehaviours needs a registration or `IObjectResolver.Instantiate`, entry points need `RegisterEntryPoint`, async startup, code stripping | — |
| `unity-dotween` | knowledge | unity | DOTween traps: tweens keep running after their object is gone (`SetLink`, `DOKill`), autoKill and stored references, recycling, Sequence and `From` rules, time scale and `SetUpdate(true)`, waits that end on kill, modules and setup | — |
| `unity-skills` | command | — | Shows the library's Unity skills, marks the ones that fit the project's packages, installs the ones you pick | `.claude/skills/` |

Presets: `workflow` (setup, map, grill, design, slice, build, review, handoff, unity-skills; `unity` comes with design) and `all` (the workflow plus `audit` and `grilling`).

`docs/ARCHITECTURE.md` (from `/map`) and ADRs answer different questions. The map says **what exists now and how it connects** (where saving lives, how a popup opens) and changes as the code changes. An ADR says **why one decision was made** and is never edited, only superseded. The map links to ADRs instead of repeating them; where code contradicts an ADR, `/map` reports the conflict and never rewrites the ADR. `/grill`, `/design` and `/slice` read the map's Lookup first, and `/review`'s knowledge check proposes map updates when a feature changes an area.

`slice` has that name because `/plan` is a Claude Code built-in command.

ADRs (`docs/adr/NNNN-*.md`) are plain files: `/grill`, `/design` and `/build` write one when a decision is costly to reverse, and every phase reads the ones for the area it touches.

## The workflow

```
once  ──/map─────▶ docs/ARCHITECTURE.md      existing projects: areas, owners, plug-in points, examples
idea  ──/grill───▶ docs/features/<name>.md   goal, scope, size, behaviour lines, tunables, contract
      ──/design──▶ chosen code design in the spec (size M/L; size S skips it)
      ──/slice───▶ vertical-slice task table along the design
      ──/build───▶ per task: code → compile → editor steps → you check "done when" in play
      ──/review──▶ Standards review + Spec review (incl. design drift), side by side
      ──PR──▶ merge
end   ──/handoff──▶ docs/sessions/<date>-<time>-<topic>.md (the hook shows the newest note whose spec is still open; /grill, /design, /slice and /build read the newest note for their spec and resume from it)
```

Spec status: `specced → designed → planned → in-progress → in-review → done` (or `dropped`). If the spec or design proves wrong mid-build, `/grill <spec>` amends the spec, `/design <spec>` records a new design, and `/slice <spec>` re-slices the tasks that are not finished. Claude works one task at a time on your current branch and waits for your play check before the next.

**Rework specs** (`/grill rework <what>` or `/grill rework docs/audits/<report>.md R3`) change how code is built while the player sees no difference. They use the same flow and file, with `Kind: rework`: Behaviour lines are what works **today** (played once as a baseline before `/build` starts; a line that fails then is a bug, not part of the rework), Target lines (`T1`) say what is true in the code afterwards, and Must not change lists saved data, Inspector values, references and APIs. `/slice` cuts safe steps that keep the game playable, each replaying the lines it touches; `/build` commits as `refactor(<name>)`; `/review` checks the Target lines, treats any visible change as scope creep and any Must-not-change change as a hard violation.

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
| `docs/ProjectConfig.yaml` | stack, build command, main branch |
| `CLAUDE.md`, `.claude/rules/` | rules Claude must follow (path-scoped rules load only for matching files) |
| `docs/standards/` | coding and git standards for humans and the review |
| `docs/adr/` | decisions that are costly to reverse |
| `.claude/skills/<name>/SKILL.md` | the project's own stack how-tos (testing, architecture, game feel) |

Write these when a real feature needs them, not up front.

### Unity skills

Unity knowledge comes in three layers, so each project gets only what it has:

| Layer | Where | Installed when |
|---|---|---|
| Engine | `unity` skill (this library) | every Unity project; `/design`, `/slice` and `/build` bring it |
| Package | `unity-<package>` skills (this library), one per package or optional module | you pick them: `/unity-skills` in a session, or `node install.js <project> unity-unitask` |
| Project | `.claude/rules/unity.md` (offered by `/setup`) and `CLAUDE.md` | the team writes its conventions there as features settle them |

Package skills so far: `unity-unitask`, `unity-addressables`, `unity-vcontainer`, `unity-dotween`. Add one when a project uses the package and has hit its traps (`/review`'s knowledge check flags candidates). Give it a `detect` entry in `skills.json` so `/unity-skills` and `--update` can point out the projects it fits; installing it stays your choice. `--skip <skill>` stops the suggestions for one project.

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

- [mattpocock/skills](https://github.com/mattpocock/skills): grilling, TDD, two-axis code review, handoff
- [devdavv/unity-ai-workflow](https://github.com/devdavv/unity-ai-workflow): feature loop with game feel, ProjectConfig
