---
summary: DOTween (Demigiant).
---

## Rules

- [ ] Kill tweens on disable for pooled objects (`transform.DOKill()`) or link them (`.SetLink(gameObject)`).
- [ ] UI and hitstop-proof tweens use `.SetUpdate(true)` (unscaled).
- [ ] Reuse tweens for frequent effects (`SetAutoKill(false)` + `Restart()`), enable Recycle Tweens; never create tweens every frame.
- [ ] `DOComplete()` before restarting a punch/shake on the same target.

## Patterns

`unity-game-feel` → `references/dotween.md`.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| hand-written tween loop | the DOTween equivalent (`DOPunchScale`, `DOShakePosition`, `DOFade`) |

## Detect

- `Assets/Plugins/Demigiant/DOTween` exists; `using DG.Tweening`.
