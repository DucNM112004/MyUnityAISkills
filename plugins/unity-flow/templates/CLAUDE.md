# {{PROJECT_NAME}} — Unity client

Unity {{UNITY_VERSION}}, {{RENDER_PIPELINE}}. Root namespace `{{ROOT_NAMESPACE}}`. Team code lives in {{CODE_ROOTS}}; everything else under `Assets/` is third-party (don't modify unless asked).

## Workflow

<!-- setup copies from here to the end of "Conventions" into existing CLAUDE.md files, between flow:begin/flow:end markers -->
Plugins: flow-core + unity-flow. Project config: `docs/ProjectConfig.yaml`.

1. `/flow-core:grill <idea>` → spec in `docs/features/<name>.md`
2. `/flow-core:plan <spec>` → vertical-slice tasks in the spec
3. `/unity-flow:feature <spec>` → build task by task (test or play-test check first), game feel included
4. `/flow-core:review` → standards + spec review before the PR
5. `/flow-core:debug <symptom>` when something breaks; `/unity-flow:polish` for feel passes
6. `/flow-core:handoff` at the end of a session

Also: `/unity-flow:check` (compile + tests inside the open Editor through the Unity CLI; falls back to batch mode when no Editor runs), `/flow-core:bug` (report, triage, verify, close bugs in `docs/bugs/`), `/flow-core:adr` (record decisions in `docs/adr/`; `retrofit` for decisions already in the code).

## Conventions

The stack choices (architecture, async, testing, naming, logging, tweening, backend…) are in `docs/ProjectConfig.yaml → conventions`. The compiled rules and code patterns are in **`.claude/flow/conventions.md`**: read it before writing or reviewing code. It overrides the code examples inside the flow skills. To change the stack, edit `conventions:` and run `/flow-core:configure`.

Always:
- Never create, edit or delete `.meta` files (a hook blocks it). Never hand-edit scene/prefab YAML.
- Keep serialized field names stable.
- Mark claims about third-party APIs `[VERIFIED: source]` or `[UNVERIFIED]`.
- Don't claim something works until it compiled in the Editor and its tests or play-test checks passed.
