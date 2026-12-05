---
summary: Odin Inspector/Serializer (Sirenix) — SerializedMonoBehaviour/SerializedScriptableObject, [OdinSerialize], Odin attributes.
---

## Rules

- [ ] Dictionaries, interfaces and other non-Unity types use `[OdinSerialize]` (or `[SerializeField]` on Odin-serialized classes) — only in classes deriving from Odin's `Serialized*` bases.
- [ ] Odin-serialized data is stored differently from Unity data: renaming or moving such fields loses data silently. Keep names stable.
- [ ] Prefer Odin attributes (`[ShowInInspector]`, `[Button]`, `[ValueDropdown]`, `[BoxGroup]`) over writing custom editors.
- [ ] Odin is an Editor+runtime dependency: don't use Odin types in code that must run without it (e.g. standalone Cloud Code).

## Patterns

```csharp
[OdinSerialize] private Dictionary<EGameMode, GameObject> gameModeControllerDict = new();
[ShowInInspector, ReadOnly] public int CurrentCombo => _combo;
[Button] private void DebugReset() => _combo = 0;
```

## Translate

| Flow skill examples show | Write instead |
|---|---|
| Custom inspector for a simple tweak | Odin attributes first (`unity-editor-tools` only when Odin can't do it) |
| `[SerializeReference]` | `[OdinSerialize]` on a `Serialized*` subclass |

## Detect

- `Assets/Plugins/Sirenix/` exists; `Sirenix.OdinInspector` usings; `SerializedMonoBehaviour`/`SerializedScriptableObject` bases.
