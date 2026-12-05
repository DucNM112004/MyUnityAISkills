---
name: configure
description: Apply the stack choices in docs/ProjectConfig.yaml ("conventions:") — regenerate .claude/flow/conventions.md, the lint lock file and the path-scoped rules from the stack plugin's convention modules. User-invoked after changing the stack, adding a project convention override, or when the session start says conventions are stale. "--list" shows every axis and option.
argument-hint: "[--list]"
disable-model-invocation: true
---

# /flow-core:configure — apply the project's conventions

Arguments: $ARGUMENTS

## How conventions work

- `docs/ProjectConfig.yaml` → `conventions:` picks one **option per axis** (architecture, async, testing…).
- Each option is a module in the stack plugin: `<stack>-flow/conventions/<axis>/<option>.md` (+ optional `.lint.json`).
- A project file `docs/conventions/<axis>.md` **replaces** the plugin module for that axis (use `custom` as the value, or keep the name for documentation). `docs/conventions/project.md` is **added** on top for project-only rules.
- This command compiles them into files every skill and hook reads:
  - `.claude/flow/conventions.md`: the full brief (rules, patterns, translation tables). Skills read it before writing code.
  - `.claude/flow/conventions.lock.json`: resolved choices and lint rules for hooks.
  - `.claude/rules/<stack>-conventions.md` (+ tests file): the checklists, path-scoped, used by `/flow-core:review`.

## Steps

1. Read `docs/ProjectConfig.yaml`; get `stack` (e.g. `unity`, `go`). If missing, stop and suggest the stack's setup command.
2. Locate the stack plugin's library: `${CLAUDE_PLUGIN_ROOT}/../<stack>-flow/conventions`. If it does not exist, find the installed `<stack>-flow` plugin folder; if that plugin is not installed, tell the user to install it and stop.
3. With `--list`: run
   ```
   node "${CLAUDE_PLUGIN_ROOT}/scripts/resolve-conventions.js" --library "<library>" --list
   ```
   show the result as a table with the project's current choice marked, and stop.
4. Preview: run the script with `--project "<project root>" --library "<library>" --check`. If it reports errors (unknown option, missing custom file), show them with the available options and help the user fix `ProjectConfig.yaml` first.
5. Show what will change: compare the current lock's `conventions` with the new choices, and name the switched axes in a short table (axis, old → new).
6. Apply: run the script without `--check`. Show the written files.
7. **Follow-up for switched axes.** A convention change does not rewrite existing code. For each switched axis, check:
   - `CLAUDE.md` text that contradicts the new choice (e.g. still says "use UniTask"): propose the exact edits.
   - Whether existing code must migrate (e.g. `async: awaitable → unitask`): don't migrate silently. Suggest a separate feature spec (`/flow-core:grill migrate async to UniTask`) and an ADR for the decision.
8. Remind the user to commit `docs/ProjectConfig.yaml`, `docs/conventions/`, `.claude/flow/` and `.claude/rules/` together so the whole team gets the same conventions.

## Adding a new option (for the user)

- Shared across projects: copy `<stack>-flow/conventions/_template.md` to `<stack>-flow/conventions/<axis>/<option>.md` in the workflow repo, fill it, bump the plugin version.
- One project only: write `docs/conventions/<axis>.md` in the project (same sections: Rules, Patterns, Translate, Detect), set the axis to `custom`, run `/flow-core:configure`.
