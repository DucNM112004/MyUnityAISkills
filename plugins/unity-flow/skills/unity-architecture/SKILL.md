---
name: unity-architecture
description: Unity client architecture for this team — feature modules with asmdefs, ScriptableObject data and event channels, runtime sets, thin MonoBehaviours over plain C# logic, and state machines for game flow, characters, AI and UI screens. Use when creating a new feature/system/module, game data (weapons, enemies, items, configs), cross-system events, tracking live objects, or any states-and-transitions logic.
---

# Unity Architecture (SO-first)

Read `docs/ProjectConfig.yaml` (`project_name` → root namespace, `unity.folder_root`, `unity.async_pattern`) and `docs/standards/NAMING_CONVENTIONS.md` before generating code.

## The shape of every feature

```
Plain C# core   ← the rules; constructed with its data; unit-tested in EditMode
      ▲
MonoBehaviour   ← thin: references, Unity messages, forwards input/events to the core
      ▲
ScriptableObjects ← data (configs) and event channels between features
```

- **Logic** in plain C# classes (`Health`, `Inventory`, `JumpController`). No `UnityEngine.Object` dependencies where avoidable, so tests are fast EditMode tests.
- **MonoBehaviours** create the core in `Awake`, subscribe in `OnEnable`, unsubscribe in `OnDisable`.
- **Data** in ScriptableObjects with `[SerializeField] private` fields and read-only properties.
- **Cross-feature communication** through event channels or interfaces in `Core`. Features never reference each other's assemblies directly; if both need a type, move it to `Core`.

## Which reference to read

| Task | Read |
|---|---|
| New feature/module, asmdefs, test assemblies, folder layout | [references/feature-module.md](references/feature-module.md) |
| Configs and game data, event channels, runtime sets | [references/scriptable-objects.md](references/scriptable-objects.md) |
| Game flow, character/AI states, screen flow, boss phases | [references/state-machine.md](references/state-machine.md) |

## Rules

- Every script is inside an `.asmdef` under `Assets/_Project/`.
- Never create, edit or delete `.meta` files. After creating files, tell the user to return to Unity so it imports them.
- No singletons with static mutable state unless an ADR allows it. A single scene-level "composition root" MonoBehaviour that builds services and hands them out is fine.
- Prefer composition (small components and plain classes) over deep MonoBehaviour inheritance.
- Allman braces, `_camelCase` private fields, `[SerializeField] private` (see `docs/standards/`).
