---
summary: PrimeTween (allocation-free tweens).
---

## Rules

- [ ] Stop tweens by their target in `OnDisable` (`Tween.StopAll(onTarget: transform)`) for pooled objects.
- [ ] UI and hitstop-proof tweens pass `useUnscaledTime: true`.

## Patterns

`unity-game-feel` → `references/primetween.md`.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| hand-written tween loop | `Tween.PunchScale`, `Tween.ShakeLocalPosition`, `Tween.Alpha` |

## Detect

- `using PrimeTween` in code; PrimeTween package installed.
