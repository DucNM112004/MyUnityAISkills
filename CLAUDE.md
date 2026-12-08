# game-dev-flow (workflow repo)

This repo is a Claude Code plugin marketplace (`.claude-plugin/marketplace.json`) with one plugin: `plugins/flow-core`, a stack-agnostic workflow. It is not a game project.

Stack knowledge (Unity, Go, …) does **not** live here. It is written inside each game project (`CLAUDE.md`, `.claude/rules/`, `docs/standards/`, `.claude/skills/`) when a real feature needs it. A stack plugin may be added later, built from that project experience, not copied from other repositories.

## When editing this repo

- Skills are `plugins/flow-core/skills/<name>/SKILL.md`. User-typed commands have `disable-model-invocation: true`; knowledge skills don't, and their `description` must say when to use them.
- Skills write for Claude, in English, imperative and specific. Keep SKILL.md under ~300 lines; move detail to `references/`.
- **No stack dependency.** A flow-core skill never names another plugin's skills, commands or files, and never assumes an engine or language. Stack facts come from the project: `docs/ProjectConfig.yaml` (`stack`, `kind`, `commands`), `CLAUDE.md`, `.claude/rules/`, `docs/standards/`, project skills in `.claude/skills/`. Code examples may use any language, labelled as examples.
- **Token cost matters.** Read targeted files (Grep first), not whole folders. Use sub-agents only for broad sweeps or large diffs. Keep hook output to a few lines.
- Files that game projects receive live in `plugins/flow-core/templates/` and are copied by `/flow-core:setup` or the skill that uses them.
- Hooks are Node scripts in `plugins/flow-core/scripts/`: read JSON on stdin, never crash (exit 0 on internal errors), exit 2 only to block on purpose.
- After changes: `claude plugin validate plugins/flow-core` and `claude plugin validate .`, bump the plugin `version`.
