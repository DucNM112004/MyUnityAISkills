---
name: setup
description: Set up a Unity project for the flow workflow. "new" mode scaffolds a fresh project; "adopt" mode fits the workflow to an existing codebase by detecting its conventions without changing any game code. Writes ProjectConfig, docs, CLAUDE.md workflow section and generated conventions. User-invoked once per project; safe to re-run.
argument-hint: "[new|adopt] [project name]"
disable-model-invocation: true
---

# /unity-flow:setup

Arguments: $ARGUMENTS

Run from the Unity project root (the folder containing `Assets/`, `Packages/`, `ProjectSettings/`). Plugin templates: `${CLAUDE_PLUGIN_ROOT}/templates/`; convention modules: `${CLAUDE_PLUGIN_ROOT}/conventions/`; shared templates: the flow-core plugin's `templates/` (`${CLAUDE_PLUGIN_ROOT}/../flow-core/templates/`; if missing, locate the installed flow-core plugin or ask the user to install it).

**Never overwrite an existing file silently.** If a target exists, summarise the difference and ask: keep, replace or merge.

## 0. Pick the mode

- `adopt` if the user said so, or the project already has team code: more than ~50 `.cs` files outside third-party folders, or an existing `CLAUDE.md`.
- `new` otherwise.

State the mode and why, then continue. If `Assets/` or `ProjectSettings/ProjectVersion.txt` is missing, ask the user to create the project in Unity Hub first and stop.

## 1. Detect (both modes; adopt mode relies on it)

Gather evidence instead of asking for facts you can find. Read:

- `ProjectSettings/ProjectVersion.txt`, `Packages/manifest.json`, existing `CLAUDE.md`, `README.md`, `.editorconfig`, `.gitignore`.
- **Code roots:** folders with the team's code vs third-party (Asset Store, SDKs, `Plugins/`). Existing `CLAUDE.md` often says it. Count `.cs` files per top-level `Assets/` folder.
- **Each convention axis:** list the options with `node "${CLAUDE_PLUGIN_ROOT}/../flow-core/scripts/resolve-conventions.js" --library "${CLAUDE_PLUGIN_ROOT}/conventions" --list`, then for every axis read each option module's `## Detect` section and test its signals with Grep/Glob over the code roots (counts, not impressions: e.g. "UniTask in 129 files, Awaitable in 0").
- **Git:** default branch (`git symbolic-ref refs/remotes/origin/HEAD`), integration branch (e.g. `dev`), branch naming (`git branch -a`), commit message style (`git log --format=%s -30`), number of active authors.
- **Risks to mention once:** tracked secrets (`git ls-files` for `*.keystore`, `*.jks`, `.env`, service-account keys), huge binaries, `.claude/settings.local.json` in the wrong folder. Report only; never delete or move them yourself.

When no built-in option fits an axis (e.g. an in-house framework the plugin doesn't know), plan a project module: `docs/conventions/<axis>.md` written from `${CLAUDE_PLUGIN_ROOT}/conventions/_template.md` by reading the framework's base classes. Value `custom`.

## 2. Confirm in one round

Show one table: axis → detected option → evidence → your recommendation. Add code roots, Unity version, main/integration branch, branch pattern, commit style and comment language. Ask the user to confirm or change, in one numbered round, together with:

- Test runner: `cli` (default: compile and test inside the open Editor through the Unity CLI and the Pipeline package) or `batch` (cold batch mode, Editor closed). Report what step 3.7 will need. Editor path is optional and used only by the batch runner; suggest the Hub path for the detected version and check that it exists.
- Dev mode: guided (default) or autonomous.
- `testing`: if detection says there are no tests, recommend `editor-folder-tests` for projects without asmdefs (it includes a one-time verification step) or `none`, and explain the trade-off in one line.

## 3. Write the configuration

1. `docs/ProjectConfig.yaml` from `templates/ProjectConfig.yaml` with the confirmed answers (keep the comments listing options).
2. Project modules, if any: `docs/conventions/<axis>.md` (and `project.md` for project-only rules that don't belong to an axis, e.g. "SO managers must be registered in BaseSOListenerLauncher"). Keep them short; link to existing docs instead of copying them.
3. Docs folders (create only what is missing): `docs/features/`, `docs/adr/`, `docs/bugs/`, `docs/sessions/` (each with `.gitkeep`), `docs/GLOSSARY.md` (flow-core template; in adopt mode pre-fill 5–10 domain terms you saw in the code, e.g. Boon, Chapter, Stage).
4. `docs/standards/GIT_CONVENTIONS.md` from the flow-core template, **edited to match the detected git workflow** (integration branch, branch pattern, commit style). In `new` mode also copy `templates/standards/*.md`. In `adopt` mode skip them; the project's `.editorconfig`/CLAUDE.md and the conventions already define style.
5. Run `/flow-core:configure` steps: `node "${CLAUDE_PLUGIN_ROOT}/../flow-core/scripts/resolve-conventions.js" --project . --library "${CLAUDE_PLUGIN_ROOT}/conventions"`, and fix any error it reports.
6. **Test Framework** (both modes, skip when `testing: none`): look up `com.unity.test-framework` in `Packages/packages-lock.json` (it counts when another package pulls it in, `depth` > 0); if there is no lock file, look in `Packages/manifest.json`.
   - Found: report the version and where it comes from.
   - Missing: tests cannot compile or run. Offer to add `"com.unity.test-framework": "<version>"` to `manifest.json` `dependencies`, using the version bundled with the project's editor (`<Editor>/Data/Resources/PackageManager/BuiltInPackages/com.unity.test-framework/package.json`). Edit `manifest.json` only after the user agrees; Unity resolves the package the next time the project opens. If they decline, suggest `testing: none`.
7. **Unity CLI + Pipeline package** (when `unity.runner: cli`):
   - CLI: `unity --version` must print 1.x. If it is missing, give the install command (Windows `irm https://unity.com/install.ps1 | iex`, macOS/Linux `curl -fsSL https://unity.com/install.sh | bash`) and let the user run it.
   - Package: `com.unity.pipeline` in `Packages/packages-lock.json`, version 1.0.0 or later. If it is missing, offer `unity pipeline install`; if it is 0.x, offer `unity pipeline upgrade`. Both edit `manifest.json`, so run them only after the user agrees, with the project open in the Editor. Then wait with `unity status --until-ready`.
   - The package is a development tool that runs a local server inside the Editor. Mention that once, so the team decides whether to commit the manifest line. Every member then needs the CLI to use `/unity-flow:check`.
   - If the user declines, set `unity.runner: batch`.

## 4. CLAUDE.md

- **No CLAUDE.md** (new mode): create it from `templates/CLAUDE.md`, filling the placeholders.
- **Existing CLAUDE.md** (adopt mode): **never replace or restructure it.** Append (or refresh, if present) one block between markers, taken from the `## Workflow` part of `templates/CLAUDE.md`:

```markdown
<!-- flow:begin -->
## Workflow (flow plugins)
...
<!-- flow:end -->
```

Then point out any line in the existing CLAUDE.md that contradicts the generated conventions, and ask how to resolve it. Don't edit those lines yourself.

## 5. New mode only: scaffold

Skip this whole section in adopt mode: adopt mode creates no folders, assemblies or code under `Assets/`.

- Create the code root (`Assets/_Project/` by default) with `Core/`, `Features/`, `Scenes/`, `Settings/`.
- If `assemblies: asmdef-per-feature`: `Core/Scripts/{Root}.Core.asmdef` and its EditMode test assembly (templates in `unity-architecture` → `references/feature-module.md`).
- If `logging: gamedebug`: `GameDebug.cs` from the `unity-debugging` skill, and tell the user how to add the `ENABLE_LOGS` define for development builds.
- Recommend (don't silently add) missing packages: Input System (Test Framework is handled in step 3). Mark package advice `[VERIFIED: source]` or `[UNVERIFIED]`.

## 6. Git and team settings

- New mode: `git init` if needed; `.gitignore`/`.gitattributes` from `templates/gitignore.txt` / `gitattributes.txt` (merge with existing). Adopt mode: only suggest missing ignore lines (e.g. `.claude/settings.local.json`, `TestResults/`).
- Team plugin settings in the root `.claude/settings.json` (merge if present; ask for `<owner>/<workflow-repo>`, skip if the user installs plugins manually):

```json
{
  "extraKnownMarketplaces": {
    "game-dev-flow": { "source": { "source": "github", "repo": "<owner>/<workflow-repo>" } }
  },
  "enabledPlugins": { "flow-core@game-dev-flow": true, "unity-flow@game-dev-flow": true }
}
```

- Do not commit. Show `git status` and suggest one commit for the workflow files, e.g. `chore: adopt flow workflow` (or the project's own commit style).

## 7. Report

```
Mode: adopt
✅ docs/ProjectConfig.yaml (11 axes: architecture=dacodelaac, async=unitask, …)
✅ .claude/flow/conventions.md + lock, .claude/rules/unity-conventions.md
✅ CLAUDE.md workflow block appended (existing content untouched)
✅ docs/{features,adr,sessions}, GLOSSARY.md, standards/GIT_CONVENTIONS.md
⚠ Risks found: <list, or none>
⬜ Manual: <e.g. verify editor-folder-tests once; add team settings repo name>
Next: /unity-flow:check with the project open in the Editor (runner: cli) to confirm compile + tests work; adopt mode: /flow-core:adr retrofit to record the decisions already in the code; then /flow-core:grill <a small real feature> to try the loop.
```
