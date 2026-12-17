# Versions and APIs

APIs from memory are often from an older or newer Unity than the project's. Check the version first; when unsure an API exists in it, say so and check that version's Scripting API docs (`docs.unity3d.com/<version>/Documentation/ScriptReference/`) or the package's changelog. An obsolete warning (`CS0618`) after a compile means a newer API exists: follow the message.

## Where the versions are

- **Editor:** `m_EditorVersion` in `ProjectSettings/ProjectVersion.txt` (`6000.0.23f1` is Unity 6; `2022.3.x` is 2022 LTS).
- **Packages:** `Packages/manifest.json` lists what the project asked for; `Packages/packages-lock.json` the resolved versions, including dependencies.
- **Asset Store plugins:** a folder under `Assets/` (often `Assets/Plugins/`), usually with a version in a readme or changelog.
- **Render pipeline:** the pipeline asset in `ProjectSettings/GraphicsSettings.asset` (URP, HDRP, or none for the Built-in pipeline). Shaders and materials differ per pipeline: `Standard` is Built-in, `Universal Render Pipeline/Lit` is URP.

## APIs that changed

Not a full list; the common ones agents get wrong. Version numbers say when the new API arrived or the old one became obsolete.

| Old | New | When |
|---|---|---|
| `FindObjectOfType<T>()` | `FindFirstObjectByType<T>()`, or `FindAnyObjectByType<T>()` when any one will do (faster) | new API 2021.3.18 / 2022.2; old obsolete in 2023.1 |
| `FindObjectsOfType<T>()` | `FindObjectsByType<T>(FindObjectsSortMode.None)` | same |
| `Rigidbody.velocity`, `.drag`, `.angularDrag` | `linearVelocity`, `linearDamping`, `angularDamping` | Unity 6 |
| `UnityEngine.Input` (Input Manager) | Input System package (`InputAction`, `PlayerInput`); which one works depends on Active Input Handling | newer project templates use the Input System; check the setting |
| coroutines or `Task.Delay` for frame waits | `Awaitable` (`Awaitable.NextFrameAsync`, `WaitForSecondsAsync`, `MainThreadAsync`, `BackgroundThreadAsync`) | 2023.1 |
| own token per MonoBehaviour | `destroyCancellationToken`, `Application.exitCancellationToken` | 2022.2 |
| `WWW` | `UnityWebRequest` | `WWW` removed |
| TextMeshPro as its own package | included in `com.unity.ugui` 2.0 (namespace still `TMPro`) | Unity 6 |

## Packages

- Use the package version the project has; its API can differ a lot between major versions (Addressables, Input System, Netcode, Cinemachine 2 vs 3).
- Never add, remove or upgrade a package, or edit `Packages/manifest.json`, without asking: it re-resolves dependencies for the whole team.
- A `unity-<package>` skill, if installed, has that package's traps. Without one, follow how the project already uses the package.
