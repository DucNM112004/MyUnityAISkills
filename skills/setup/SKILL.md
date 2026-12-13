---
name: setup
description: One-time setup of the feature workflow in a project — writes docs/ProjectConfig.yaml (stack, build command) and the docs/ folders the other commands use. Safe to re-run; never overwrites without asking. User-invoked once per project.
argument-hint: "[project name]"
disable-model-invocation: true
---

# /setup — prepare a project for the workflow

Arguments: $ARGUMENTS

## 1. Detect (read-only)

Look at the project root and infer what you can, so the user only confirms:

- **Stack** from manifests: `Packages/manifest.json` + `ProjectSettings/` (Unity, version in `ProjectSettings/ProjectVersion.txt`), `go.mod`, `package.json`, `*.csproj`/`*.sln`, `Cargo.toml`, `pyproject.toml`.
- **Code roots**: the folders holding the team's own code (not vendored or generated code).
- **Commands**: build (compile check), and optionally lint and test. Take them from existing scripts, Makefiles, CI config or README. Leave a command empty when there is no reliable one (for example, a Unity compile that needs the Editor open); skills then ask the user to run it.
- **Main branch**: `git symbolic-ref refs/remotes/origin/HEAD`, else `main`.
- Existing `docs/ProjectConfig.yaml`: if present, this is a re-run. Show the differences and change only what the user approves.

## 2. Confirm

Ask in one `grilling`-format round, each question with your detected value as the recommended answer: project name, stack, code roots, the commands.

## 3. Write

- `docs/ProjectConfig.yaml` from `.claude/skills/setup/templates/ProjectConfig.yaml`.
- `docs/features/`, `docs/adr/`, `docs/sessions/` (add `.gitkeep` to empty ones).
- `docs/GLOSSARY.md` from `.claude/skills/setup/templates/GLOSSARY.md`, if missing.
- `docs/standards/GIT_CONVENTIONS.md` from `.claude/skills/setup/templates/GIT_CONVENTIONS.md`, if missing. Add the stack's never-commit folders to its last section.
- `CLAUDE.md`: if it exists, propose appending a short **Workflow** section (the command order below and "project config: `docs/ProjectConfig.yaml`"). If it doesn't, suggest running `/init` first. Never overwrite it.

Never overwrite an existing file without showing the diff and asking.

## 4. Verify and finish

Run `commands.build` once if set, and record whether it works. Then tell the user:

- The workflow: `/grill` → `/design` (size M/L) → `/slice` → `/build` → `/review` → `/handoff`. `/design`, `/slice` and `/build` are for Unity client projects; on any other stack (e.g. the game server) it is `/grill` → implement → `/review` → `/handoff`.
- Stack knowledge lives in the project, not in the workflow skills: rules in `CLAUDE.md`, `.claude/rules/` and `docs/standards/`; reusable how-tos as project skills in `.claude/skills/<name>/SKILL.md`. Write them when a real feature needs one, not up front.
- Commit `docs/`, `.claude/skills/`, `.claude/settings.json` (if the session-start hook was installed) and any `CLAUDE.md` change in one commit, so teammates get the same skills.
