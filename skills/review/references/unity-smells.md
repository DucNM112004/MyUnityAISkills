# Unity baseline (Standards axis, Unity projects only)

Read alongside `smells.md`. Two parts: **hard checks** (data safety, player build), which are hard violations, and **smells**, which are judgement calls.

- **The project overrides.** A documented standard always wins; where it endorses something flagged here (for example a migration tool the team uses for field renames), suppress the finding.
- Skip anything tooling or an analyzer already enforces.
- **Used means used in assets too.** A script, prefab, ScriptableObject or method is in use if the `guid` from its `.meta` appears in a `*.prefab`, `*.unity` or `*.asset` file, or its name appears as `m_MethodName: <Method>` (an Inspector callback). Never call something unused, or a change safe, from a C# search alone.

## Hard checks: data safety

These lose saved data or break references with no compile error and often nothing visible in one play session. Report each as a hard violation, quoting the hunk. They apply to every changed line, not only per-frame paths. The hard checks are the one reason to read `.meta` and `.asmdef` files in the diff.

- **Serialized field renamed, retyped or deleted**: a `public` or `[SerializeField]` field (also one declared on a base class, or inside a `[Serializable]` type) changed name or type, or removed. Every value set in the Inspector on prefabs, scenes and ScriptableObject assets is lost. Removing an existing `[FormerlySerializedAs]` counts too. → keep the field, or migrate the values in the Editor; `[FormerlySerializedAs("old")]` only if the user accepted it.
- **Serialized enum reordered**: a value inserted in the middle, removed or moved in an enum that is serialized or saved. Unity and save files store the number, so every later value now means something else. → append new values at the end, or give every value an explicit number.
- **Asset without its `.meta`**: a new or moved file under `Assets/` (or a package the team owns) whose `.meta` is not in the diff or was not moved with it, or an existing `.meta` whose `guid:` line changed. References to the asset break for teammates. → commit the `.meta` Unity generated and move both together; never edit a `guid`.
- **Saved identifier changed**: a save or PlayerPrefs key, Addressables address, localization key, analytics event name or store product ID string changed. Existing saves, content or store setup no longer match. → keep the old identifier, or add a migration the user agreed to.
- **Blocking wait on the main thread**: `.Result`, `.Wait()` or `GetAwaiter().GetResult()` on a task in Unity code. Freezes the game, or deadlocks when the task needs the main thread to finish. → `await` it, using the project's async model.

## Hard checks: player build

The Editor compiles and plays these fine; the player build fails or the component is missing. `/build`'s compile step does not catch them.

- **Editor API in runtime code**: `using UnityEditor` or a `UnityEditor.*` call in a file that is not under an `Editor` folder or an Editor-only assembly, and not inside `#if UNITY_EDITOR`. → move it to Editor code, or wrap it in `#if UNITY_EDITOR`.
- **Runtime assembly references Editor code**: a runtime `.asmdef` whose `references` include an Editor-only assembly, or an Editor assembly that lost `"includePlatforms": ["Editor"]`. → reverse the dependency; the Editor side references the runtime side.
- **Script file name differs from its class**: a MonoBehaviour or ScriptableObject whose file name is not the class name, or two of them in one file. Unity cannot attach it, and existing components turn into "missing script". → one such class per file, named the same.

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
