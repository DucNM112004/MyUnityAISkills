# Data safety: serialized data, assets and references

Why the hard rules in `SKILL.md` hold, and the safe way for each. Unity stores Inspector values, references and saves by **name, number or GUID**. C# compiles the same after any rename; the stored data does not follow.

## Serialized fields

- **What is serialized:** `public` fields and `[SerializeField]` fields of a serializable type, on MonoBehaviours, ScriptableObjects and `[Serializable]` classes or structs they contain. Not properties, statics, `const`, `readonly` fields or `[NonSerialized]` fields. `[field: SerializeField]` on an auto-property serializes its hidden backing field as `<Name>k__BackingField`, so renaming the property renames the field.
- **Stored by field name**, with its path through nested types. Renaming, deleting, or moving a field into or out of a nested `[Serializable]` type loses every value set on prefabs, scenes and assets. Moving a field to a base class with the same name keeps it.
- **Retyping** usually loses the value. Treat it as a loss unless the user tested it in the Editor.
- **Rename safely:** add `[FormerlySerializedAs("oldName")]` (`UnityEngine.Serialization`). Unity reads the old name on load, but each asset keeps the old name in its file until it is saved again, so the attribute must stay until every asset was re-saved (the user can force that in the Editor). Removing it early loses the values in assets that were not re-saved.
- **Delete safely:** ask first; values on prefabs or assets that someone set by hand are lost for good. Check where the type is used (Tracing usage) to say how many.
- **Saved by `JsonUtility` or another serializer:** the field name is also the save format. A rename breaks existing saves even with `[FormerlySerializedAs]` (that attribute is for Unity's asset serializer). → keep the name, or version the save and migrate.

## Enums

Unity, `JsonUtility` and most save code store an enum as its number. Inserting a value in the middle, removing one or reordering shifts every later value: a saved `Rare` loads as `Epic`. → append new values at the end, or give every value an explicit number and never reuse one. Same for `[Flags]` bits.

## Types stored by name

- **MonoBehaviour and ScriptableObject scripts** are referenced by the `guid` of the script file's `.meta`. Renaming the class and file together in the Editor keeps the guid. Renaming the class without the file (or two classes in one file) makes components "missing script".
- **`[SerializeReference]`** stores the assembly, namespace and class name of each value's type. Renaming any of them loses the value. → `[MovedFrom(true, sourceNamespace: …, sourceAssembly: …, sourceClassName: …)]` (`UnityEngine.Scripting.APIUpdating`) on the renamed type.

## Saved identifiers

Strings that data outside the code refers to: save or PlayerPrefs keys, saved JSON field names, Addressables addresses and labels, localization keys, analytics event names, store product IDs, remote config keys, scene names loaded by string, `Resources.Load` paths, Animator parameter and state names. Changing one compiles and fails at runtime, often only on a player's device with old data. → keep the old string, or add a migration the user agreed to and a Behaviour line that checks it ("load a save from before the change → coins still 70").

## `.meta` files and GUIDs

- Every file and folder under `Assets/` (and in packages the team owns) has a `.meta` holding its `guid` and import settings. Every reference to the asset (in prefabs, scenes, materials, Addressables groups) points at that guid.
- Unity generates the `.meta` on import. A hand-written or copied `.meta` can duplicate another asset's guid and silently swap references.
- A missing `.meta` makes Unity generate a new guid on each teammate's machine: their references break. A deleted `.meta` does the same.
- Moving or renaming outside the Editor: move the file and its `.meta` together (`git mv` both). Copying an asset outside the Editor needs a new guid: do it in the Editor.
- Commit every new or changed asset with its `.meta`, and empty folders' `.meta` with them.

## Prefab, scene and asset YAML

With Asset Serialization set to Force Text these files are YAML, so they can be read and diffed. Each object has a local `fileID`; references to other assets use `{fileID, guid, type}`.

- **Reading them is safe and useful**: Grep them to trace usage and to see wiring.
- **Writing:** only where `CLAUDE.md` or a project skill allows it, and only by changing an existing scalar value. Adding or removing objects or components, or writing a new file, needs IDs and structure that only the Editor keeps consistent.
- **Prefab instances** in a scene or another prefab store only their overrides (`m_Modifications`). Changing the prefab does not change a value an instance overrides; check the instances before promising a change "everywhere". Prefab variants work the same way.
- **Merge conflicts** in these files: do not hand-merge YAML. Tell the user, who resolves them in the Editor or with Unity's merge tool.

## Tracing usage, in detail

`SKILL.md` lists where to look. Steps:

1. Read the asset's `.meta` and take the `guid:` value.
2. Grep that guid in `Assets/` with globs `*.prefab`, `*.unity`, `*.asset`, plus `*.controller`, `*.anim`, `*.mat`, `*.overrideController` when relevant. Each hit file uses it.
3. For a method, Grep `m_MethodName: <Method>` and, for animation events, `functionName: <Method>`; then check the hit's `m_Target` guid points at the right script.
4. For a ScriptableObject or prefab loaded at runtime, also Grep its address (Addressables groups in `Assets/AddressableAssetsData/`) or its `Resources` path.

Report a count and the files ("used by 3 prefabs, 1 scene: …"), not "unused" from a C# search.
