---
name: unity-addressables
description: Traps of Unity's Addressables package (com.unity.addressables) — releasing what you load or instantiate, operation handles, AssetReference fields, failures that don't throw, synchronous loads, scenes, bundle memory, Play Mode scripts and builds. Use when writing, changing or reviewing code that calls Addressables.LoadAssetAsync, InstantiateAsync, LoadSceneAsync, Release or ReleaseInstance, uses AssetReference fields or AsyncOperationHandle, or changes Addressables groups, addresses or labels.
---

# Addressables: traps

Checked against Addressables 5.0.0 (manual and changelog, December 2026). Read the project's version in `Packages/manifest.json` (`com.unity.addressables`): behaviour differs by major version, and the items marked with a version below don't apply to older ones. Engine rules (addresses and labels are saved identifiers, main thread, async outliving its object) are in `.claude/skills/unity/SKILL.md` and still apply. The project's own loader or wrapper, if it has one, wins: use it instead of calling Addressables directly.

Each item: the rule, what goes wrong, the safe way.

## Release what you load

- **Every load and instantiate needs a matching release.** Addressables counts references; nothing is unloaded until the count is zero, and Unity's own unloading does not free it. A load without a release leaks the asset and its whole AssetBundle. → keep the `AsyncOperationHandle` for as long as the result is used, and release it in the matching teardown (`OnDestroy`, `OnDisable`, screen close): `Addressables.Release(handle)` or `handle.Release()`.
- **Release the exact thing the load returned.** `Addressables.Release(obj)` finds the handle by the object instance. Releasing a copy (for example a `.ToList()` of the loaded list) does nothing and logs an error. Releasing twice, or using a handle after release, is an "invalid operation handle" error.
- **Release failed operations too.** Assets loaded before the failure are freed, but the handle's data stays until you release it.
- **Instances:** destroy a GameObject from `Addressables.InstantiateAsync` with `Addressables.ReleaseInstance(go)` (or release its handle), not `Destroy`, which leaves the prefab's reference held. Tracked instances (`trackHandle: true`, the default) are released when their scene unloads. Instances made with plain `Instantiate` from a loaded prefab are ordinary objects: destroy them normally and release the prefab's handle once, when none are needed.
- **Scenes:** `LoadSceneMode.Single` unloads the old scene and runs `Resources.UnloadUnusedAssets`; Addressables loaded separately are not released by that. `DontDestroyOnLoad` and `HideFlags.DontUnloadUnusedAsset` do not keep Addressable scene assets alive.

## AssetReference fields

- An `AssetReference` field is serialized by the asset's GUID: renaming or moving the asset keeps it, but the field itself follows the serialized-field hard rules.
- `reference.LoadAssetAsync<T>()` works **once** until `reference.ReleaseAsset()`; a second call returns a default (invalid) handle instead of loading. Several users of one reference → `Addressables.LoadAssetAsync<T>(reference)` per user, each with its own handle, or one owner that loads once and shares.
- A field does not load or release anything by itself. Assigning a non-Addressable asset to it in the Inspector makes that asset Addressable in the default group: tell the user, since it changes the build.

## Waiting for results

- **`await handle.Task` never throws:** on failure the result is `null` (or a partial list). → check `handle.Status == AsyncOperationStatus.Succeeded` before using `Result`, and log `handle.OperationException` otherwise.
- **4.0+:** `await handle` directly throws `AsyncOperationHandleException` on failure, and `await handle.ToAwaitable(token)` releases the handle and cancels the await when the token is cancelled (pass `destroyCancellationToken` or a token cancelled in `OnDisable`). Not available before 4.0. With UniTask, follow how the project awaits handles.
- **`WaitForCompletion()`** blocks the main thread: frame hitches, never on downloads, not supported on WebGL. Loading two scenes in a row with it, or calling it in `Awake` while a scene loads, can deadlock (call it in `Start` instead). Unloading a scene cannot be synchronous.
- **`LoadAssetAsync` with a label** loads only the first match. → `LoadAssetsAsync` for all assets with a label; its `releaseDependenciesOnFailure: true` makes the whole set fail together (use it for a level's assets).
- **Scene loads with `activateOnLoad: false`** block every other Addressables load until `ActivateAsync()` is called on the result.

## Content and builds

- **Play Mode scripts:** with **Use Asset Database (fastest)**, assets load straight from the project, so runtime changes to a loaded asset are saved into the project file, and missing groups, bundle problems and duplication do not show. Edit only an `Instantiate`d copy at runtime, and before calling a change done, test with **Use Existing Build** after an Addressables build (Groups window → Build), or say it was not tested that way.
- **Bundle memory (AssetBundle builds):** a released asset stays in memory until its whole bundle's count reaches zero, and loading one asset loads every bundle its bundle depends on. Releasing the last asset of a bundle and loading another from it right after unloads and reloads the bundle ("asset churn"). Ask the user before changing how groups are packed.
- **Duplicates:** a non-Addressable asset used by both a scene and an Addressable asset, or by several groups, is copied into each bundle. A non-Addressable scene that holds an Addressable asset directly includes its own copy. → `AssetReference` fields in non-Addressable scenes; check with the Build Layout Report or Analyze window.
- **Not alongside `Resources`:** the same asset in a `Resources` folder and in a group ships twice. Move it, don't load it both ways.
- **Remote content:** content built for a shipped player must match its Unity version and serialized classes; a serialized-field change in code can break downloaded content. Content updates need the content state file from the release build. Treat these as release decisions for the user, not code changes.
- **Initialization** happens on the first Addressables call, which may check for a remote catalog. Code that needs Addressables ready early calls `Addressables.InitializeAsync()` the way the project's bootstrap does.
