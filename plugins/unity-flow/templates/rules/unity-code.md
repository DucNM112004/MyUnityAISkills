---
paths:
  - "Assets/**/*.cs"
---

# Unity C# rules

These apply to every C# file under `Assets/`. `/flow-core:review` checks the diff against this list.

## Serialization and references
- [ ] Inspector fields are `[SerializeField] private`; public read access through properties.
- [ ] Component references cached in `Awake` (or injected). No `GetComponent`, `Find`, `FindObjectOfType`/`FindFirstObjectByType`, `Camera.main` lookups inside `Update`/`FixedUpdate`/`LateUpdate`.
- [ ] `TryGetComponent` where the component may be absent.
- [ ] Every `ScriptableObject` has `[CreateAssetMenu]` (except abstract bases).

## Architecture
- [ ] Rules and calculations live in plain C# classes; MonoBehaviours forward Unity events to them.
- [ ] Cross-feature communication through ScriptableObject event channels or interfaces in `Core`; no feature assembly references another feature's internals.
- [ ] No magic numbers: tunables come from ScriptableObjects or `[SerializeField]` fields.
- [ ] No singletons with static mutable state unless an ADR allows it.

## Lifecycle and async
- [ ] Every `Subscribe`/`+=` in `OnEnable` has an `Unsubscribe`/`-=` in `OnDisable`.
- [ ] Async methods take a `CancellationToken`; MonoBehaviour-owned work uses `destroyCancellationToken`.
- [ ] `async void` only for Unity event methods (`Start`), and they catch `OperationCanceledException`.
- [ ] No Unity API calls from background threads.
- [ ] Tweens killed in `OnDisable`/`OnDestroy`; pooled objects reset their state on return.

## Performance (hot paths: Update loops, per-frame UI, collision callbacks)
- [ ] No allocations: no `new` of reference types, LINQ, string concatenation/interpolation, boxing, closures.
- [ ] No `Instantiate`/`Destroy` for frequently spawned objects: use pools.
- [ ] Physics in `FixedUpdate`; input read in `Update`.
- [ ] Use non-alloc physics queries (`Physics.RaycastNonAlloc`, `OverlapSphereNonAlloc`).

## Logging and input
- [ ] `GameDebug.Log*`, never `Debug.Log*` (except inside `GameDebug`).
- [ ] New Input System only; no `Input.GetKey*`/`Input.GetAxis*`/`Input.GetMouseButton*`.

## Naming (see `docs/standards/NAMING_CONVENTIONS.md`)
- [ ] `_camelCase` private fields, `PascalCase` members, `s_camelCase` private statics, `k_PascalCase` or `PascalCase` consts.
- [ ] Booleans start with `is/has/can/should`; events with `On` only for UnityEvent fields, C# events are past-tense (`Died`, `HealthChanged`).
- [ ] File name = class name.
