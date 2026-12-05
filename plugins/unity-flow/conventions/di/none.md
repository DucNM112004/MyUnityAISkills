---
summary: No DI container — dependencies come from serialized references, ScriptableObjects or the architecture module's own wiring.
---

## Rules

- [ ] Dependencies are passed in explicitly (serialized fields, constructor parameters, an init method); no hidden lookups (`FindObjectOfType`, static `Instance`) for things that could be wired.

## Patterns

—

## Translate

Nothing to translate.

## Detect

- No DI container package (`jp.hadashikick.vcontainer`, Zenject/Extenject, Reflex) in `Packages/manifest.json` or `Assets/Plugins`.
