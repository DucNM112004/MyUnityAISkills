---
summary: Serialized fields are plain camelCase; non-serialized private fields are _camelCase.
---

## Rules

- [ ] `[SerializeField] private` fields: `camelCase`, no underscore (`[SerializeField] private FloatVariable iapRevenue;`).
- [ ] Non-serialized private fields: `_camelCase` (`private int _currentLevel;`).
- [ ] Public members PascalCase; enums prefixed `E` (`EGameMode`) where the codebase already does.
- [ ] Never rename existing serialized fields to "fix" naming: it breaks serialized data.

## Patterns

```csharp
[SerializeField] private ReceiveRewardManager receiveRewardManager;
private Dictionary<EVipBonusType, VipBonusInfo> _bonusInfos = new();
```

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `[SerializeField] private float _jumpHeight` | `[SerializeField] private float jumpHeight` |

## Detect

- Most `[SerializeField]` fields have no `_`, while plain private fields do.
