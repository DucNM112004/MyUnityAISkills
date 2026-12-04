# Feature Module

## Layout

```
Assets/_Project/Features/{Feature}/
├── Scripts/                 {Root}.{Feature}.asmdef
│   └── ...                  namespace {Root}.{Feature}
├── Editor/                  {Root}.{Feature}.Editor.asmdef        (optional)
├── Data/                    ScriptableObject assets
├── Prefabs/  Art/  Audio/  UI/
└── Tests/
    ├── EditMode/            {Root}.{Feature}.Tests.EditMode.asmdef
    └── PlayMode/            {Root}.{Feature}.Tests.PlayMode.asmdef (only when needed)
```

Ask for the feature name (PascalCase), derive `{Root}` from `project_name` in `docs/ProjectConfig.yaml`, and confirm the namespace before creating files.

## asmdef templates

References use assembly **names**. That is robust enough inside one project and avoids reading `.meta` GUIDs.

**Runtime** — `Scripts/{Root}.{Feature}.asmdef`

```json
{
    "name": "{Root}.{Feature}",
    "rootNamespace": "{Root}.{Feature}",
    "references": [
        "{Root}.Core",
        "Unity.InputSystem"
    ],
    "includePlatforms": [],
    "excludePlatforms": [],
    "allowUnsafeCode": false,
    "overrideReferences": false,
    "precompiledReferences": [],
    "autoReferenced": true,
    "defineConstraints": [],
    "versionDefines": [],
    "noEngineReferences": false
}
```

Drop `Unity.InputSystem` if the feature reads no input. Add `Unity.TextMeshPro` / `UnityEngine.UI` only if the feature has UI.

**EditMode tests** — `Tests/EditMode/{Root}.{Feature}.Tests.EditMode.asmdef`

```json
{
    "name": "{Root}.{Feature}.Tests.EditMode",
    "rootNamespace": "{Root}.{Feature}.Tests",
    "references": [
        "{Root}.Core",
        "{Root}.{Feature}",
        "UnityEngine.TestRunner",
        "UnityEditor.TestRunner"
    ],
    "includePlatforms": ["Editor"],
    "excludePlatforms": [],
    "allowUnsafeCode": false,
    "overrideReferences": true,
    "precompiledReferences": ["nunit.framework.dll"],
    "autoReferenced": false,
    "defineConstraints": ["UNITY_INCLUDE_TESTS"],
    "versionDefines": [],
    "noEngineReferences": false
}
```

**PlayMode tests** — same as EditMode but `"name": "{Root}.{Feature}.Tests.PlayMode"`, `"includePlatforms": []` (all platforms), and drop `UnityEditor.TestRunner` from references. PlayMode test assemblies must not be Editor-only or the Test Runner will not list them under PlayMode.

**Editor** — `Editor/{Root}.{Feature}.Editor.asmdef`: references `{Root}.{Feature}` (and `{Root}.Core`), `"includePlatforms": ["Editor"]`, `"autoReferenced": false`. Runtime assemblies never reference Editor assemblies.

**Core** (`Assets/_Project/Core/Scripts/{Root}.Core.asmdef`): same as runtime with no feature references. Everything may reference Core; Core references no feature.

## Starter

Don't create an empty `{Feature}Manager` by reflex. Start from the first task's test: create the plain C# class that test needs, then the thin MonoBehaviour when a scene needs it.

```csharp
namespace MyGame.Combat
{
    public sealed class Health
    {
        public int Current { get; private set; }

        public Health(int max)
        {
            Current = max;
        }
    }
}
```

## Dependencies between features

Keep them one-directional and rare. If Feature B needs Feature A:

1. First choice: an event channel or interface in `Core` (no assembly reference).
2. Otherwise add `{Root}.A` to B's `references` and record why in an ADR. Never create a cycle.
