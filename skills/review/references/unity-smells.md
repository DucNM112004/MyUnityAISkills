# Unity smell baseline (Standards axis, Unity projects only)

Read alongside `smells.md`. The same rules bind it:

- **The project overrides.** A documented standard always wins; where it endorses something flagged here, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible per-frame allocation"), never a hard violation. Skip anything tooling or an analyzer already enforces.
- **Per-frame smells count only on per-frame paths:** `Update`, `FixedUpdate`, `LateUpdate`, `OnGUI`, and anything they call each frame. The same code in `Awake`, `Start` or an event handler is fine.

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
