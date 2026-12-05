---
summary: Unity's built-in serializer only ([SerializeField], [SerializeReference]).
---

## Rules

- [ ] Only Unity-serializable types in serialized fields; dictionaries and interfaces need `[SerializeReference]` or a serializable wrapper.

## Patterns

`[SerializeField] private float _speed = 5f;` `[SerializeReference] private IAbility _ability;`

## Translate

Nothing to translate.

## Detect

- No Odin (`Sirenix`) in the project.
