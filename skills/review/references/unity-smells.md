# Unity baseline (Standards axis, Unity projects only)

Read alongside `smells.md`. Two parts: **hard checks**, which are hard violations, and **smells**, which are judgement calls.

- **The project overrides.** A documented standard always wins; where it endorses something flagged here (for example a migration tool the team uses for field renames), suppress the finding.
- Skip anything tooling or an analyzer already enforces.
- **Used means used in assets too.** Before calling something unused or a change safe, trace it as **Tracing usage** in `.claude/skills/unity/SKILL.md` says (GUIDs in prefabs, scenes and assets; `m_MethodName`). Never from a C# search alone.

## Hard checks

Every **Hard rule** in `.claude/skills/unity/SKILL.md` (data and references, player build, main thread) is a hard check. Report each broken one as a hard violation, quoting the hunk and naming the safe way the rule gives. They apply to every changed line, not only per-frame paths, and they are the one reason to read `.meta` and `.asmdef` files in the diff. A renamed serialized field with `[FormerlySerializedAs]` the user accepted is not a violation.

If `.claude/skills/unity/` is not installed, say so at the top of the report (install it with the library's `node install.js <project> unity`), and still check the ones you know: serialized fields renamed or removed, serialized enums reordered, assets without their `.meta`, changed saved identifiers, Editor API in runtime code, blocking waits.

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
- **Wired twice**: a listener added in code (`onClick.AddListener`, `+=`) for a button or event the prefab already wires in the Inspector (`m_MethodName` in its `m_OnClick` / persistent calls). The action runs twice. → wire it in one place.
- **Duplicate control**: a new Button, Text or view added beside an existing one that only lacked a listener or a reference. → wire the existing one.
- **UI built in code**: `new GameObject` plus `AddComponent` building UI or a prefab's hierarchy, at runtime or in an Editor script. → author a prefab; code instantiates it and binds data.
- **Bypassing the owner**: `SetActive(false)` or `Destroy` on a popup or screen that a manager owns (queue, stack, navigation), so the manager's state goes stale. → close it through the manager.
- **Resources folder**: `Resources.Load`, or new content under a `Resources/` folder (all of it ships in every build and is indexed at startup). → the project's own loader (Addressables, a direct reference). Fine for folders an SDK requires.
- **Game data parsed from text**: balance, levels or config kept as JSON or CSV in a `TextAsset` and parsed at runtime, or hard-coded in C# tables. → ScriptableObject assets; data that really comes from outside (server, saves, an external tool) is imported once by an Editor importer.
- **Saved only on quit**: progress written only in `OnApplicationQuit` or `OnDestroy`; a mobile OS kills the app without calling them. → save when the change happens, or in `OnApplicationPause(true)`.
