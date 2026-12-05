# Addressables editor tools

API checked against `com.unity.addressables` 2.9.1 (`Editor/Settings/*.cs`). Editor code goes in an `Editor` folder or an Editor-only asmdef that references `Unity.Addressables` and `Unity.Addressables.Editor`. Follow `unity-editor-tools` for windows, inspectors and Undo; this file covers only the Addressables side.

## Entry points

| Need | API |
|---|---|
| Settings asset | `AddressableAssetSettingsDefaultObject.Settings` (null if the project has none); `AddressableAssetSettingsDefaultObject.SettingsExists`; `GetSettings(create: true)` creates it |
| Find / create a group | `settings.FindGroup("Heroes")`; `settings.CreateGroup(name, setAsDefaultGroup, readOnly, postEvent, schemasToCopy, params Type[] types)` |
| Group settings | `group.GetSchema<BundledAssetGroupSchema>()` → `BundleMode` (`PackTogether`, `PackSeparately`, `PackTogetherByLabel`), `Compression` (`Uncompressed`, `LZ4`, `LZMA`); `ContentUpdateGroupSchema` for static/dynamic content |
| Add or move an asset | `settings.CreateOrMoveEntry(guid, group, readOnly: false, postEvent: false)` |
| Find / remove an entry | `settings.FindAssetEntry(guid)`; `settings.RemoveAssetEntry(guid, postEvent: false)` |
| Address | `entry.SetAddress(address, postEvent: false)` or `entry.address` |
| Labels | `settings.AddLabel(label, postEvent: false)` (registers the label), then `entry.SetLabel(label, enable: true, force: true, postEvent: false)` |
| Entry info | `entry.guid`, `entry.AssetPath`, `entry.address`, `entry.labels`, `entry.parentGroup`; `group.entries`, `group.Name`; `settings.groups` |
| Save once after a batch | `settings.SetDirty(AddressableAssetSettings.ModificationEvent.BatchModification, null, postEvent: true, settingsModified: true)` then `AssetDatabase.SaveAssets()` |
| Build content | `AddressableAssetSettings.BuildPlayerContent(out AddressablesPlayerBuildResult result)`; failure when `!string.IsNullOrEmpty(result.Error)`; `AddressableAssetSettings.CleanPlayerContent()` |

Pass `postEvent: false` inside loops and post one `BatchModification` at the end. Posting per entry refreshes the Groups window for each call and is very slow on big projects.

## Example: put every prefab in a folder into a group

```csharp
using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.AddressableAssets;
using UnityEditor.AddressableAssets.Settings;
using UnityEditor.AddressableAssets.Settings.GroupSchemas;
using UnityEngine;

namespace MyGame.EditorTools
{
    public static class AddressablesFolderImporter
    {
        [MenuItem("Tools/MyGame/Addressables/Import Hero Prefabs")]
        private static void ImportHeroPrefabs()
        {
            Import("Assets/_Project/Heroes/Prefabs", "Heroes", "hero");
        }

        public static int Import(string folder, string groupName, string label)
        {
            AddressableAssetSettings settings = AddressableAssetSettingsDefaultObject.Settings;
            if (settings == null)
            {
                Debug.LogError("No Addressables settings. Open Window > Asset Management > Addressables > Groups and create them first.");
                return 0;
            }

            AddressableAssetGroup group = settings.FindGroup(groupName);
            if (group == null)
            {
                group = settings.CreateGroup(groupName, false, false, false, null,
                    typeof(BundledAssetGroupSchema), typeof(ContentUpdateGroupSchema));
                BundledAssetGroupSchema bundle = group.GetSchema<BundledAssetGroupSchema>();
                bundle.BundleMode = BundledAssetGroupSchema.BundlePackingMode.PackSeparately;
                bundle.Compression = BundledAssetGroupSchema.BundleCompressionMode.LZ4;
            }

            settings.AddLabel(label, false);
            string[] guids = AssetDatabase.FindAssets("t:Prefab", new[] { folder });
            var moved = new List<AddressableAssetEntry>(guids.Length);
            try
            {
                for (int i = 0; i < guids.Length; i++)
                {
                    string path = AssetDatabase.GUIDToAssetPath(guids[i]);
                    if (EditorUtility.DisplayCancelableProgressBar("Addressables import", path, (float)i / guids.Length))
                    {
                        break;
                    }
                    AddressableAssetEntry entry = settings.CreateOrMoveEntry(guids[i], group, false, false);
                    entry.SetAddress(Path.GetFileNameWithoutExtension(path), false);
                    entry.SetLabel(label, true, true, false);
                    moved.Add(entry);
                }
            }
            finally
            {
                EditorUtility.ClearProgressBar();
            }

            settings.SetDirty(AddressableAssetSettings.ModificationEvent.BatchModification, moved, true, true);
            AssetDatabase.SaveAssets();
            Debug.Log($"Addressables: {moved.Count} prefabs from {folder} in group {groupName} with label {label}.");
            return moved.Count;
        }
    }
}
```

## Validation tools (read-only, good first tools)

Write checks that report and do not change anything, then add a fix button once the team trusts the report:

- Duplicate addresses across groups (`settings.groups` → `group.entries` → group by `entry.address`).
- Entries whose `AssetPath` is outside the expected folder for their group.
- Assets in `Resources/` that are also Addressable (they get built twice).
- Large assets in a `PackTogether` group (one change re-downloads the whole bundle).
- Missing labels that runtime code loads by (`LoadAssetsAsync("<label>")` strings vs `settings.GetLabels()`).

The built-in **Analyze** window (Window → Asset Management → Addressables → Analyze) already has rules for duplicate implicit dependencies; run it before writing your own.

## Building from the command line

Content builds can run with the batch runner (`/unity-flow:check` explains the Editor lock): add a static method and call it with `-executeMethod`:

```csharp
public static class AddressablesBuild
{
    public static void BuildContent()
    {
        AddressableAssetSettings.BuildPlayerContent(out AddressablesPlayerBuildResult result);
        if (!string.IsNullOrEmpty(result.Error))
        {
            Debug.LogError($"Addressables build failed: {result.Error}");
            EditorApplication.Exit(1);
            return;
        }
        EditorApplication.Exit(0);
    }
}
```

```
"<Unity.exe>" -batchmode -nographics -projectPath . -executeMethod MyGame.EditorTools.AddressablesBuild.BuildContent -logFile TestResults/addressables.log
```

Then `node "${CLAUDE_PLUGIN_ROOT}/scripts/unity-batch.js" parse-log TestResults/addressables.log` summarises compile errors in that log.

## Testing editor tools

EditMode tests can create a temporary settings object with `AddressableAssetSettings.Create(folder, "TestSettings", false, false)` (not persisted), run the tool's pure logic against it, then delete the folder in `[TearDown]`. Keep the tool's logic in methods that take `AddressableAssetSettings` as a parameter so tests never touch the project's real settings.
