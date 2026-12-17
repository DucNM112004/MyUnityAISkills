---
name: unity-vcontainer
description: Traps of the VContainer dependency injection package (jp.hadashikick.vcontainer) in Unity — LifetimeScope and parent scopes, Singleton/Scoped/Transient lifetimes, injecting MonoBehaviours and prefabs, entry points, async startup, disposal and code stripping. Use when writing, changing or reviewing code with LifetimeScope, IContainerBuilder, Register*, RegisterEntryPoint, [Inject], IObjectResolver or IStartable/ITickable, or when wiring a new class or prefab into a project that uses VContainer.
---

# VContainer: traps

Checked against VContainer 1.20.0 (its docs, December 2026). Read the project's version (`jp.hadashikick.vcontainer` in `Packages/manifest.json`). Engine rules (lifecycle order, async outliving its object, code stripping) are in `.claude/skills/unity/SKILL.md` and still apply. **The project's scope layout wins:** find its `LifetimeScope` subclasses (Grep `: LifetimeScope`) and the `VContainerSettings` asset first, and register new things the way neighbouring features do.

Each item: the rule, what goes wrong, the safe way.

## Where things are registered

- **A class is only injected if some scope registers it.** A missing registration fails at runtime with a `VContainerException` when something resolves it, not at compile time. → register each new type in the scope that owns its lifetime (the scene's or feature's `LifetimeScope.Configure`), next to similar types; say which scope and why.
- **Scopes form a tree.** A child scope resolves what it lacks from its parent. The root is the prefab set as **Root Lifetime Scope** in `VContainerSettings` (which must be in Player Settings → Preloaded Assets). A scene scope gets its parent from the **Parent** type set in its Inspector (an error when the scene loads if that parent is not found), or from `LifetimeScope.EnqueueParent(parent)` around the scene load, or is created in code with `CreateChild` / `CreateChildFromPrefab`.
- **Same type, same container:** registering a type twice as Singleton in one container is an error. Registering it again in a child scope gives the child its own instance; code in the child then talks to a different object than the parent. Do that only on purpose.
- **Changing a `LifetimeScope`'s Inspector fields** (Parent, Auto Inject GameObjects, serialized references it registers) is a scene or prefab change: give the user Editor steps.

## Lifetimes

- **Singleton:** one instance per container that registered it (and its children). **Scoped:** one per `LifetimeScope`; each child gets its own. **Transient:** a new one on every resolve.
- **A long-lived object keeps what it was given.** A Singleton that takes a Scoped or Transient dependency holds the instance it got first, even after that scope is gone. → give long-lived types only long-lived dependencies, or a factory (`Func<T>`) that resolves fresh ones.
- **Disposal:** when a scope is destroyed (its GameObject, or `Dispose()` on a scope made with `CreateChild`), its Singleton and Scoped objects that implement `IDisposable` are disposed. Transient objects are not tracked. A MonoBehaviour registered as Scoped is **not** destroyed with the scope unless it sits under the scope's transform or disposes itself.

## Injecting MonoBehaviours and prefabs

- **`[Inject]` on a MonoBehaviour does nothing by itself.** It is injected only if the scope's **Auto Inject GameObjects** list contains it (or a parent), or it is registered with a `RegisterComponent*` method, or it was created with `IObjectResolver.Instantiate`. Otherwise its fields stay null.
- **Never `Object.Instantiate` a prefab whose components need injection.** → `resolver.Instantiate(prefab, parent)` (inject `IObjectResolver`), or a registered factory. `resolver.InjectGameObject(go)` for objects that already exist.
- **MonoBehaviours have no constructor:** use one `[Inject] public void Construct(...)` method. Injection happens when the scope builds (normally the scope's `Awake`), so another object's `Awake` may run first; use injected references from `Start` on, or from the `Construct` method.
- `RegisterComponentInHierarchy<T>()` finds the component in the scope's scene and is always Scoped. `RegisterComponentInNewPrefab` / `RegisterComponentOnNewGameObject` create it on resolve; `.DontDestroyOnLoad()` and `.UnderTransform(...)` set where it lives.

## Entry points and async

- **Plain C# entry points** (`IStartable`, `ITickable`, `IFixedTickable`, `ILateTickable`, `IInitializable`, their `Post` variants, `IAsyncStartable`) run only when registered with `builder.RegisterEntryPoint<T>()`. Plain `Register<T>()` builds the object but never calls `Start` or `Tick`.
- **Their exceptions** are logged by VContainer, not thrown to your code. `RegisterEntryPointExceptionHandler` replaces that logging for one scope: it must log too.
- **`IAsyncStartable.StartAsync(CancellationToken)`** returns `UniTask` when UniTask is installed (`VCONTAINER_UNITASK_INTEGRATION` turns on by itself), otherwise Unity's `Awaitable` on Unity 2023.1+, or `Task` before that. The token is cancelled when the scope is destroyed: pass it to every await. All `StartAsync` calls start together and nothing waits for them, so another system's `Start` or `Tick` can run before your async setup finished.
- **Building the container on a background thread** (`autoRun = false`, then `Build()` off the main thread) breaks registrations that touch Unity objects, such as `RegisterComponentInHierarchy`. Follow the project's existing setup.

## Build and resolve

- **Code stripping:** VContainer creates objects by reflection, so IL2CPP can strip constructors and inject methods it never sees called. → mark the one injection constructor or method `[Inject]` (it also keeps it from stripping), or list the type in `link.xml`. A class with more than one constructor needs exactly one marked `[Inject]`, or resolving it throws.
- **Prefer constructor injection** with `readonly` fields for plain C# classes. Resolve from `IObjectResolver` directly only in factories or build callbacks: a class that pulls dependencies from the container hides what it needs.
- **Diagnostics:** the VContainer Diagnostics window (enabled in `VContainerSettings`) lists scopes, registrations and resolved instances. Suggest it when a registration seems missing or doubled.
