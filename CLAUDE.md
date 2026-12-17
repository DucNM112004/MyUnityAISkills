# game-dev-flow (skill library)

This repo is a library of Claude Code skills for a small game team. It is **not** a plugin and not a game project. Projects install only the skills they need with `node install.js <project> <skill|preset>...`, which copies them into the project's `.claude/skills/`.

Two kinds of stack knowledge, kept apart:

- **Facts that hold in every project of a stack** live here as knowledge skills: `unity` (the engine, every Unity project) and `unity-<package>` (one package or optional engine module, e.g. `unity-unitask`, `unity-addressables`, `unity-ui-toolkit`). One skill per thing a project can have or not have. Written in our own words from project experience and the official docs, never copied from other repositories, and added when a real project uses the package, not up front.
- **Project conventions** (folder layout, which DI or async library, UI system, naming) stay in each game project: `CLAUDE.md`, `.claude/rules/` (on Unity, `.claude/rules/unity.md` from `/setup`), `docs/standards/`, project skills.

## Layout

- `skills/<name>/SKILL.md` (+ `references/`, `templates/`, `scripts/`): one installable skill. Everything a skill needs lives in its own folder.
- `skills.json`: every skill's type, `group`, one-line summary, `requires` (skills it reads or calls) and optional `detect`, plus presets and the hook.
- `hooks/session-start.js`: optional SessionStart hook, installed with `--hook`.
- `install.js`: the installer (no dependencies, Node 18+).

## When editing this repo

- Command skills (the user types `/name`) have `disable-model-invocation: true`; knowledge skills don't, and their `description` must say when to use them.
- Skill names must not clash with Claude Code built-ins (`plan`, `bug`, `debug`, `review`-like names: check first). That is why the workflow uses `/slice` instead of `/plan`.
- Skills write for Claude, in English, imperative and specific. Keep SKILL.md under ~300 lines; move detail to `references/`.
- A skill refers to its own files and to other skills' files by the installed path, `.claude/skills/<name>/...`. If it reads or calls another skill, add that skill to its `requires` in `skills.json`.
- **No stack dependency** in the workflow skills: never assume an engine or language. Stack facts come from the project: `docs/ProjectConfig.yaml` (`stack`, `commands`), `CLAUDE.md`, `.claude/rules/`, `docs/standards/`, project skills. Code examples may use any language, labelled as examples. **Exception:** `/design`, `/slice` and `/build` are Unity-client only and may name Unity/C# types. On any other project `/design` writes a default Design line, `/slice` and `/build` stop, and the flow is `/grill` → implement → `/review` → `/handoff`. `/review`, `/map` and `/audit` stay stack-agnostic but add their Unity lists (smells, areas) when `stack` names Unity.
- **Token cost matters.** Read targeted files (Grep first), not whole folders. Use sub-agents only for broad sweeps or large diffs. Keep hook output to a few lines.
- Hooks are Node scripts: read JSON on stdin, never crash (exit 0 on internal errors), exit 2 only to block on purpose.
- **Stack skills** (`unity`, `unity-<package>`) are knowledge skills: no `disable-model-invocation`, and a description naming the files and APIs that should trigger them. Each has `"group": "unity"` and a `detect` in `skills.json`: `packages` (names from `Packages/manifest.json`) and/or `paths` (e.g. an Asset Store plugin folder). `detect` only marks the skill as fitting a project (in `install.js --list <project>`, `/unity-skills` and `--update`'s output); the user chooses what to install. A package skill `requires: ["unity"]`. Write it as the traps of that package, not a tutorial: per item, the rule, what goes wrong, the safe way, and the package version it was checked against. Keep the hard rules in `skills/unity/SKILL.md`; other skills point to them instead of copying them.
- A stack-agnostic skill (`/review`, `/map`, `/grill`, `/audit`) may read a stack skill only when `stack` names that stack, does **not** list it in `requires`, and says what to do when it is missing. Unity-only skills (`/design`, `/slice`, `/build`) list `unity` in `requires`.
- After changes: `node install.js --list`, then install into a scratch project (`node install.js <scratch> all --hook`) and check the result. Projects pick up changes with `node install.js <project> --update`.
