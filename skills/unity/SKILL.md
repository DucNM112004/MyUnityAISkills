---
name: unity
description: Unity engine facts that hold in every Unity project — what loses saved data or breaks references with no compile error (serialized fields, enums, .meta GUIDs, prefab and scene YAML), what the agent cannot do without the Editor, what breaks only in a player build, lifecycle and async traps, and APIs that changed between Unity versions. Use when writing, changing or reviewing C# in a Unity project, or touching its prefabs, scenes, assets, .meta or .asmdef files.
---

# Unity: engine facts for every project

These are facts about Unity itself. **The project wins:** its `CLAUDE.md`, `.claude/rules/` and `docs/standards/` set conventions (async library, DI, UI system, folders, naming) and override anything here. A package skill (`.claude/skills/unity-<package>/`) covers one package the project has installed.

## First: which Unity

Before writing an engine or package API call from memory, read the version: `m_EditorVersion` in `ProjectSettings/ProjectVersion.txt`, and the package versions in `Packages/manifest.json` (resolved ones in `Packages/packages-lock.json`). APIs were renamed and deprecated across versions; see `references/versions.md`. When unsure that an API exists in this version, say so and check the Scripting API docs for that version instead of guessing.

## Hard rules

Breaking one of these loses data or breaks the game with no compile error, often with nothing visible in one play session. Never break one silently: stop, name what is at risk (which prefabs, scenes, assets or saves), and offer the safe way. Details and the reasons: `references/data-safety.md` and `references/editor-and-builds.md`.

**Data and references**
- **Serialized field**: never rename, retype, delete, or move into another `[Serializable]` type a `public` or `[SerializeField]` field (also on a base class, inside a `[Serializable]` type, or a `[field: SerializeField]` property). Never remove a `[FormerlySerializedAs]`. → keep it; `[FormerlySerializedAs("old")]` on a rename; or a migration in the Editor.
- **Serialized or saved enum**: never insert, remove or reorder values (the number is stored). → append at the end, or give every value an explicit number.
- **Saved identifier**: never change a save or PlayerPrefs key, a saved JSON field name, an Addressables address or label, a localization key, an analytics event name, a store product ID, or a scene name loaded by string. → keep it, or a migration the user agreed to.
- **`.meta` files**: never create or edit one, and never change a `guid:`. Move, rename or delete an asset only together with its `.meta`, and commit both.
- **Prefab and scene YAML**: never write a new prefab, scene or asset file by hand, and never add or remove objects or components in their YAML. Change only an existing value, and only where the project allows the agent to edit them; keep every `fileID` and `guid`.
- **`[SerializeReference]` types**: never rename the class, namespace or assembly of a type stored by `[SerializeReference]` (its name is stored). → `[MovedFrom]` on the type.

**Player build** (the Editor compiles and plays these fine)
- **Editor code in runtime**: no `using UnityEditor` or `UnityEditor.*` call outside an `Editor` folder or Editor-only assembly, unless inside `#if UNITY_EDITOR`.
- **Assembly direction**: a runtime `.asmdef` never references an Editor-only assembly.
- **Script file name**: a MonoBehaviour or ScriptableObject lives in a file named exactly like the class, one per file; otherwise it becomes a "missing script".

**Main thread**
- **Blocking wait**: never `.Result`, `.Wait()` or `GetAwaiter().GetResult()` on a task in game code: it freezes the game or deadlocks. → `await`, in the project's async model.
- **Unity API off the main thread**: never touch a `UnityEngine.Object` from a thread-pool or SDK callback thread. → hop back to the main thread the way the project does.

## Tracing usage through assets

A C# search misses most wiring. A script, prefab, ScriptableObject or other asset is used wherever the `guid` from its `.meta` appears in `*.prefab`, `*.unity`, `*.asset` (and `*.controller`, `*.anim`, `*.mat`, `*.overrideController` for those types). A method is used if its name appears as `m_MethodName: <Method>` (Inspector callbacks: buttons, UnityEvents) or `functionName: <Method>` in `*.anim` (animation events), or in a string (`SendMessage`, `Invoke`, `StartCoroutine`). Never call something unused, or a change safe, from a C# search alone. Grep inside `Assets/` (and packages the team owns), never `Library/`.

## What you cannot do without the Editor

You cannot see the Inspector, assign references, author prefabs or scenes, change import or project settings, or enter Play mode. Give the user exact Editor steps instead (object path in the Hierarchy or Project window → component → field → value) and wait for them. You cannot know the code compiles until a real compile ran: say which check ran, or that none did. How to check, and what a batchmode run does: `references/editor-and-builds.md`.

## Topics

Read only the file the work needs.

| File | Read when |
|---|---|
| `references/data-safety.md` | changing serialized types, enums, saved data, assets, `.meta`, prefab or scene YAML; finding where something is used |
| `references/editor-and-builds.md` | compiling, running tests or batchmode, giving Editor steps, platform `#if`, code stripping, anything "works in the Editor but not in the build" |
| `references/lifecycle-async.md` | `Awake`/`OnEnable`/`Start` order, events, enabling and destroying objects, coroutines, `async`, threads, statics, time and pause |
| `references/versions.md` | writing an API call you are not sure exists, or seeing an obsolete warning |

## Packages without a skill

For a package or plugin the project uses that has no `unity-<package>` skill: read its version from `Packages/manifest.json` (Asset Store plugins: their folder under `Assets/`), find how the project already calls it and follow that, and say when an API call comes from memory rather than from the project or the package's docs. Never add, remove or upgrade a package without asking: it changes the whole project.

## When you learn something

A trap the project hit, or a correction from the user ("we use UniTask, not Tasks"): propose one line for the project (`.claude/rules/unity.md`, `CLAUDE.md` or `docs/standards/`), written only on the user's yes. If it holds in every Unity project, or for a package everywhere, also tell the user it is a candidate for the skill library's `unity` or `unity-<package>` skill.
