# Unity areas for /map

Trace only the areas the game has; mark the rest Absent after searching. The hints are starting points for Grep, not proof.

| Area | Answer | Grep hints |
|---|---|---|
| Startup and scenes | Which scene loads first, what boots the game, how scenes change, what survives a scene change | `DontDestroyOnLoad`, `SceneManager.LoadScene`, `[RuntimeInitializeOnLoadMethod]`, the scene list in `ProjectSettings/EditorBuildSettings.asset` |
| Getting references | How systems find each other: Inspector references, singletons, a service locator, a DI container | `static .* Instance`, `ServiceLocator`, `Container`, `[Inject]` |
| Events | C# events, UnityEvents, ScriptableObject event channels, a message bus; who raises, who listens | `event Action`, `UnityEvent`, `EventChannel`, `Publish(`, `Subscribe(` |
| State and saving | Where player progress lives, when and how it is saved and loaded, format, keys | `PlayerPrefs`, `JsonUtility`, `File.Write`, `Save(`, `Load(`, `OnApplicationPause` |
| Content loading | Addressables, Resources, direct references, asset bundles; which one new content should use | `Addressables.`, `AssetReference`, `Resources.Load` |
| Config and tunables | ScriptableObject configs and their base classes, remote config; where designers tune values | `CreateAssetMenu`, `: ScriptableObject`, `RemoteConfig` |
| UI | Screen and popup manager (stack, queue), how a screen opens and closes, uGUI or UI Toolkit | `Popup`, `Screen`, `Show(`, `Hide(`, `Canvas`, `UIDocument` |
| Input | Input System or the old Input manager, where input is read and how it is routed | `InputAction`, `PlayerInput`, `Input.Get` |
| Feedback | How gameplay triggers audio, VFX, haptics, camera shake | `AudioSource`, `PlayOneShot`, `ParticleSystem`, `Cinemachine` |
| Server and network | Client API, the contract copy and its version, auth, offline handling | `UnityWebRequest`, `HttpClient`, `Netcode`, `Mirror` |
| Assemblies | The asmdef graph, which assembly owns which folder, Editor-only assemblies | `*.asmdef` files, their `references` and `includePlatforms` |
| Debug and test access | How a tester reaches a state: debug menu, cheats, test scenes, Inspector values in Play mode. `/slice` uses this for every Done when | `Debug`, `Cheat`, `DEVELOPMENT_BUILD`, scenes with `Test` in the name |
| Reusable building blocks | Prefabs and components meant for reuse, grouped by capability (button, reward view, list item, popup base), each with one prefab that uses it. Not a file list | shared or common prefab folders; a prefab whose GUID appears in many other prefabs |

**Trace through assets, not only C#.** Wiring often lives in prefabs and scenes. Find who uses a script, prefab or ScriptableObject as **Tracing usage** in `.claude/skills/unity/SKILL.md` says. If that skill is not installed, Grep the `guid` from the asset's `.meta` in `*.prefab`, `*.unity` and `*.asset`, and Inspector callbacks as `m_MethodName: <Method>`.

Skip `Library/`, `Temp/`, `Logs/`, `UserSettings/`, generated `*.csproj` / `*.sln`, and third-party code (`Assets/Plugins/`, registry packages), except where the game's code connects to them.
