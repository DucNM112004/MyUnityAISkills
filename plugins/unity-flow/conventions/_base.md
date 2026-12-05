---
summary: Rules for every Unity project, whatever the stack choices.
---

## Rules

- [ ] Never create, edit or delete `.meta` files (a hook blocks it). Never hand-write scene/prefab YAML; tell the user what to wire in the Editor, or write an Undo-safe editor script.
- [ ] Only change code under the project's code roots (`unity.code_roots`). Third-party folders are read-only unless the user asks.
- [ ] Keep serialized field names stable: renaming breaks references in scenes, prefabs and assets (use `[FormerlySerializedAs]` if a rename is unavoidable).
- [ ] No per-frame allocations in hot paths (update/tick methods, per-frame UI, collision callbacks): no LINQ, string building, boxing, closures, `new` of reference types.
- [ ] No `GetComponent`/`Find*`/`Camera.main` lookups in hot paths: cache references.
- [ ] Frequently spawned objects are pooled, not `Instantiate`/`Destroy`d each time.
- [ ] Physics in fixed-step methods; input read in per-frame methods.
- [ ] Every subscribe has a matching unsubscribe in the opposite lifecycle hook.
- [ ] Unity objects are null-checked with `== null` / implicit bool, never `?.` / `??`.
- [ ] No Unity API calls from background threads.
- [ ] New Input System APIs for new code (legacy `Input.*` only where the project already depends on it and a rule says so).
