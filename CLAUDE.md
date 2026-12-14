# game-dev-flow (skill library)

This repo is a library of Claude Code skills for a small game team. It is **not** a plugin and not a game project. Projects install only the skills they need with `node install.js <project> <skill|preset>...`, which copies them into the project's `.claude/skills/`.

Stack knowledge (Unity, Go, …) does **not** live here yet. It is written inside each game project (`CLAUDE.md`, `.claude/rules/`, `docs/standards/`, `.claude/skills/`) when a real feature needs it. Stack skills may be added to this library later, built from that project experience, not copied from other repositories.

## Layout

- `skills/<name>/SKILL.md` (+ `references/`, `templates/`, `scripts/`): one installable skill. Everything a skill needs lives in its own folder.
- `skills.json`: every skill's type, one-line summary and `requires` (skills it reads or calls), plus presets and the hook.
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
- After changes: `node install.js --list`, then install into a scratch project (`node install.js <scratch> all --hook`) and check the result. Projects pick up changes with `node install.js <project> --update`.
