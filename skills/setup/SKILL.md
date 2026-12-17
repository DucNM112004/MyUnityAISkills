---
name: setup
description: One-time setup of the feature workflow in a project — writes docs/ProjectConfig.yaml (stack, build command) and the docs/ folders the other commands use, and checks a Unity repo's git settings. Safe to re-run; never overwrites without asking. User-invoked once per project.
argument-hint: "[project name]"
disable-model-invocation: true
---

# /setup — prepare a project for the workflow

Arguments: $ARGUMENTS

## 1. Detect (read-only)

Look at the project root and infer what you can, so the user only confirms:

- **Stack** from manifests: `Packages/manifest.json` + `ProjectSettings/` (Unity), `go.mod`, `package.json`, `*.csproj`/`*.sln`, `Cargo.toml`, `pyproject.toml`.
  - **Unity:** start the stack text with `Unity <version>` (from `ProjectSettings/ProjectVersion.txt`): `/design`, `/slice`, `/build` and `/review` check `stack` for the word "Unity". Add the key packages from `Packages/manifest.json`: render pipeline (URP, HDRP), UI (uGUI, UI Toolkit), Input System, Addressables, networking (Netcode, Mirror, …). Example: `Unity 6000.0.23f1 + URP + uGUI + Input System + Addressables`.
  - **Other stacks:** language or engine with version, plus the main framework (`Go 1.23 + Postgres`). Never put the word "Unity" in a non-Unity stack, e.g. the game server.
- **Code roots**: the folders holding the team's own code, not vendored or generated code. Unity: the folders under `Assets/` that hold the team's `.asmdef` files or scripts, plus embedded packages in `Packages/` the team owns. Leave out `Assets/Plugins/` and third-party folders.
- **Commands**: build (compile check), and optionally lint and test. Take them from existing scripts, Makefiles, CI config or README. Unity: look for the team's command-line compile (a CLI or pipeline package in `Packages/manifest.json`, scripts in the repo, CI config) and propose it. A Unity batchmode command fails while the Editor has the project open (Unity allows one instance per project); if the team keeps the Editor open, prefer a compile that works alongside it, and say which in the config comment. Leave a command empty only when there is no reliable one; skills then ask the user to run it.
- **Main branch**: `git symbolic-ref refs/remotes/origin/HEAD`, else `main`.
- **Branch policy**: remote `feature/*` branches or PR templates (`.github/pull_request_template.md`) suggest feature branches with PRs; otherwise the team works on one branch.
- **Unity repo check** (Unity only). Note what is missing, for steps 3 and 4:
  - `.gitignore` covers `Library/`, `Temp/`, `Obj/`, `Logs/`, `UserSettings/`, `Build/`, `Builds/` and the generated `*.csproj` / `*.sln`;
  - Asset Serialization is Force Text (`m_SerializationMode: 2` in `ProjectSettings/EditorSettings.asset`), so scenes and prefabs can be diffed and merged;
  - version control mode is Visible Meta Files (`ProjectSettings/VersionControlSettings.asset`, or `EditorSettings.asset` in older versions);
  - `.gitattributes` tracks large binaries (textures, audio, models) with Git LFS, or the team has another plan for them.
- Existing `docs/ProjectConfig.yaml`: if present, this is a re-run. Show the differences and change only what the user approves.

## 2. Confirm

Ask all of these in one `grilling`-format round, each question with your detected value as the recommended answer: project name, stack, code roots, the commands, and the branch policy: **feature branches** (one branch per spec, merged by PR) or **one branch** (everyone works on the branch the team sets). The workflow never creates or switches branches either way; the policy is for the team.

## 3. Write

- `docs/ProjectConfig.yaml` from `.claude/skills/setup/templates/ProjectConfig.yaml`.
- `docs/features/`, `docs/adr/`, `docs/sessions/` (add `.gitkeep` to empty ones).
- `docs/GLOSSARY.md` from `.claude/skills/setup/templates/GLOSSARY.md`, if missing.
- `docs/standards/GIT_CONVENTIONS.md` from `.claude/skills/setup/templates/GIT_CONVENTIONS.md`, if missing. Keep the chosen branch policy and delete the other (with the Pull requests section, for one branch). Add the stack's never-commit folders to its last section.
- `.gitignore` (Unity): if entries from step 1 are missing, show the lines to add and add them only on the user's yes.
- `.claude/rules/unity.md` (Unity), if missing: offer it from `.claude/skills/setup/templates/unity-rule.md` and write it on the user's yes. It makes every session that touches `Assets/`, `Packages/` or `ProjectSettings/` read the `unity` skill's hard rules, and holds the project's own Unity conventions (async library, DI, UI system), which the team adds as features settle them. It needs the `unity` skill installed (step 4).
- `CLAUDE.md`: if it exists, propose appending a short **Workflow** section: the workflow for this stack (step 4), the branch policy, and "project config: `docs/ProjectConfig.yaml`". If it doesn't, suggest running `/init` first. Never overwrite it.

Never overwrite an existing file without showing the diff and asking.

## 4. Verify and finish

Run `commands.build` once if set. If it fails or cannot run, show the output and ask: fix the command now, or leave it empty. Never keep a command that failed unless the user says so.

Then tell the user:

- The workflow for this stack. Unity client: `/grill` → `/design` (size M/L) → `/slice` → `/build` → `/review` → `/handoff`. Any other stack (e.g. the game server): `/grill` → implement → `/review` → `/handoff`; `/design`, `/slice` and `/build` are Unity-client only.
- A project with much existing code: run `/map` once before the first `/grill`. It writes `docs/ARCHITECTURE.md`, which `/grill`, `/design` and `/slice` read first.
- Unity repo check items still missing (Force Text, Visible Meta Files, large-binary plan). These are Editor and team settings: say where to change them (Project Settings → Editor → Asset Serialization; Project Settings → Version Control) and don't change them yourself.
- Unity skills (Unity only): the library's `unity` skill holds engine facts for every Unity project, and `unity-<package>` skills hold one package's traps; the user picks which to add. If `.claude/skills/unity-skills/` is installed, `/unity-skills` shows the ones that fit this project's packages and installs the chosen ones; run it whenever packages change. Otherwise, if `.claude/workflow-skills.json` exists, take the library path from its `source` and suggest installing it: `node "<source>/install.js" . unity unity-skills`.
- Project knowledge lives in the project, not in the library: conventions in `CLAUDE.md`, `.claude/rules/` (on Unity, `.claude/rules/unity.md`) and `docs/standards/`; reusable how-tos as project skills in `.claude/skills/<name>/SKILL.md`. Write them when a real feature needs one, not up front.
- Commit `docs/`, `.claude/skills/`, `.claude/rules/`, `.claude/settings.json` (if the session-start hook was installed), `.gitignore` and any `CLAUDE.md` change in one commit, so teammates get the same skills.
