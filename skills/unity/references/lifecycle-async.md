# Lifecycle, events and async

## Order of the callbacks

- **`Awake`** runs once when the GameObject first becomes active, even if this component is disabled. **`OnEnable`** runs right after `Awake` and again on every enable. **`Start`** runs once, before the first `Update`, only if the component is enabled.
- For objects loaded together (a scene, one `Instantiate`), every `Awake` and `OnEnable` runs before any `Start`. The order **between** objects is not defined, unless script execution order or the project's bootstrap sets it.
- So: set up this object's own state in `Awake`; reach other objects in `Start` or later, or get them passed in. Code in `OnEnable` can run before this object's `Start`, and before other objects' `Awake` on a later load.
- **`OnDisable`** runs on disable and before destroy. **`OnDestroy`** runs only for objects that were active at least once.
- `OnApplicationQuit` and `OnDestroy` are not called when a mobile OS kills a backgrounded app. Save when the change happens, or in `OnApplicationPause(true)`.

## Events and enable/disable

- Subscribe in `OnEnable` and unsubscribe in `OnDisable`, in pairs. A missing `-=` keeps a destroyed object subscribed: the handler runs on it and throws `MissingReferenceException`, or keeps it alive.
- A view that was disabled missed every event in between. Refresh it from the current state in `OnEnable`, not only on the next event.
- A listener added in code to a button the prefab already wires in the Inspector runs twice. Check the prefab's persistent calls (`m_MethodName`) first.

## Destroy and "fake null"

- `Destroy` takes effect at the end of the frame. The object still exists until then; don't rely on it being gone in the same frame, and don't destroy while iterating the list that holds it (collect first).
- A destroyed `UnityEngine.Object` is not C# `null`, but Unity's `==` says it is. `?.`, `??`, `is null` and pattern matching skip that check and act on the destroyed object. → `if (obj)` or `obj == null` / `obj != null`.
- `DestroyImmediate` is for Editor code only.

## Coroutines

- Deactivating the GameObject stops all its coroutines, and they do not resume. Disabling only the component (`enabled = false`) does not stop them.
- An exception inside a coroutine stops it and is logged; code after it never runs.
- `StartCoroutine` again before the last one ends runs both. Keep the returned `Coroutine` and stop it before restarting.
- `WaitForSeconds` uses scaled time, so it stops when `Time.timeScale` is 0. Pause menus and UI during pause need `WaitForSecondsRealtime` or unscaled time.

## Async and threads

- Follow the project's async model (`Task`, `Awaitable`, UniTask, coroutines). Check what the code already uses before writing new async code.
- Unity's synchronization context resumes `await` on the main thread when the method started there. Code inside `Task.Run`, after `ConfigureAwait(false)`, or in callbacks from sockets, threads and many SDKs runs off the main thread: no Unity API there (hard rule).
- **An async method outlives its object.** After an `await`, the object may be destroyed or the screen closed. → pass a cancellation token tied to the object (`destroyCancellationToken` on Unity 2022.2+, or the project's own) and check it, or check `if (this == null) return;` after the await.
- **Late results:** a response that arrives after the player left the screen, or after a newer request, must not overwrite newer state. Check it still applies.
- **Fire and forget:** an `async void` or an un-awaited `Task` loses its exception or logs it with no context. `async void` only for Unity event handlers; otherwise await it or log failures where it starts.
- `Awaitable` (Unity 2023.1+) instances are pooled: never await the same one twice.
- Blocking on a task (`.Result`, `.Wait()`) on the main thread freezes or deadlocks the game (hard rule).

## Statics and Play mode

- With domain reload turned off in Enter Play Mode options, static fields, singletons and static event subscribers keep their values from the last Play session. → reset them in a `[RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.SubsystemRegistration)]` method.
- `DontDestroyOnLoad` objects survive scene changes; loading the scene that creates them again creates a second copy unless the code guards against it.

## Time

- `Update` runs once per rendered frame at a varying rate: scale movement and timers by `Time.deltaTime`. Physics (`Rigidbody` forces, `MovePosition`) belongs in `FixedUpdate`.
- `Time.timeScale = 0` stops scaled time, `FixedUpdate`, physics and Animators on scaled time; `Update` still runs. Use unscaled time for anything that must keep moving while paused.
- `Time.time` is per Play session. Wall-clock times (daily rewards, timers that run while the app is closed) need a saved timestamp, and, when cheating matters, the server's time.
