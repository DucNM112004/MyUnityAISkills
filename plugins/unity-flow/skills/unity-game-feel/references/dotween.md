# DOTween Patterns

Check the installed version's docs before relying on a signature.

## Scale punch

```csharp
transform.DOPunchScale(new Vector3(0.2f, 0.2f, 0f), duration: 0.15f, vibrato: 5, elasticity: 0.5f);
```

Calling a punch again while one is running stacks scale errors: `transform.DOComplete()` (or kill with complete) before restarting it.

## Colour flash

```csharp
spriteRenderer.DOColor(Color.red, 0.05f).SetLoops(2, LoopType.Yoyo);
```

## Shake

```csharp
// Shake a camera child, not the camera that follow code moves.
shakeRoot.DOShakePosition(duration: 0.2f, strength: 0.3f, vibrato: 15, randomness: 90f);
```

## UI slide in

```csharp
rectTransform.DOAnchorPosY(0f, 0.3f).From(new Vector2(0f, -500f)).SetEase(Ease.OutBack);
```

## Unscaled time

`.SetUpdate(true)` makes a tween ignore `Time.timeScale` (pause menus, flashes during hitstop).

## Cleanup and allocation

```csharp
private void OnDisable() => transform.DOKill();
```

- Kill in `OnDisable` for pooled objects. `.SetLink(gameObject)` also auto-kills on destroy.
- Each `DO*` call allocates a tween unless recycling is on: enable **Recycle Tweens** in DOTween Utility Panel → Setup, and avoid creating tweens every frame.
- Store a reused tween with `.SetAutoKill(false)` and `Restart()` it for frequent effects.
