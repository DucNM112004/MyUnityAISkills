---
summary: Plain C# logic + thin MonoBehaviours + ScriptableObject data and C#-event channels. The default every flow skill example uses.
---

## Rules

- [ ] Game rules live in plain C# classes; MonoBehaviours only hold references, forward Unity messages and call the core.
- [ ] Inspector fields are `[SerializeField] private` with read-only properties; no public fields.
- [ ] Components cache references in `Awake`; subscribe in `OnEnable`, unsubscribe in `OnDisable`.
- [ ] Tunables live in ScriptableObjects with `[CreateAssetMenu]` (except abstract bases); data assets are read-only at runtime.
- [ ] Cross-feature communication through ScriptableObject event channels (`event Action<T>`) or interfaces in Core; no feature reaches into another's internals.
- [ ] No singletons with static mutable state unless an ADR allows it.

## Patterns

The examples in `unity-architecture` (`references/scriptable-objects.md`, `references/state-machine.md`) are this option's canonical patterns: `EventChannel<T>`, `RuntimeSet<T>`, `StateMachine`/`FlowStateMachine`, thin `PlayerHealth` over plain `Health`.

## Translate

Nothing to translate: flow skill examples are written for this option.

## Detect

- Many `: MonoBehaviour` / `: ScriptableObject` classes directly, no project-wide base class.
- `event Action` fields on ScriptableObjects; `OnEnable`/`OnDisable` subscriptions.
- `void Update()` methods in gameplay components.
