# State Machines

Two shapes. Pick by whether states need to wait.

| Use | Shape | Why |
|---|---|---|
| Character, AI, weapon, boss phase, UI widget states | **Synchronous** `StateMachine` ticked every frame | Transitions are instant; no async races |
| Game flow (boot → menu → gameplay → results), screen flow with loading | **Async** `FlowStateMachine` | Enter/Exit load scenes, play transitions, await network |

## 1. Synchronous state machine (characters, AI)

```csharp
namespace MyGame.Core.States
{
    public interface IState
    {
        void Enter();
        void Tick(float deltaTime);
        void Exit();
    }

    public sealed class StateMachine
    {
        private IState _pending;

        public IState Current { get; private set; }

        /// <summary>Requests a transition; applied at the start of the next Tick (one per frame).</summary>
        public void Request(IState next) => _pending = next;

        public void Tick(float deltaTime)
        {
            if (_pending != null)
            {
                Current?.Exit();
                Current = _pending;
                _pending = null;
                Current.Enter();
            }

            Current?.Tick(deltaTime);
        }
    }
}
```

States are plain C# classes that get what they need through the constructor and ask the machine to change state. No state references another state's internals.

```csharp
public sealed class IdleState : IState
{
    private readonly PlayerMotor _motor;
    private readonly PlayerStates _states;   // holds the shared state instances
    private readonly StateMachine _fsm;

    public IdleState(PlayerMotor motor, PlayerStates states, StateMachine fsm)
    {
        _motor = motor;
        _states = states;
        _fsm = fsm;
    }

    public void Enter() => _motor.PlayAnimation(PlayerAnim.Idle);

    public void Tick(float deltaTime)
    {
        if (!_motor.IsGrounded) { _fsm.Request(_states.Fall); return; }
        if (_motor.JumpPressed) { _fsm.Request(_states.Jump); return; }
        if (_motor.MoveInput.sqrMagnitude > 0.01f) _fsm.Request(_states.Run);
    }

    public void Exit() { }
}
```

- Create each state once (in a `PlayerStates` holder) and reuse it. Don't `new` states every transition: that allocates per frame.
- Check the most important condition first; `Request` + `return`.
- The owning MonoBehaviour calls `_fsm.Tick(Time.deltaTime)` from `Update`. Physics-driven states can expose a `FixedTick` called from `FixedUpdate`.
- Test in EditMode: fake `PlayerMotor` inputs, call `Tick`, assert `Current`.

## 2. Async flow state machine (game flow)

```csharp
using System.Threading;
using UnityEngine;

namespace MyGame.Core.States
{
    public interface IFlowState
    {
        Awaitable EnterAsync(CancellationToken ct);
        Awaitable ExitAsync(CancellationToken ct);
    }

    public sealed class FlowStateMachine
    {
        private bool _isTransitioning;

        public IFlowState Current { get; private set; }

        /// <summary>Returns false if a transition is already running (the request is ignored).</summary>
        public async Awaitable<bool> TransitionToAsync(IFlowState next, CancellationToken ct)
        {
            if (_isTransitioning) return false;
            _isTransitioning = true;
            try
            {
                if (Current != null) await Current.ExitAsync(ct);
                Current = next;
                await next.EnterAsync(ct);
                return true;
            }
            finally
            {
                _isTransitioning = false;
            }
        }
    }
}
```

A state that loads a scene:

```csharp
public sealed class GameplayState : IFlowState
{
    private const string SceneName = "Gameplay";

    public async Awaitable EnterAsync(CancellationToken ct)
    {
        var load = SceneManager.LoadSceneAsync(SceneName, LoadSceneMode.Additive);
        await Awaitable.FromAsyncOperation(load, ct);
    }

    public async Awaitable ExitAsync(CancellationToken ct)
    {
        var unload = SceneManager.UnloadSceneAsync(SceneName);
        await Awaitable.FromAsyncOperation(unload, ct);
    }
}
```

The owner (a boot-scene `GameFlow` MonoBehaviour) drives it:

```csharp
private async void Start()
{
    try
    {
        await _flow.TransitionToAsync(_menuState, destroyCancellationToken);
    }
    catch (OperationCanceledException)
    {
        // Owner destroyed during load (e.g. quitting Play Mode): nothing to do.
    }
}
```

- Every async state method respects the token. `async void` only at this top level, with the cancellation catch.
- With `unity.async_pattern: UniTask`, replace `Awaitable` with `UniTask` and `Awaitable.FromAsyncOperation(op, ct)` with `op.ToUniTask(cancellationToken: ct)`.

## 3. UI screen flow

Treat each screen as a flow state whose Enter shows its root `GameObject`/`CanvasGroup` (with a fade from `unity-ugui`) and whose Exit hides it. A popup stack (settings over pause over gameplay) is a `Stack<IFlowState>` where Push = Enter, Pop = Exit, and only the top screen receives input.

## Rules

- One active state per machine; transitions go through the machine.
- States clean up in Exit what they set up in Enter (subscriptions, spawned objects, timers).
- No `new` per frame: reuse state instances.
- All code in an asmdef; tests in EditMode where possible.
