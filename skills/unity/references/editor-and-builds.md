# Working without the Editor, and player builds

## Editor steps for the user

Work only the Editor can do: assigning Inspector references, creating or changing prefabs and scenes, adding components, creating ScriptableObject assets, import settings, Project Settings, Addressables groups, Play mode. Write each as one concrete step the user can follow without guessing:

- where: the scene or prefab, then the object's path in the Hierarchy (`HUD > ShopPanel > BuyButton`) or the asset path in the Project window;
- what: component → field → value (`Button → On Click → + → ShopPanel.OnBuy`), or the menu path (`Assets > Create > Game > Item Config`);
- what the user should see when it worked.

Then wait for the user to confirm. A step the user skipped shows up later as a null reference, not as a compile error.

## Compile checks

Unity compiles C# itself; a compile only counts when one really ran after the last edit.

- **`commands.build`** in `docs/ProjectConfig.yaml` is the project's compile check. Use it when set, and show its real output.
- **Batchmode** (`Unity -batchmode -quit -projectPath <path> -logFile <file>`) compiles and imports. It fails while the Editor has the same project open (one Unity instance per project). It can re-import and rewrite assets (scenes, settings, font atlases): compare `git status` before and after, and show the user any file it changed that the task did not.
- **The open Editor's log** (`Editor.log`: Windows `%LOCALAPPDATA%\Unity\Editor\Editor.log`, macOS `~/Library/Logs/Unity/Editor.log`) shows compile errors as `error CS<number>`. It only reflects the last compile: check that the Editor recompiled after your edit (it does on focus, unless auto refresh is off).
- **`dotnet build` on the generated `.sln`** is a rough check only: the project files may be stale and miss the Editor's defines. Say that it was this check.
- **No check possible:** say so ("not compiled"), and give the user the steps to check in the Editor. Never claim it compiles without output.

## Tests

The Unity Test Framework runs Edit Mode and Play Mode tests from the Test Runner window, or in batchmode with `-runTests -testPlatform EditMode` (or `PlayMode`) `-testResults <file>`, without `-quit`. A run that found zero tests is not a pass: report it as not run. Test code needs its own assembly referencing the code under test.

## What breaks only in the player build

The Editor compiles and plays these fine:

- **Editor code in runtime code**: `UnityEditor` types or calls outside an `Editor` folder or Editor-only assembly, unless inside `#if UNITY_EDITOR`. The build fails to compile.
- **Assembly direction**: a runtime `.asmdef` that references an Editor-only assembly, or an Editor assembly that lost `"includePlatforms": ["Editor"]`. The Editor side references the runtime side, never the reverse.
- **Platform code**: code under `#if UNITY_ANDROID`, `#if UNITY_IOS` and so on only compiles when that platform is the build target, so its errors appear only in that build. Say when a change touches such a block and was not compiled for that target.
- **Code stripping** (IL2CPP, managed stripping level above Minimal): types and members used only through reflection, string lookups or a serializer can be removed. → `[Preserve]` or a `link.xml` entry, as the project does.
- **Editor-only behaviour**: `Application.isEditor` branches, `DestroyImmediate` in game code, `AssetDatabase` loads, and `Debug` code that ships. Check what runs in the build instead.
- **Scenes not in the build**: a scene loaded by name or index must be in the build's scene list (`ProjectSettings/EditorBuildSettings.asset`, or the project's build profile).

## Settings that change behaviour

- **Enter Play Mode options** with domain reload off: statics keep their values between Play sessions (see `lifecycle-async.md`).
- **Active Input Handling** (Player settings, `activeInputHandler` in `ProjectSettings/ProjectSettings.asset`: 0 old Input Manager, 1 Input System, 2 both): `UnityEngine.Input` calls throw when only the Input System is active.
- **Script execution order** (`ProjectSettings` or `[DefaultExecutionOrder]`) changes which `Awake` runs first. Prefer the project's explicit initialization to relying on it.
