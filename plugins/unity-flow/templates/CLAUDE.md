# {{PROJECT_NAME}} — Unity client

Unity {{UNITY_VERSION}}, {{RENDER_PIPELINE}}, uGUI. Root namespace `{{ROOT_NAMESPACE}}`. Project config: `docs/ProjectConfig.yaml` (read it first).

## Workflow (plugins: flow-core + unity-flow)

1. `/flow-core:grill <idea>` → spec in `docs/features/<name>.md`
2. `/flow-core:plan <spec>` → vertical-slice tasks in the spec
3. `/unity-flow:feature <spec>` → test-first build with game feel
4. `/flow-core:review` → standards + spec review before PR
5. `/flow-core:debug <symptom>` when something breaks; `/unity-flow:polish` for feel passes
6. `/flow-core:handoff` at the end of a session

## Non-negotiable rules

- `[SerializeField] private` for Inspector fields. Never public fields.
- Cache component references in `Awake`; no `GetComponent`/`Find*` in `Update`/`FixedUpdate`/`LateUpdate`.
- Game rules live in plain C# classes; MonoBehaviours are thin adapters (keeps tests in EditMode).
- Data and tuning in ScriptableObjects; no magic numbers in gameplay code.
- `GameDebug` instead of `Debug.Log*`. New Input System only. Awaitable (or UniTask per config) with `CancellationToken`, linked to `destroyCancellationToken`.
- All code in an `.asmdef` under `Assets/_Project/`. Never create, edit or delete `.meta` files (a hook blocks it).
- Game feel is decided in the spec before gameplay code is written.
- Detailed rules: `.claude/rules/` (load by path) and `docs/standards/`.

## Verification

Mark recommendations about packages, APIs and assets `[VERIFIED: source]` or `[UNVERIFIED]`. Never present unverified API details as fact; check the Unity version in config.

Run tests before claiming done (see the `unity-testing` skill for the batch-mode command). If Claude cannot run them, ask the user to run the Test Runner and paste results.
