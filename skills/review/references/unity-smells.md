# Unity baseline (Standards axis, Unity projects only)

Read alongside `smells.md`. Two parts: **data-safety checks**, which are hard violations, and **smells**, which are judgement calls.

- **The project overrides.** A documented standard always wins; where it endorses something flagged here (for example a migration tool the team uses for field renames), suppress the finding.
- Skip anything tooling or an analyzer already enforces.

## Data-safety checks (hard violations)

These lose saved data or break references with no compile error and often nothing visible in one play session. Report each as a hard violation, quoting the hunk. They apply to every changed line, not only per-frame paths, and they are the one reason to read `.meta` files in the diff.

- **Serialized field renamed, retyped or deleted**: a `public` or `[SerializeField]` field (also one declared on a base class, or inside a `[Serializable]` type) changed name or type, or removed. Every value set in the Inspector on prefabs, scenes and ScriptableObject assets is lost. Removing an existing `[FormerlySerializedAs]` counts too. → keep the field, or migrate the values in the Editor; `[FormerlySerializedAs("old")]` only if the user accepted it.
- **Serialized enum reordered**: a value inserted in the middle, removed or moved in an enum that is serialized or saved. Unity and save files store the number, so every later value now means something else. → append new values at the end, or give every value an explicit number.
- **Asset without its `.meta`**: a new or moved file under `Assets/` (or a package the team owns) whose `.meta` is not in the diff or was not moved with it, or an existing `.meta` whose `guid:` line changed. References to the asset break for teammates. → commit the `.meta` Unity generated and move both together; never edit a `guid`.
- **Saved identifier changed**: a save or PlayerPrefs key, Addressables address, localization key, analytics event name or store product ID string changed. Existing saves, content or store setup no longer match. → keep the old identifier, or add a migration the user agreed to.
- **Blocking wait on the main thread**: `.Result`, `.Wait()` or `GetAwaiter().GetResult()` on a task in Unity code. Freezes the game, or deadlocks when the task needs the main thread to finish. → `await` it, using the project's async model.

## Smells (judgement calls)

Each smell is a labelled heuristic ("possible per-frame allocation"), never a hard violation. **Per-frame smells count only on per-frame paths:** `Update`, `FixedUpdate`, `LateUpdate`, `OnGUI`, and anything they call each frame. The same code in `Awake`, `Start` or an event handler is fine.

- **Per-frame lookup**: `GetComponent`, `GameObject.Find*`, `FindObjectOfType` / `FindObjectsByType`, `FindWithTag` called every frame. → cache the reference in `Awake` / `Start`.
- **Per-frame allocation**: LINQ, `new List` / arrays, string concatenation or formatting, lambdas that capture, `foreach` over interfaces, every frame. → reuse buffers, `NonAlloc` physics queries, build strings only on change.
- **Runtime find by name**: `GameObject.Find("...")` or `FindWithTag` outside editor tools, even once. → an Inspector reference or a reference passed in.
- **String-based calls**: `SendMessage`, `Invoke("Name")`, `StartCoroutine("Name")`, `Animator.SetTrigger("name")` with a literal. → call directly or use `nameof`; cache `Animator.StringToHash`.
- **Public field for the Inspector**: a `public` field only so the Inspector shows it. → `[SerializeField] private`.
- **Event leak**: `+=` on an event (C# event, `UnityEvent`, event channel) with no matching `-=` in `OnDisable` / `OnDestroy`. → pair them; subscribe in `OnEnable`, unsubscribe in `OnDisable`.
- **Fake null check**: `?.` or `??` on a `UnityEngine.Object` (they skip Unity's destroyed-object check). → `if (obj)` or `obj == null`.
- **Stacked coroutines**: `StartCoroutine` that can run again before the previous one ends, with no handle kept. → keep the `Coroutine` handle and stop it before restarting.
- **Physics outside FixedUpdate**: moving a `Rigidbody` through `transform`, or applying forces in `Update`. → `FixedUpdate`, `Rigidbody.MovePosition` / `AddForce`.
- **Frame-rate dependent motion**: movement or timers in `Update` without `Time.deltaTime`. → scale by `Time.deltaTime` (or `Time.fixedDeltaTime` in `FixedUpdate`).
- **Runtime state in a ScriptableObject**: writing to a ScriptableObject's fields during play (it is shared, and in the editor the change persists). → keep runtime state on the instance; the asset holds only data.
- **Empty Unity callbacks**: empty `Update`, `Start`, `OnGUI` left in the file (Unity still calls them). → delete them.
