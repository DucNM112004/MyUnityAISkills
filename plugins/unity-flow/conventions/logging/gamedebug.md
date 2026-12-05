---
summary: GameDebug wrapper, compiled out of release builds (errors kept).
---

## Rules

- [ ] Log with `GameDebug.Log/LogWarning/LogError`, never `Debug.Log*` (except inside GameDebug and Editor code).
- [ ] Pass `context: this` for logs about a specific object.

## Patterns

Wrapper source: `unity-debugging` skill. `GameDebug.Log("Player spawned", LogTopic.Gameplay, this);`

## Translate

Nothing to translate.

## Detect

- A `GameDebug` (or similar) static wrapper exists and most game code uses it.
