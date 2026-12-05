---
name: unity-addressables
description: Load, instantiate and release content with Unity Addressables (2.x) without leaks — handle ownership, AssetReference, scenes, labels, remote content and download size — and build editor tools that edit Addressables groups and entries. Use when code loads assets by key or AssetReference, when memory grows after scene changes, when adding remote/DLC content, or when writing an Addressables editor tool.
---

# Unity Addressables

**Conventions first.** If `.claude/flow/conventions.md` exists, read it; its async, architecture and naming rules override these examples. Examples below use the default `async: awaitable`; under `async: unitask` write `await handle.ToUniTask(cancellationToken: ct)` instead of `await handle.Task`.

API checked against `com.unity.addressables` 2.9.1 source. Editor tooling: `references/editor-tools.md`.

## The one rule: every handle has exactly one owner that releases it

Addressables reference-counts. Each successful `LoadAssetAsync`, `LoadAssetsAsync`, `LoadSceneAsync` and `InstantiateAsync` adds a reference; the asset and its bundle stay in memory until every reference is released. Leaks are silent; double releases log errors and can unload assets still in use.

| You called | Release with | Never |
|---|---|---|
| `Addressables.LoadAssetAsync<T>(key)` | `handle.Release()` (or `Addressables.Release(handle)`) | `Destroy` the asset |
| `Addressables.LoadAssetsAsync<T>(key/label, cb)` | release the **one** returned handle | release per item |
| `Addressables.InstantiateAsync(key)` | `Addressables.ReleaseInstance(go)` | `Destroy(go)` (the bundle ref leaks) |
| `assetRef.LoadAssetAsync<T>()` | `assetRef.ReleaseAsset()` | calling `LoadAssetAsync` twice on the same reference (logs an error; use `assetRef.OperationHandle`) |
| `assetRef.InstantiateAsync()` | `assetRef.ReleaseInstance(go)` or `Addressables.ReleaseInstance(go)` | `assetRef.ReleaseAsset()` (that releases the load handle, not instances) |
| `Addressables.LoadSceneAsync(key, Additive)` | `Addressables.UnloadSceneAsync(handle)` | `SceneManager.UnloadSceneAsync` |
| `DownloadDependenciesAsync(key)` | `handle.Release()` when done (or `autoReleaseHandle: true`) | keeping it alive "for the cache" |

- A **failed** handle still holds a reference: check `handle.Status`, log `handle.OperationException`, then release it.
- Release only a valid handle: `if (handle.IsValid()) handle.Release();` then reset the field to `default`.
- `ReleaseInstance` only works for objects created by `InstantiateAsync` with `trackHandle: true` (the default). Pooled instances: release when the pool is destroyed, not when despawned.
- `WaitForCompletion()` blocks the main thread. Use it only in editor tools or for tiny assets already in a local bundle.

## Pattern: a loader that owns its handles

One owner per screen, level or feature. It loads, caches by key, counts users, and releases everything on `Dispose`. This is what prevents both leaks and early release of a cached asset that another user still holds.

```csharp
using System;
using System.Collections.Generic;
using System.Threading;
using UnityEngine;
using UnityEngine.AddressableAssets;
using UnityEngine.ResourceManagement.AsyncOperations;

namespace MyGame.Content
{
    public sealed class AssetScope : IDisposable
    {
        private sealed class Entry
        {
            public AsyncOperationHandle Handle;
            public int Users;
        }

        private readonly Dictionary<string, Entry> _entries = new Dictionary<string, Entry>();

        public async Awaitable<T> LoadAsync<T>(string key, CancellationToken ct) where T : UnityEngine.Object
        {
            if (!_entries.TryGetValue(key, out Entry entry))
            {
                entry = new Entry { Handle = Addressables.LoadAssetAsync<T>(key) };
                _entries.Add(key, entry);
            }
            entry.Users++;

            await entry.Handle.Task;
            if (ct.IsCancellationRequested)
            {
                Unload(key);
                ct.ThrowIfCancellationRequested();
            }
            if (entry.Handle.Status != AsyncOperationStatus.Succeeded)
            {
                Exception error = entry.Handle.OperationException;
                Unload(key);
                throw new InvalidOperationException($"Addressables load failed: {key}", error);
            }
            return (T)entry.Handle.Result;
        }

        // Call once per successful LoadAsync when that user no longer needs the asset.
        public void Unload(string key)
        {
            if (!_entries.TryGetValue(key, out Entry entry))
            {
                return;
            }
            entry.Users--;
            if (entry.Users > 0)
            {
                return;
            }
            if (entry.Handle.IsValid())
            {
                entry.Handle.Release();
            }
            _entries.Remove(key);
        }

        public void Dispose()
        {
            foreach (Entry entry in _entries.Values)
            {
                if (entry.Handle.IsValid())
                {
                    entry.Handle.Release();
                }
            }
            _entries.Clear();
        }
    }
}
```

- The cache holds **one** Addressables handle per key and its own user count; it releases the handle only when the last user unloads. Never release a cached handle because one caller is done.
- Create the scope where the lifetime is obvious (screen open → `new AssetScope()`, screen close → `Dispose()`). Under `architecture: dacodelaac` that is `Initialize`/`DoDisable` of the owning BaseMono, or a BaseSO cleared on scene change.

## Instantiating

```csharp
[SerializeField] private AssetReferenceGameObject _enemyPrefab;
private readonly List<GameObject> _spawned = new List<GameObject>();

private async Awaitable SpawnAsync(Vector3 position, CancellationToken ct)
{
    AsyncOperationHandle<GameObject> handle = _enemyPrefab.InstantiateAsync(position, Quaternion.identity, transform);
    GameObject go = await handle.Task;
    if (ct.IsCancellationRequested || handle.Status != AsyncOperationStatus.Succeeded)
    {
        if (go != null)
        {
            Addressables.ReleaseInstance(go);
        }
        return;
    }
    _spawned.Add(go);
}

private void OnDestroy()
{
    foreach (GameObject go in _spawned)
    {
        if (go != null)
        {
            Addressables.ReleaseInstance(go);
        }
    }
    _spawned.Clear();
}
```

For many short-lived objects (bullets, VFX), load the prefab **once** with `LoadAssetAsync` and pool plain `Instantiate`d copies (or the project's pool, e.g. `pools.Spawn` under `dacodelaac`). Release the prefab handle when the pool is torn down. `InstantiateAsync` per bullet is slow and leak-prone.

## Scenes

```csharp
AsyncOperationHandle<SceneInstance> handle = Addressables.LoadSceneAsync(key, LoadSceneMode.Additive);
await handle.Task;
// later
await Addressables.UnloadSceneAsync(handle).Task;   // autoReleaseHandle defaults to true
```

- `LoadSceneMode.Single` unloads other scenes and, with the default `SceneReleaseMode.ReleaseSceneWhenSceneUnloaded`, their scene handles. Assets loaded **by code** in those scenes are not released for you: their owners must release them.
- `activateOnLoad: false` + `await handle.Result.ActivateAsync()` lets you show a loading screen until activation.

## Labels and batches

```csharp
AsyncOperationHandle<IList<Sprite>> handle = Addressables.LoadAssetsAsync<Sprite>("hero-icons", null);
IList<Sprite> icons = await handle.Task;
// ... release with handle.Release() when the screen closes, all icons at once
```

Merge several labels with `Addressables.LoadAssetsAsync<T>(new List<string> { "heroes", "rare" }, null, Addressables.MergeMode.Intersection)`.

## Remote content, download size and updates

```csharp
AsyncOperationHandle<long> sizeHandle = Addressables.GetDownloadSizeAsync("level-3");
long bytes = await sizeHandle.Task;
sizeHandle.Release();

if (bytes > 0)
{
    // ask the player (show MB), then:
    AsyncOperationHandle download = Addressables.DownloadDependenciesAsync("level-3");
    while (!download.IsDone)
    {
        DownloadStatus status = download.GetDownloadStatus();
        _progressBar.value = status.Percent;
        await Awaitable.NextFrameAsync(ct);
    }
    bool ok = download.Status == AsyncOperationStatus.Succeeded;
    download.Release();
}
```

- Catalog updates at boot: `Addressables.CheckForCatalogUpdates()` → if the list is non-empty, `Addressables.UpdateCatalogs(list)`; both auto-release by default. Do this before loading any remote content.
- Clearing the download cache: `Addressables.ClearDependencyCacheAsync(key, autoReleaseHandle: true)` takes the **same key or label** you downloaded with, not a bundle file name. Release loaded assets from those bundles first.
- Remote load paths, build/load profiles and content-state files are project configuration: record the choice in an ADR (`/flow-core:adr new`) and keep `addressables_content_state.bin` for every shipped build (content update builds need it).

## Diagnosing leaks

- Unity **Profiler → Addressable Assets** module (2.x, development build): shows loaded bundles, assets and ref counts. It needs the build layout report from the content build; the module tells you when it is missing. A bundle still listed after its screen closed is a leak. Build-time view: **Window → Asset Management → Addressables → Addressables Report**.
- Memory Profiler package: compare snapshots before and after opening/closing a screen twice; growth of Texture2D/Mesh counts points at the owner that did not release.
- Search the diff for `InstantiateAsync` without a matching `ReleaseInstance`, `LoadAssetAsync` results stored without the handle, and `Destroy(` on Addressables-instantiated objects.

## Checklist for review

- [ ] Each load stores its handle with exactly one owner that releases it on all paths (success, failure, cancel, owner destroyed).
- [ ] No `Destroy` on `InstantiateAsync` results; no `Resources.Load` for content that is in an Addressables group.
- [ ] No `WaitForCompletion` in runtime game code.
- [ ] Download size shown and confirmed before large downloads; failures handled with retry.
- [ ] Keys are constants or `AssetReference` fields, not string literals spread across files.
