---
summary: Plain UnityEngine.Debug logging; no wrapper.
---

## Rules

- [ ] `Debug.Log*` is allowed, but never in hot paths (update/tick) without a guard: it allocates and is slow on device.
- [ ] Wrap verbose logs in `#if UNITY_EDITOR || DEVELOPMENT_BUILD` so release builds stay quiet.
- [ ] Temporary debug logs from `/flow-core:debug` carry a `[DEBUG-xxxx]` tag and are removed after the fix.
- [ ] Match the surrounding language of existing messages (some projects log in Vietnamese).

## Patterns

```csharp
#if UNITY_EDITOR || DEVELOPMENT_BUILD
Debug.Log($"[WorldBoss] phase {phase} hp={hp}", this);
#endif
```

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `GameDebug.Log(msg, topic, this)` | `Debug.Log($"[Topic] {msg}", this)` (guarded when verbose) |
| "Generate GameDebug during setup" | Skip unless the team decides to adopt a wrapper (ADR) |

## Detect

- Many `Debug.Log` calls in game code and no logging wrapper class.
