# game-dev-flow (workflow repo)

This repo is a Claude Code plugin marketplace (`.claude-plugin/marketplace.json`) with three plugins in `plugins/`: `flow-core` (stack-agnostic), `unity-flow` (Unity 6 + uGUI client) and `go-flow` (Go server). It is not a game project.

## When editing this repo

- Skills are `plugins/<plugin>/skills/<name>/SKILL.md`. User-typed commands have `disable-model-invocation: true`; knowledge skills don't, and their `description` must say when to use them.
- Skills write for Claude, in English, imperative and specific. Keep SKILL.md under ~300 lines; move detail to `references/`.
- Files that game projects receive live in `plugins/<plugin>/templates/` and are copied by that plugin's `setup` skill. Shared templates live in `plugins/flow-core/templates/`.
- Cross-plugin references use skill names (`unity-testing`) and command names (`/flow-core:review`), never file paths into another plugin, except: stack setup skills reading flow-core `templates/` and `scripts/` via `${CLAUDE_PLUGIN_ROOT}/../flow-core/`, and `/flow-core:configure` reading `${CLAUDE_PLUGIN_ROOT}/../<stack>-flow/conventions`.
- Code examples must compile for the stated versions (Unity 6, Go version in go-flow config). Check Unity examples by compiling them in a scratch project with `node plugins/unity-flow/scripts/unity-cli.js compile --project <scratch>` (scratch project open in an Editor, Pipeline package installed) or `unity-batch.js compile` with it closed. Unity examples: Allman braces, `[SerializeField] private`, `_camelCase` fields. Mark unverified third-party API details `[UNVERIFIED]`.
- Hooks are Node scripts in `plugins/<plugin>/scripts/`: read JSON on stdin, never crash (exit 0 on internal errors), exit 2 only to block on purpose.
- After changes: `claude plugin validate plugins/<plugin>` and `claude plugin validate .`, bump the plugin `version`.
- Stack choices are never hard-coded in skills. Skill examples use the default options; anything stack-specific belongs in a convention module `plugins/<stack>-flow/conventions/<axis>/<option>.md` (sections: Rules, Patterns, Translate, Detect; optional `.lint.json`). Add axes in that library's `_library.json`. The engine is `plugins/flow-core/scripts/resolve-conventions.js`; test it on a scratch project after changing modules.
