# game-dev-flow

A Claude Code workflow for a small game team (Unity 6 client + Go server), packaged as a plugin marketplace named **`game-dev-flow`**.

It does two things:

1. **Runs every feature the same way:** interview → spec → plan → test-first build (with game feel) → two-axis review → handoff, plus bug reports, ADRs and performance passes.
2. **Writes code in each project's own style:** every stack choice (architecture, async library, naming, DI, animation…) is a swappable **convention module**. A project picks its options in `docs/ProjectConfig.yaml`; skills and lint hooks follow them.

| Plugin | Version | Install in | Gives you |
|---|---|---|---|
| **flow-core** | 0.3.0 | every project | workflow commands (`grill`, `plan`, `review`, `debug`, `bug`, `adr`, `handoff`, `configure`), `tdd` and `grilling` skills, the conventions engine, a session-start hook |
| **unity-flow** | 0.3.1 | Unity 6 client projects | setup (new or adopt), build loop, polish pass, batch-mode compile/test runner, 9 Unity skills, 14 convention axes, guard + C# lint hooks |
| **go-flow** | 0.3.0 | Go game-server projects | setup, build loop, `go-server` and `api-contract` skills, 4 convention axes, gofmt/vet hook |

A Unity project installs **flow-core + unity-flow**. A server project installs **flow-core + go-flow**.

---

## Contents

- [Requirements](#requirements)
- [Install](#install)
- [Getting started](#getting-started)
- [The workflow](#the-workflow)
- [Commands](#commands)
- [Unity from the command line (no MCP)](#unity-from-the-command-line-no-mcp)
- [Bugs and decisions](#bugs-and-decisions)
- [Skills](#skills)
- [Hooks](#hooks)
- [Conventions](#conventions)
- [What a game project looks like](#what-a-game-project-looks-like)
- [Repo layout](#repo-layout)
- [Changing the workflow](#changing-the-workflow)
- [What has been verified](#what-has-been-verified)
- [Known limits](#known-limits)

## Requirements

| Tool | Needed for | Tested with |
|---|---|---|
| Claude Code | everything | — |
| Node.js 18+ | all hooks and scripts (no jq or Python) | 20.13 |
| Git | specs, branches, ADR history | — |
| Unity 6 | Unity projects; the batch runner uses the editor installed by Unity Hub | 6000.3.18f1 |
| Unity Test Framework | Unity tests (`com.unity.test-framework`, direct or indirect) | 1.6.0 |
| Go 1.23+ | Go projects (`go build`, `go test`, gofmt/vet hook) | not yet installed on the authoring machine |

## Install

In Claude Code, once per machine:

```
/plugin marketplace add DucNM112004/MyUnityAISkills
/plugin install flow-core@game-dev-flow
/plugin install unity-flow@game-dev-flow
/plugin install go-flow@game-dev-flow
```

Install only the stack plugins you need. While editing this repo, add the marketplace from disk instead: `/plugin marketplace add D:/MyUnityAISkills`.

Update after a new version is pushed: `/plugin marketplace update game-dev-flow`.

Setup also writes `.claude/settings.json` in each game project (`extraKnownMarketplaces` + `enabledPlugins`), so teammates who open the project are offered the same plugins.

## Getting started

### New Unity project

1. Open Claude Code in the Unity project root (the folder with `Assets/` and `ProjectSettings/`).
2. `/unity-flow:setup new`. Answer one round of questions: project name, code roots, Unity Editor path, each convention axis, dev mode.
3. Setup writes `docs/ProjectConfig.yaml`, `CLAUDE.md`, `docs/` folders, `.claude/flow/` + `.claude/rules/` (generated conventions), `docs/standards/`, `.gitignore`/`.gitattributes`, and the code-root skeleton (`Assets/_Project/Core`, `Features`, `Scenes`, `Settings`, plus asmdefs when `assemblies: asmdef-per-feature`). It checks that the Test Framework package is installed and offers to add it.
4. Switch to Unity so it imports the files, then close the Editor and run `/unity-flow:check` to confirm batch mode works.
5. Try the loop on a small feature: `/flow-core:grill <idea>`.

### Existing Unity project (adopt)

1. `/unity-flow:setup adopt`. It reads the code, packages and git history and detects each axis with evidence, e.g. `async: unitask — UniTask in 129 files, Awaitable in 0`.
2. You confirm or change the table in one round. It writes `docs/ProjectConfig.yaml` and the generated conventions.
3. Your `CLAUDE.md` is **never rewritten**: a workflow block is appended between `<!-- flow:begin -->` and `<!-- flow:end -->`. Adopt mode creates nothing under `Assets/`.
4. Read the risks it reports (for example a keystore or service-account file tracked in git) and fix them yourself.
5. `/flow-core:adr retrofit` to record the decisions already in the code (framework, packages, assembly layout…).
6. Commit the workflow files in one commit, then `/flow-core:grill` a small real feature.

### Go server project

`/go-flow:setup [module path]` in the module root. With no `go.mod` it scaffolds `cmd/server`, `internal/config`, `internal/httpapi` (with `/healthz` and its test), `contracts/` and runs `go build` / `go test`. With existing code it detects the conventions and skips scaffolding.

## The workflow

```
idea  ──/flow-core:grill──▶ docs/features/<name>.md   behaviour, seams, feel table, contract, play-test checks
      ──/flow-core:plan───▶ vertical-slice task table written into the spec
      ──/unity-flow:feature | /go-flow:feature──▶ per task: failing test (or play-test check) → code → verify
      ──/unity-flow:check─▶ compile + EditMode/PlayMode tests in batch mode
      ──/flow-core:review─▶ Standards review + Spec review, side by side
      ──PR──▶ merge
bug   ──/flow-core:bug report──▶ docs/bugs/BUG-NNNN-*.md ──/flow-core:debug──▶ fix + regression test ──bug verify/close
feel  ──/unity-flow:polish──▶ pending feel-table rows implemented and tuned in data
stack ──edit ProjectConfig conventions──/flow-core:configure──▶ regenerated rules + lint
docs  ──/flow-core:adr new | retrofit──▶ docs/adr/NNNN-*.md
end   ──/flow-core:handoff──▶ docs/sessions/<date>-<topic>.md (shown to the next session automatically)
```

Spec status moves `specced → planned → in-progress → in-review → done`. In `team.ai_mode: guided` (default) Claude pauses after each task; `autonomous` continues and pauses only for destructive actions or ambiguity.

## Commands

You type these. Each writes to a fixed place, so the team can find the output.

| Command | What it does | Writes |
|---|---|---|
| `/flow-core:grill <idea>` | Interviews you round by round until every decision is settled | `docs/features/<name>.md`, glossary terms, ADRs |
| `/flow-core:plan <spec>` | Splits the spec into vertical slices, each with a seam and a test | task table in the spec |
| `/unity-flow:feature <spec> [task]` | Unity build loop: test or play-test check first, code in the project's conventions, game feel in the same pass | code, tests, spec status |
| `/go-flow:feature <spec> [task]` | Go build loop: contract change first, failing test, handler/service/store, `go test -race` | code, tests, `contracts/CHANGELOG.md` |
| `/unity-flow:check [compile\|test editmode\|test playmode] [filter]` | Compiles or runs tests with Unity in batch mode and reports only errors and failures | `TestResults/*.log`, `TestResults/*.xml` |
| `/flow-core:review [ref]` | Two parallel reviews of the diff: project standards (+ code-smell baseline) and the spec | review report |
| `/flow-core:debug <symptom or BUG-NNNN>` | Builds a failing loop before any theory, ranks hypotheses, fixes, adds a regression test | fix + test |
| `/flow-core:bug report\|triage\|verify\|close` | Files, ranks, verifies and closes bug reports | `docs/bugs/BUG-NNNN-<title>.md` |
| `/flow-core:adr retrofit [path]\|new <title>` | Records architecture decisions; `retrofit` finds the ones already in the code | `docs/adr/NNNN-<title>.md`, `docs/adr/README.md` |
| `/unity-flow:polish [spec]` | Game-feel pass: implement pending feel rows, tune values in data, check performance | code, feel table |
| `/flow-core:handoff [next focus]` | Session note for a teammate or the next session | `docs/sessions/<date>-<topic>.md` |
| `/flow-core:configure [--list]` | Compiles the chosen conventions; `--list` shows every axis and option | `.claude/flow/`, `.claude/rules/` |
| `/unity-flow:setup [new\|adopt]`, `/go-flow:setup` | One-time project setup; safe to re-run, never overwrites without asking | see [Getting started](#getting-started) |

## Unity from the command line (no MCP)

`/unity-flow:check` drives Unity through its batch mode with [`plugins/unity-flow/scripts/unity-batch.js`](plugins/unity-flow/scripts/unity-batch.js). No Editor plugin or MCP server is needed.

```
node unity-batch.js compile                                  # -batchmode -nographics -quit
node unity-batch.js test --platform EditMode [--filter X]    # -runTests, NUnit XML
node unity-batch.js test --platform PlayMode
node unity-batch.js parse-log TestResults/compile.log        # re-read without starting Unity
node unity-batch.js parse-results TestResults/editmode.xml
```

Options: `--project <path>` (default `.`), `--editor <Unity.exe>`, `--force` (skip the open-project check).

**Which Unity it uses**, first match wins:

1. `--editor`
2. `unity.editor_path` in `docs/ProjectConfig.yaml`
3. `$UNITY_EDITOR`
4. the Unity Hub default for the version in `ProjectSettings/ProjectVersion.txt` (`C:/Program Files/Unity/Hub/Editor/<version>/Editor/Unity.exe` on Windows, `/Applications/Unity/Hub/Editor/<version>/Unity.app/...` on macOS)

**Output** — only what matters:

```
Compile errors (1):
  Assets/Game/Calc.cs(5,52): CS0103 The name 'c' does not exist in the current context
COMPILE FAILED (exit 1, 3s)

Tests: Failed(Child) — 1/2 passed, 1 failed, 0 skipped
  FAIL Scratch.Tests.CalcTests.Add_Deliberately_Fails
       Expected: 5
         But was:  4
       at ... CalcTests.cs:16
```

| Exit code | Meaning |
|---|---|
| 0 | compiled / all tests passed |
| 1 | compile errors or failing tests (listed) |
| 3 | could not run: project open in the Editor, Unity not found, Test Framework missing, bad arguments |

**Before a test run** it checks `Packages/packages-lock.json` for `com.unity.test-framework` (counted when another package pulls it in). If it is missing it stops and prints the manifest line to add, with the version bundled in your editor.

**The one catch: Unity opens a project in one instance only.** While the project is open in the Editor (`Temp/UnityLockfile` is held), batch mode cannot open it and the runner exits 3. Options:

- close the Editor, run the check, reopen;
- keep a second checkout for batch runs (`git worktree add ../<Project>-ci <branch>`, then `--project ../<Project>-ci`; it imports its own `Library/` once);
- run **Window → General → Test Runner** yourself and paste the result.

The first run on a project imports everything and can take many minutes; later runs take seconds to a minute. Batch mode cannot read the live Console, inspect a running scene or press Play: use PlayMode tests or logs for runtime bugs. Add `/TestResults/` to `.gitignore` (setup's template already does).

## Bugs and decisions

### `/flow-core:bug`

One bug per file in `docs/bugs/BUG-NNNN-<kebab-title>.md` (template: `plugins/flow-core/templates/bug.md`). Numbers are never reused.

| Severity | Meaning |
|---|---|
| S1 Blocker | crash, save/data loss, purchase or currency broken, cannot progress, store rejection |
| S2 Major | core feature broken, no reasonable workaround |
| S3 Minor | wrong but has a workaround, or non-core feature |
| S4 Trivial | cosmetic, text, polish |

Priority is separate: P1 now, P2 this milestone, P3 backlog. Status: `open → confirmed → in-progress → fixed → verified → closed` (or closed as `wont-fix`, `duplicate`, `cannot-reproduce`, `by-design`).

- `report` asks only for what is missing (repro steps, expected/actual, frequency, build, device, evidence, severity), checks for duplicates, and notes suspicions without changing code.
- `triage` prints all open bugs sorted by priority, severity and age, flags incomplete or stale reports, and applies only the changes you approve.
- `verify BUG-NNNN` re-runs the regression test (`/unity-flow:check test --filter …` or `go test -run …`) and records the result.
- Fix commits reference the bug: `fix(combat): boss spawn check (BUG-0012)`.

### `/flow-core:adr`

ADRs in `docs/adr/NNNN-<title>.md` with an index in `docs/adr/README.md`. One decision per file, one screen long.

`retrofit` is for code that already exists:

1. Reads manifests, project settings, asmdefs, base classes and patterns, and counts evidence (`212 classes derive from BaseMono`).
2. Shows a table of 5–12 candidate decisions with evidence and confidence; you pick, merge or drop rows.
3. Asks only what code cannot tell: **why**, rejected alternatives, known pain. "Don't know" is written as `Unknown (retrofitted)`, never invented.
4. Writes each ADR as `Status: accepted (retrofitted <date>)` with an **Evidence** section, and links matching convention axes in `ProjectConfig.yaml`.

`new <title>` records a decision being made now; replacing an old ADR marks it `superseded by NNNN`, never edits it.

## Skills

Claude loads these automatically when the task matches. Every Unity skill first reads `.claude/flow/conventions.md`, which overrides its default examples.

| Skill | Plugin | Use it for |
|---|---|---|
| `tdd` | flow-core | red→green in vertical slices; good vs bad tests; faking boundaries (C# and Go examples) |
| `grilling` | flow-core | the interview method behind `grill` |
| `unity-architecture` | unity-flow | feature modules, ScriptableObject data and event channels, thin MonoBehaviours, state machines |
| `unity-testing` | unity-flow | EditMode/PlayMode NUnit tests, Gherkin mapping, running tests in batch mode |
| `unity-game-feel` | unity-flow | hitstop, camera shake, tweens, squash/stretch, VFX pools, haptics, driven by the spec's feel table |
| `unity-ugui` | unity-flow | screens, HUDs, popups and lists with a presenter, TextMeshPro, safe area, pooled items |
| `unity-debugging` | unity-flow | GameDebug wrapper, Editor/player logs, common Unity failure causes |
| `unity-backend-client` | unity-flow | typed API clients, UnityWebRequest with cancellation, auth, retries, error-code mapping |
| `unity-editor-tools` | unity-flow | custom inspectors, property drawers, editor windows, gizmos, with SerializedProperty and Undo |
| `unity-addressables` | unity-flow | handle ownership (one owner releases each handle), ref-counted loader, `InstantiateAsync`/`ReleaseInstance`, scenes, labels, download size, catalog updates, leak hunting; `references/editor-tools.md` for building Addressables tools (groups, entries, labels, `BuildPlayerContent`) |
| `unity-performance` | unity-flow | mobile profiling: frame budgets, Profiler on device, `ProfilerMarker`, an in-game `ProfilerRecorder` overlay, GC hunting, Memory Profiler diffs, Frame Debugger, fix catalogue; `references/mobile-checklist.md` for release passes |
| `go-server` | go-flow | layout, handlers and middleware, config, slog, graceful shutdown, Postgres, WebSocket, debugging |
| `api-contract` | go-flow | contract ownership, error envelope, versioning, example payloads, golden tests |

## Hooks

| Hook | Plugin | When | Does |
|---|---|---|---|
| Session start | flow-core | session start | Prints project config summary, branch, active specs and the newest handoff note; warns when `ProjectConfig.yaml` changed since conventions were generated |
| Unity guard | unity-flow | before Edit/Write | **Blocks** edits to `.meta` files and to `Library/`, `Temp/`, `Logs/`, `obj/`, `UserSettings/` |
| C# lint | unity-flow | after Edit/Write | Checks only the lines Claude just wrote, only inside code roots, against the lock file's lint rules; reports to Claude, never blocks |
| Go check | go-flow | after Edit/Write on `.go` | `gofmt -w` on the file, `go vet` on its package; silent when Go is missing |

All hooks are Node scripts that exit quietly on internal errors, so they never break a session.

## Conventions

Skills never hard-code one stack. Each choice is an **axis**; each option is a module `plugins/<stack>-flow/conventions/<axis>/<option>.md` with four sections: **Rules** (checklist), **Patterns** (canonical code), **Translate** (how to rewrite the skills' default examples), **Detect** (how adopt mode recognises it). An optional `<option>.lint.json` adds lint rules.

### Unity axes

| Axis | Options (default first) | Lint rules added |
|---|---|---|
| `architecture` | `so-first` — plain C# + thin MonoBehaviours + SO data/events · `dacodelaac` — in-house BaseMono/BaseSO lifecycle, Ticker, SO events/variables, pools, GameData | so-first: `public-field` · dacodelaac: `unity-message-in-basemono`, `instantiate-instead-of-pools`, `playerprefs` (+ `Tick` methods count as hot) |
| `assemblies` | `asmdef-per-feature` · `single-assembly` | — |
| `async` | `awaitable` (Unity 6) · `unitask` (Cysharp) | awaitable: `unitask-in-awaitable-project` · unitask: `awaitable-in-unitask-project`, `async-void`, `task-delay-in-unitask-project` |
| `serialization` | `unity` · `odin` | — |
| `naming` | `underscore-private` (all private fields `_camelCase`) · `serialized-plain` (serialized fields `camelCase`) | `serialized-field-no-underscore` / `serialized-field-underscore` |
| `logging` | `gamedebug` (wrapper compiled out of release) · `unity-debug` | `raw-debug-log` / `debug-log-in-hot-path` |
| `testing` | `asmdef-tests` · `editor-folder-tests` · `none` | — |
| `ui` | `ugui` | — |
| `tweening` | `none` · `dotween` · `primetween` | — |
| `haptics` | `none` · `nice-vibrations` | — |
| `backend` | `none` · `rest` (own server, contract from go-flow) · `ugs` (Unity Gaming Services, Cloud Code) | — |
| `animation` | `animator` · `animancer` (Animancer 8: transitions, state-owned events) | animancer: `animator-parameters-in-animancer-project`, `shared-transition-events` |
| `di` | `none` · `vcontainer` (LifetimeScope, constructor + `Construct` method injection, entry points) | vcontainer: `find-instead-of-inject`, `inject-field`, `resolver-as-locator` (+ `ITickable.Tick` is hot) |
| `ai` | `none` · `behavior-designer` (Opsive 1.x trees, thin Action/Conditional tasks) | behavior-designer: `lookup-in-task-update` (+ `OnUpdate` is hot) |

Base rules for every Unity project: `lookup-in-hot-path` (GetComponent/Find/Camera.main in Update-like methods), `linq-in-hot-path`, `legacy-input`.

Example — the God-Slayer project (in-house framework):

```yaml
conventions:
  architecture: dacodelaac
  assemblies: single-assembly
  async: unitask
  serialization: odin
  naming: serialized-plain
  logging: unity-debug
  testing: editor-folder-tests
  ui: ugui
  tweening: dotween
  haptics: nice-vibrations
  backend: ugs
  animation: animancer
  di: none
  ai: none
```

### Go axes

| Axis | Options (default first) |
|---|---|
| `router` | `stdlib` (Go 1.22+ ServeMux patterns) · `chi` |
| `db` | `postgres-sqlc` · `postgres-pgx` · `none` |
| `realtime` | `none` · `websocket` (one owner goroutine per room/match) |
| `contract` | `openapi` (3.1, JSON) · `protobuf` |

### How it is compiled

`/flow-core:configure` runs `plugins/flow-core/scripts/resolve-conventions.js` and writes:

| Generated file | Used by |
|---|---|
| `.claude/flow/conventions.md` | every skill, before writing or reviewing code |
| `.claude/flow/conventions.lock.json` | lint hook (rules, hot methods, code roots), session-start staleness check (config SHA-1) |
| `.claude/rules/<stack>-conventions.md` and `-tests-conventions.md` | Claude Code path-scoped rules (load when editing files under the code roots) and `/flow-core:review` |

Commit `docs/ProjectConfig.yaml`, `docs/conventions/`, `.claude/flow/` and `.claude/rules/` together.

### Common changes

| You want to… | Do this |
|---|---|
| Switch an option (e.g. Awaitable → UniTask) | Edit one line in `conventions:`, run `/flow-core:configure`, commit. Existing code is not rewritten; configure points out contradictions and suggests a migration spec |
| See every axis and option | `/flow-core:configure --list` |
| Add an option for every project | Copy `conventions/_template.md` to `conventions/<axis>/<option>.md`, fill the four sections, bump the plugin version |
| Add a new axis | Add it to the library's `_library.json` with a default, then add its modules |
| Use a project-only option | Write `docs/conventions/<axis>.md` in the game project and set the axis to `custom` |
| Add project-specific rules | `docs/conventions/project.md` (+ optional `project.lint.json`) |
| Silence a noisy lint rule | `lint.disabled: [rule-id]` in `ProjectConfig.yaml`, then configure |
| Limit lint to your own code | `unity.code_roots` / `go.code_roots`; everything else is treated as third-party |

## What a game project looks like

```
CLAUDE.md                     project rules (new: generated; adopt: your file + flow block)
.claude/settings.json         marketplace + enabled plugins for the team
.claude/flow/                 conventions.md + conventions.lock.json (generated, commit)
.claude/rules/                path-scoped convention checklists (generated, commit)
docs/ProjectConfig.yaml       stack, code roots, editor path, conventions, lint, team settings
docs/conventions/             project-only modules (optional)
docs/standards/               GIT_CONVENTIONS.md (+ CODING/NAMING standards in new projects)
docs/features/                one spec per feature
docs/bugs/                    BUG-NNNN reports
docs/adr/                     NNNN decision records + README index
docs/sessions/                handoff notes
docs/GLOSSARY.md              domain words used in code and tests
docs/GDD.md                   whole-game design (Unity)
TestResults/                  batch runner output (git-ignored)
contracts/                    API contract (owned by the Go server project)
```

**Client ↔ server.** The server project owns `contracts/` (OpenAPI or protobuf, tagged `contract-vX.Y`). A Unity client with `backend: rest` uses a tagged copy through `unity-backend-client`; with `backend: ugs` it talks to Unity Gaming Services and Cloud Code. A feature spanning both is grilled once and built as two specs: the server spec changes the contract first, and the client spec references that version.

## Repo layout

```
.claude-plugin/marketplace.json          marketplace "game-dev-flow" (3 plugins)
plugins/
├── flow-core/
│   ├── skills/      grill, plan, tdd, grilling, review, debug, bug, adr, handoff, configure
│   ├── templates/   feature-spec, adr, bug, session, GLOSSARY, GIT_CONVENTIONS
│   ├── scripts/     resolve-conventions.js (engine), session-start.js
│   └── hooks/hooks.json
├── unity-flow/
│   ├── skills/      setup, feature, polish, check + 9 unity-* knowledge skills
│   ├── conventions/ _library.json, _base.md/.lint.json, _template.md, 14 axes
│   ├── templates/   CLAUDE.md, ProjectConfig.yaml, GDD.md, standards/, gitignore, gitattributes
│   ├── scripts/     unity-guard.js, csharp-lint.js, unity-batch.js
│   └── hooks/hooks.json
└── go-flow/
    ├── skills/      setup, feature, go-server, api-contract
    ├── conventions/ _library.json, _base.md, _base-tests.md, _template.md, 4 axes
    ├── templates/   CLAUDE.md, ProjectConfig.yaml, standards/
    ├── scripts/     go-check.js
    └── hooks/hooks.json
```

A skill with `disable-model-invocation: true` is a command you type; the others load automatically when their description matches. `templates/` holds files setup copies into game projects.

## Changing the workflow

Authoring rules are in [`CLAUDE.md`](CLAUDE.md). The short version:

1. Edit the skill, template or convention module. Keep `SKILL.md` under ~300 lines; move detail to `references/`.
2. Unity code examples must compile: paste them into a scratch Unity project and run
   `node plugins/unity-flow/scripts/unity-batch.js compile --project <scratch>`.
3. After changing conventions, test the engine:
   `node plugins/flow-core/scripts/resolve-conventions.js --project <scratch> --library plugins/unity-flow/conventions`
4. Validate: `claude plugin validate plugins/<plugin>` and `claude plugin validate .`
5. Bump `version` in the plugin's `plugin.json`, commit, push. Teammates run `/plugin marketplace update game-dev-flow`.

## What has been verified

| Item | How |
|---|---|
| Batch runner | Scratch Unity 6000.3.18f1 project: passing + failing test, compile error, tests blocked by a compile error, open-project lock, missing Test Framework |
| Addressables skill examples | Compiled against `com.unity.addressables` 2.9.1 (runtime loader, instantiate, scenes, labels, downloads, editor importer, content build) |
| Performance skill examples | Compiled in Unity 6000.3.18f1 (`ProfilerMarker`, `ProfilerRecorder` overlay) |
| UniTask module | Signatures checked against the UniTask 2.x source in God-Slayer's package cache |
| Animancer module | Checked against Animancer 8.0.2 source and God-Slayer's usage |
| Conventions engine and lint | Scratch configs (God-Slayer stack, all new axes); lint flagged every planted violation and only lines just written |
| Manifests | `claude plugin validate` on all three plugins and the marketplace |

## Known limits

- **Not yet run end to end in a live project.** Scripts and skills are tested on scratch projects only.
- **Batch mode needs the project closed** in the Editor (see above).
- **`[UNVERIFIED]` third-party details:** VContainer, Behavior Designer (1.x; Pro has a different API), UGS SDK method names, WebSocket and migration libraries, haptics. Check against the installed package before relying on an overload.
- **`testing: editor-folder-tests`** assumes NUnit resolves in an `Editor` folder without an asmdef; the module includes a one-time check.
- **Lint is regex-based** and line-by-line: it can miss things (e.g. `[Inject]` on the line above a field) or flag false positives. `/flow-core:review` is the real check.
- **Go path untested** on the authoring machine (Go not installed); the go-check hook stays silent without Go.
- **Team auto-enable** via `.claude/settings.json` should be confirmed on a teammate's machine.

## Credits

Built from ideas and text in these MIT-licensed projects, adapted for this team:

- [mattpocock/skills](https://github.com/mattpocock/skills): grilling, TDD, two-axis code review, bug diagnosis, handoff
- [devdavv/unity-ai-workflow](https://github.com/devdavv/unity-ai-workflow): feature loop with game feel, ProjectConfig, Unity standards, game-feel references
- [IdoCohen560/claude-unity-game-studio](https://github.com/IdoCohen560/claude-unity-game-studio): path-scoped rules, guard hooks, verification tags, the ideas for bug reports and ADR retrofit

## License

MIT. Text adapted from the sources above stays under their licenses.
