# PrimeTween Patterns

PrimeTween is allocation-free and uses static `Tween.*` methods. Check the installed version's docs before relying on a signature: `[UNVERIFIED]` against your exact version.

## Scale punch

```csharp
Tween.PunchScale(transform, strength: new Vector3(0.2f, 0.2f, 0f), duration: 0.15f);
```

## Colour flash (there and back)

```csharp
Tween.Color(spriteRenderer, endValue: Color.red, duration: 0.05f,
    cycles: 2, cycleMode: CycleMode.Yoyo);
```

Without `CycleMode.Yoyo`, the second cycle restarts from the original colour and snaps instead of flashing back.

## Shake

```csharp
// Shake a camera *child* (see CameraShake in SKILL.md) so it doesn't fight follow code.
Tween.ShakeLocalPosition(shakeRoot, strength: new Vector3(0.3f, 0.3f, 0f), duration: 0.2f);
```

## UI slide in

```csharp
Tween.UIAnchoredPosition(rectTransform, startValue: new Vector2(0f, -500f), endValue: Vector2.zero,
    duration: 0.3f, ease: Ease.OutBack);
```

## Unscaled time (UI and hitstop-proof effects)

Pass `useUnscaledTime: true` to tweens that must run while `Time.timeScale` is 0 (pause menus, hit flashes during hitstop).

## Cleanup

Tweens target a `Transform`/component, so stop them by **that target**:

```csharp
private void OnDisable() => Tween.StopAll(onTarget: transform);
```

Pooled objects are disabled, not destroyed, so always stop in `OnDisable` for them. Keep the returned `Tween`/`Sequence` in a field when you need to stop one specific tween.
