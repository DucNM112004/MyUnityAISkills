# game-dev-flow

A Claude Code workflow for a small game team, packaged as a plugin marketplace. It takes a feature from idea to merged PR the same way every time (interview → spec → plan → test-first build with game feel → two-axis review → handoff), and adapts to each project's stack through swappable **conventions** instead of hard-coded rules.

| Plugin | Install in | Gives you |
|---|---|---|
| **flow-core** | every project | the workflow commands, the `tdd` and `grilling` skills, the conventions engine, a session-start hook |
| **unity-flow** | Unity 6 client projects | project setup (new or adopt), the Unity build loop and polish pass, Unity skills, Unity conventions, guard + lint hooks |
| **go-flow** | Go game-server projects | project setup, the Go build loop, Go server and API-contract skills, Go conventions, a gofmt/vet hook |

Unity projects use **flow-core + unity-flow**; server projects use **flow-core + go-flow**.

Version: 0.2.0 (all three plugins).

## Install

Requirements: Claude Code, Node.js (hooks), Git. Unity projects: Unity 6. Server projects: Go.

In Claude Code, once per machine:

```
/plugin marketplace add <owner>/<this-repo>
/plugin install flow-core@game-dev-flow
/plugin install unity-flow@game-dev-flow
/plugin install go-flow@game-dev-flow
```

Install only the stack plugins you need. While working on this repo itself, add the marketplace from a local path instead: `/plugin marketplace add D:/MyUnityAISkills`.

Setup also writes a `.claude/settings.json` into each game project that points to this marketplace and enables the right plugins, so teammates get the same plugins when they open the project.

## Getting started

### A new Unity or Go project

1. Open Claude Code in the project folder (the Unity project root, or the Go module root).
2. Run `/unity-flow:setup new` or `/go-flow:setup`. Answer one round of questions.
3. Return to Unity so it imports the new files (Unity only).
4. Try the loop on something small: `/flow-core:grill <feature idea>`.

### An existing Unity project

1. Run `/unity-flow:setup adopt`. It reads the codebase and git history, detects every convention with evidence (e.g. "UniTask in 129 files, Awaitable in 0"), and asks you to confirm in one round.
2. It writes `docs/ProjectConfig.yaml`, generates the conventions, and appends a workflow block between `<!-- flow:begin -->` / `<!-- flow:end -->` markers to your existing `CLAUDE.md`. It **never** rewrites your CLAUDE.md and creates no folders, assemblies or code under `Assets/`.
3. Read the risks it reports (e.g. a keystore tracked in git) and fix them yourself.
4. Commit the workflow files in one commit, then try `/flow-core:grill` on a small real feature.

For an existing Go project, `/go-flow:setup` detects the conventions the same way.

## The workflow

```
idea ──/flow-core:grill──▶ docs/features/<name>.md  (behaviour, seams, feel, contract, play-test checks)
     ──/flow-core:plan───▶ vertical-slice task table in the spec
     ──/unity-flow:feature or /go-flow:feature──▶ build task by task: test (or play-test check) first, then code
     ──/flow-core:review─▶ Standards axis + Spec axis, side by side
     ──PR──▶ merge
bugs ──/flow-core:debug── feedback loop → reproduce → ranked hypotheses → fix + regression test
feel ──/unity-flow:polish─ pending feel rows → implement → tune with the team
stack ──/flow-core:configure── apply conventions after editing ProjectConfig
end of session ──/flow-core:handoff──▶ docs/sessions/<date>-<topic>.md
```

### Commands (you type these)

| Command | What it does |
|---|---|
| `/flow-core:grill <idea>` | Interviews you round by round until every decision is settled, then writes the feature spec, glossary terms and ADRs |
| `/flow-core:plan <spec>` | Splits a spec into vertical-slice tasks, each with a seam and a test, written back into the spec |
| `/unity-flow:feature <spec>` | Unity build loop: per task, test or play-test check first, code in the project's conventions, game feel in the same pass |
| `/go-flow:feature <spec>` | Go build loop: contract change first, failing test, handler/service/store, `go test -race` |
| `/flow-core:review [ref]` | Two parallel reviews of the diff: project standards (plus a code-smell baseline) and the spec |
| `/flow-core:debug <symptom>` | Disciplined diagnosis: a tight failing loop before any theory, then hypotheses, fix and regression test |
| `/unity-flow:polish [spec]` | Game feel pass: implement pending feel rows, tune values in data, check performance |
| `/flow-core:handoff [next focus]` | Writes a session note to `docs/sessions/` for a teammate or the next session |
| `/flow-core:configure [--list]` | Compiles the project's conventions; `--list` shows every axis and option |
| `/unity-flow:setup [new\|adopt]`, `/go-flow:setup` | One-time project setup (safe to re-run; never overwrites without asking) |

### Skills (Claude loads these automatically when relevant)

| Plugin | Skills |
|---|---|
| flow-core | `tdd` (red→green method, good/bad tests, faking boundaries), `grilling` (the interview method) |
| unity-flow | `unity-architecture`, `unity-testing`, `unity-game-feel`, `unity-ugui`, `unity-debugging`, `unity-backend-client`, `unity-editor-tools` |
| go-flow | `go-server` (layout, HTTP, persistence, real-time, debugging), `api-contract` (contract ownership and versioning) |

### Hooks (run automatically)

| Hook | Plugin | Does |
|---|---|---|
| Session start | flow-core | Shows the project config, branch, active specs and newest handoff note; warns when `ProjectConfig.yaml` changed since conventions were generated |
| Guard (before edits) | unity-flow | Blocks edits to `.meta` files and to `Library/`, `Temp/`, `Logs/`, `obj/`, `UserSettings/` |
| C# lint (after edits) | unity-flow | Checks only the lines Claude just wrote, only inside your code roots, against the project's lint rules; reports, never blocks |
| Go check (after edits) | go-flow | Runs `gofmt -w` on the file and `go vet` on its package; silent when Go is not installed |

## Conventions: changing your stack

Skills never hard-code one way of writing code. Every stack choice is an **axis** in the project's `docs/ProjectConfig.yaml`. Unity defaults:

```yaml
conventions:
  architecture: so-first           # so-first | dacodelaac
  assemblies: asmdef-per-feature   # asmdef-per-feature | single-assembly
  async: awaitable                 # awaitable | unitask
  serialization: unity             # unity | odin
  naming: underscore-private       # underscore-private | serialized-plain
  logging: gamedebug               # gamedebug | unity-debug
  testing: asmdef-tests            # asmdef-tests | editor-folder-tests | none
  ui: ugui                         # ugui
  tweening: none                   # none | dotween | primetween
  haptics: none                    # none | nice-vibrations
  backend: none                    # none | rest | ugs
```

An existing project on the in-house framework might instead use `architecture: dacodelaac`, `assemblies: single-assembly`, `async: unitask`, `serialization: odin`, `naming: serialized-plain`, `logging: unity-debug`, `testing: editor-folder-tests`, `tweening: dotween`, `haptics: nice-vibrations`, `backend: ugs`.

Go axes: `router` (stdlib | chi), `db` (postgres-sqlc | postgres-pgx | none), `realtime` (none | websocket), `contract` (openapi | protobuf).

### How it works

Each option is a module, `plugins/<stack>-flow/conventions/<axis>/<option>.md`, with four sections:

- **Rules**: a checklist.
- **Patterns**: canonical code for that option.
- **Translate**: how to rewrite the skills' default examples.
- **Detect**: how setup recognises the option in an existing codebase.

An optional `<option>.lint.json` adds lint rules for the hook. `_base.md` holds rules that apply to every project of that stack.

`/flow-core:configure` compiles the selected modules into the project:

| Generated file | Used by |
|---|---|
| `.claude/flow/conventions.md` | every skill, before writing or reviewing code; it overrides the skills' examples |
| `.claude/flow/conventions.lock.json` | hooks (lint rules, code roots) and the session-start staleness check |
| `.claude/rules/<stack>-conventions.md` (+ `-tests-`) | Claude Code's path-scoped rules and `/flow-core:review` |

Commit `docs/ProjectConfig.yaml`, `docs/conventions/`, `.claude/flow/` and `.claude/rules/` together so the whole team works from the same conventions.

### Common changes

| You want to… | Do this |
|---|---|
| Switch an option (e.g. Awaitable → UniTask) | Edit one line in `conventions:`, run `/flow-core:configure`, commit. Existing code is not rewritten; configure points out contradictions in CLAUDE.md and suggests a migration spec. |
| See every axis and option | `/flow-core:configure --list` |
| Add an option for every project | Copy `plugins/<stack>-flow/conventions/_template.md` to `conventions/<axis>/<option>.md`, fill the four sections, bump the plugin version |
| Add a whole new axis | Add it to that library's `_library.json` with a default, then add its option modules |
| Use a project-only option | Write `docs/conventions/<axis>.md` in the game project and set the axis to `custom` |
| Add project-specific rules | Write `docs/conventions/project.md` (added on top of everything; optional `project.lint.json`) |
| Silence a noisy lint rule | `lint.disabled: [rule-id]` in `ProjectConfig.yaml`, then configure |

## What a game project looks like

```
CLAUDE.md                 project rules (new: generated; adopt: your file + a flow block)
.claude/settings.json     team plugin settings (marketplace + enabled plugins)
.claude/flow/             generated conventions brief + lock (commit)
.claude/rules/            generated path-scoped checklists (commit)
docs/ProjectConfig.yaml   stack, code roots, conventions, team settings
docs/conventions/         project-only convention overrides (optional)
docs/standards/           git conventions (+ coding/naming in new projects)
docs/features/            one spec per feature: specced → planned → in-progress → in-review → done
docs/adr/                 decisions worth remembering
docs/sessions/            handoff notes
docs/GLOSSARY.md          domain words; code and tests use them
docs/GDD.md               whole-game design (Unity)
contracts/                API contract (Go server projects own it)
```

### Client ↔ server

The **server project owns the contract** (`contracts/`, OpenAPI or protobuf, versioned and tagged `contract-vX.Y`). A Unity client with `backend: rest` consumes a tagged copy through the `unity-backend-client` skill; with `backend: ugs` it talks to Unity Gaming Services and Cloud Code instead. A feature that spans both projects is grilled once, then built as two specs: the server spec changes the contract first, and the client spec references that contract version.

## Repo layout

```
.claude-plugin/marketplace.json
plugins/
├── flow-core/
│   ├── skills/        grill, plan, tdd, grilling, review, debug, handoff, configure
│   ├── templates/     feature-spec, adr, session, GLOSSARY, GIT_CONVENTIONS
│   ├── scripts/       resolve-conventions.js (engine), session-start.js
│   └── hooks/hooks.json
├── unity-flow/
│   ├── skills/        setup, feature, polish, unity-* knowledge skills
│   ├── conventions/   _library.json, _base*, _template.md, <axis>/<option>.md (+ .lint.json)
│   ├── templates/     CLAUDE.md, ProjectConfig.yaml, GDD, standards, gitignore/gitattributes
│   ├── scripts/       unity-guard.js, csharp-lint.js
│   └── hooks/hooks.json
└── go-flow/
    ├── skills/        setup, feature, go-server, api-contract
    ├── conventions/   _library.json, _base*, <axis>/<option>.md
    ├── templates/     CLAUDE.md, ProjectConfig.yaml, standards
    ├── scripts/       go-check.js
    └── hooks/hooks.json
```

- A skill with `disable-model-invocation: true` is a command you type; the others load automatically when their description matches the task.
- `templates/` holds files that setup copies into game projects.
- Hooks are Node scripts (no jq or Python needed, Windows-safe). They never crash a session: on an internal error they exit quietly.

## Changing the workflow

1. Edit the skill, template or convention module here. See `CLAUDE.md` for the authoring rules.
2. After changing conventions, test the engine on a scratch project:
   ```
   node plugins/flow-core/scripts/resolve-conventions.js --project <scratch-project> --library plugins/unity-flow/conventions
   ```
3. Validate: `claude plugin validate plugins/<plugin>` and `claude plugin validate .`
4. Bump `version` in the plugin's `plugin.json`, commit, push.
5. Teammates run `/plugin marketplace update game-dev-flow`.

Keep skills small and specific; delete what the team stops using.

## Known limits

- **Not yet tried in a live project:** the plugins have been validated and their scripts tested on scratch projects, not yet run end to end in a real game project.
- **`testing: editor-folder-tests`:** assumes NUnit resolves in an `Editor` folder without an asmdef; this depends on the Test Framework version. The module includes a one-time check in the Test Runner, with fallbacks.
- **Lint is regex-based:** it can miss things or flag false positives. `/flow-core:review` is the real check.
- **`[UNVERIFIED]` library details:** third-party API details (WebSocket libraries, migration tools, haptics, UGS SDK method names) are marked `[UNVERIFIED]` until checked against the installed version.
- **Team auto-enable:** the `extraKnownMarketplaces` / `enabledPlugins` format in `.claude/settings.json` should be confirmed on a teammate's machine.

## Credits

Built from ideas and text in these MIT-licensed projects, adapted for this team:

- [mattpocock/skills](https://github.com/mattpocock/skills): grilling, TDD, two-axis code review, bug diagnosis, handoff
- [devdavv/unity-ai-workflow](https://github.com/devdavv/unity-ai-workflow): feature loop with game feel, ProjectConfig, Unity standards, game-feel references
- [IdoCohen560/claude-unity-game-studio](https://github.com/IdoCohen560/claude-unity-game-studio): path-scoped rules, guard hooks, verification tags

## License

MIT. Text adapted from the sources above stays under their licenses.
