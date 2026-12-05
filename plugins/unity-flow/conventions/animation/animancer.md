---
summary: Animancer 8 (Kybernetik) — animations played from code with transitions, no Animator Controller state machine.
---

## Rules

- [ ] Characters have an `AnimancerComponent`; animations are serialized `ClipTransition` (or other transition) fields, not bare `AnimationClip`s, so fade, speed and events are set in the Inspector.
- [ ] Play through the component or a layer: `_animancer.Play(transition)` / `_animancer.Layers[i].Play(transition, fade, mode)`. Keep the returned `AnimancerState` when you need its time, speed or events.
- [ ] Set callbacks on the **state**, owned by the caller: `state.Events(this).OnEnd = ...`, or `if (state.Events(this, out AnimancerEvent.Sequence events)) { events.SetCallback(name, ...); }`. Do not assign `transition.Events.OnEnd` on a transition shared by several characters (an SO or prefab asset): every user gets the callback.
- [ ] Named events use `StringAsset` fields (or `static readonly StringReference`), not string literals; names match the events set up on the transition in the Inspector.
- [ ] Upper-body / additive actions use a separate layer with an `AvatarMask`; stop the layer (`Layers[1].Stop()` or fade it out) when the action ends.
- [ ] No Animator Controller parameters (`SetTrigger`, `SetBool`, `SetFloat`, `CrossFade`) in game code.
- [ ] Speed changes go through `state.Speed` (or the transition's speed), multiplied by any time-scale factor the project uses; never by changing `Time.timeScale` for one character.

## Patterns

```csharp
using Animancer;
using UnityEngine;

namespace MyGame.Characters
{
    public sealed class CharacterAnimation : MonoBehaviour
    {
        [SerializeField] private AnimancerComponent _animancer;
        [SerializeField] private ClipTransition _idle;
        [SerializeField] private ClipTransition _attack;
        [SerializeField] private StringAsset _hitFrameEvent;

        public event System.Action HitFrame;

        public void PlayIdle()
        {
            _animancer.Play(_idle);
        }

        public AnimancerState PlayAttack(float timeScale = 1f)
        {
            AnimancerState state = _animancer.Play(_attack);
            state.Speed = _attack.Speed * timeScale;
            if (state.Events(this, out AnimancerEvent.Sequence events))
            {
                events.SetCallback(_hitFrameEvent, OnHitFrame);
                events.OnEnd = PlayIdle;
            }
            return state;
        }

        private void OnHitFrame()
        {
            HitFrame?.Invoke();
        }
    }
}
```

Animancer API details here were checked against Animancer 8.0.2 source (`AnimancerComponent.Play(ITransition)`, `AnimancerState.Events(object, out Sequence)`, `Sequence.SetCallback(StringReference, Action)`, `Sequence.OnEnd`). For other major versions check the package source first.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `[SerializeField] private Animator _animator;` | `[SerializeField] private AnimancerComponent _animancer;` plus a `ClipTransition` field per animation |
| `_animator.SetTrigger(AttackId)` | `_animancer.Play(_attack)` and keep the `AnimancerState` if needed |
| `_animator.CrossFade("Run", 0.2f)` | `_animancer.Play(_run, 0.2f)` (or set the fade on the transition) |
| Animation Event calling a method by name | named event on the transition + `events.SetCallback(_eventName, Method)` |
| state machine behaviour `OnStateExit` | `state.Events(this).OnEnd = ...` |
| `_animator.speed = x` | `state.Speed = x` |

## Detect

- `com.kybernetik.animancer` in `Packages/` or `Packages/manifest.json`, or `Assets/Plugins/Animancer`.
- `using Animancer;`, `AnimancerComponent`, `ClipTransition`, `AnimancerState` in game code.
