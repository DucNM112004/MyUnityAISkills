---
summary: All private fields, serialized or not, are _camelCase.
---

## Rules

- [ ] Private and protected fields `_camelCase` (including `[SerializeField] private`); private static `s_camelCase`; constants `PascalCase`.
- [ ] Public members PascalCase; booleans start with is/has/can/should; async methods end with `Async`.

## Patterns

`[SerializeField] private float _jumpHeight = 2.5f;` `private int _currentHealth;`

## Translate

Nothing to translate.

## Detect

- Most `[SerializeField]` fields start with `_`.
