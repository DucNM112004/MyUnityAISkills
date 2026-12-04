---
name: setup
description: Set up a Unity client project for the flow workflow — ProjectConfig, CLAUDE.md, rules, standards, docs folders, Unity folder structure, Core assembly, GameDebug and git files. User-invoked once per project (safe to re-run; never overwrites without asking).
argument-hint: "[project name]"
disable-model-invocation: true
---

# /unity-flow:setup

Run from the Unity project root (the folder containing `Assets/`, `Packages/`, `ProjectSettings/`). Templates live in `${CLAUDE_PLUGIN_ROOT}/templates/`; shared ones in the flow-core plugin's `templates/` folder (sibling plugin: `${CLAUDE_PLUGIN_ROOT}/../flow-core/templates/`; if that path does not exist, find the installed flow-core plugin folder, or tell the user to install `flow-core`).

**Never overwrite an existing file silently.** If a target exists, show a short diff summary and ask: keep, replace, or merge.

## 1. Check the folder

- Confirm `Assets/` and `ProjectSettings/ProjectVersion.txt` exist. If not, ask the user to create the project in Unity Hub (Unity 6, URP template recommended) and point you at it, then stop.
- Read the Editor version from `ProjectSettings/ProjectVersion.txt`.

## 2. ProjectConfig (ask once, in one round)

Ask the user in a single numbered round, with your recommended default for each:

1. Project name (default: $ARGUMENTS or the folder name) → root namespace = PascalCase of it.
2. Genre and target platforms.
3. Async pattern: Awaitable (default) or UniTask (only if already installed).
4. Tween library: none (default) / DOTween / PrimeTween. Camera: custom / Cinemachine.
5. Does this client talk to a backend? If yes: transport (http / websocket), contract format (openapi / protobuf), where the server project's contract lives.
6. Full path to the Unity Editor executable (optional; enables batch-mode test runs by Claude). Suggest the Unity Hub default, e.g. `C:\Program Files\Unity\Hub\Editor\<version>\Editor\Unity.exe`, and check it exists.
7. Dev mode: guided (default) or autonomous.

Write `docs/ProjectConfig.yaml` from `templates/ProjectConfig.yaml` with the answers.

## 3. Docs, rules and standards

| Source | Target |
|---|---|
| `templates/CLAUDE.md` (fill `{{...}}` placeholders) | `CLAUDE.md` |
| `templates/rules/*.md` | `.claude/rules/` |
| `templates/standards/*.md` + flow-core `templates/GIT_CONVENTIONS.md` | `docs/standards/` |
| `templates/GDD.md` | `docs/GDD.md` |
| flow-core `templates/GLOSSARY.md` | `docs/GLOSSARY.md` |
| — | empty `docs/features/`, `docs/adr/`, `docs/sessions/` (add a `.gitkeep`) |

## 4. Unity folders and Core assembly

Create (only what is missing):

```
Assets/_Project/
├── Core/Scripts/{Root}.Core.asmdef
├── Core/Scripts/Debug/GameDebug.cs           ← from the unity-debugging skill
├── Core/Scripts/Events/                      ← event channels from unity-architecture
├── Core/Tests/EditMode/{Root}.Core.Tests.EditMode.asmdef
├── Features/
├── Scenes/
└── Settings/
```

Use the asmdef templates in the `unity-architecture` skill's `references/feature-module.md`. Do not create `.meta` files; Unity generates them on refresh.

Add `ENABLE_LOGS` to Scripting Define Symbols for development: tell the user the exact place (Project Settings → Player → Other Settings → Scripting Define Symbols, per platform) or create `Assets/_Project/Core/Editor/DefineSymbols.cs` with a menu item that adds it via `PlayerSettings.SetScriptingDefineSymbols(NamedBuildTarget...)`.

## 5. Packages

Check `Packages/manifest.json`. Recommend (do not silently add) missing essentials: `com.unity.inputsystem`, `com.unity.test-framework`, `com.unity.textmeshpro` (built into uGUI in Unity 6: check before suggesting). Third-party tween libraries come from the Asset Store/OpenUPM: give the user the install step instead of editing the manifest blindly. Mark package advice `[VERIFIED: source]` or `[UNVERIFIED]`.

## 6. Git

- If not a git repo: `git init`, default branch `main`.
- `.gitignore` from `templates/gitignore.txt`, `.gitattributes` from `templates/gitattributes.txt` (merge with existing ones).
- Tell the user to run `git lfs install` once and to configure UnityYAMLMerge (show the two `git config` lines for their Editor path).
- Add team plugin settings to `.claude/settings.json` so teammates get the same plugins (merge if it exists):

```json
{
  "extraKnownMarketplaces": {
    "game-dev-flow": { "source": { "source": "github", "repo": "<owner>/<workflow-repo>" } }
  },
  "enabledPlugins": { "flow-core@game-dev-flow": true, "unity-flow@game-dev-flow": true }
}
```

Ask the user for `<owner>/<workflow-repo>`; skip this block if they install plugins manually.

- Do not commit automatically. Show `git status` and suggest: `chore: set up flow workflow`.

## 7. Report

```
✅ docs/ProjectConfig.yaml   ✅ CLAUDE.md   ✅ .claude/rules (2)
✅ docs/standards (3)        ✅ docs/GDD.md ✅ Assets/_Project + Core asmdef + GameDebug
⬜ ENABLE_LOGS define (manual step)   ⬜ git lfs install
Next: return to Unity so it imports the new files, then /flow-core:grill <first feature>
```
