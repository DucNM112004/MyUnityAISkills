---
summary: Unity Animator (Mecanim) state machines driven by parameters.
---

## Rules

- [ ] Drive the Animator through parameters (`SetFloat`, `SetBool`, `SetTrigger`) whose IDs are cached with `Animator.StringToHash` in `static readonly int` fields; no string parameters in per-frame code.
- [ ] Gameplay logic does not live in the Animator Controller (no state machine behaviours that change game state); the controller only presents.
- [ ] Animation Events call methods on a component on the same GameObject, and those methods guard against being called after the object is disabled.
- [ ] Off-screen characters use `cullingMode = AnimatorCullingMode.CullUpdateTransforms` (or `CullCompletely` where nothing reads bone positions).

## Patterns

```csharp
private static readonly int SpeedId = Animator.StringToHash("Speed");
private static readonly int AttackId = Animator.StringToHash("Attack");

[SerializeField] private Animator _animator;

public void SetMoveSpeed(float speed)
{
    _animator.SetFloat(SpeedId, speed);
}

public void PlayAttack()
{
    _animator.SetTrigger(AttackId);
}
```

## Translate

Nothing to translate: flow skill examples use the Animator.

## Detect

- `.controller` assets in the project and `Animator` components on character prefabs; `SetTrigger(` / `SetFloat(` / `Animator.StringToHash` in game code.
- No `com.kybernetik.animancer` package.
