---
summary: Opsive Behavior Designer (1.x, classic) — behaviour trees authored in the editor, game-specific Action/Conditional tasks in code.
---

## Rules

- [ ] Trees decide; components act. Custom tasks are thin: they read shared variables, call a method on the agent's own components (movement, combat, animation) and return a `TaskStatus`. Game rules stay in those components so they are testable without a tree.
- [ ] One task class per file, `[TaskCategory("<Root>/<Area>")]` and `[TaskDescription("...")]` on every custom task so designers can find it.
- [ ] Task fields are **public** (Behavior Designer serializes task fields itself; this is the one exception to the project's `[SerializeField] private` rule). Values the tree or other tasks share use `SharedVariable` types (`SharedGameObject`, `SharedTransform`, `SharedFloat`, …).
- [ ] Cache component lookups in `OnAwake` (once per tree) or `OnStart` (each time the task starts); `OnUpdate` does no `GetComponent`/`Find`.
- [ ] `OnUpdate` never blocks or waits: return `TaskStatus.Running` until done. Clean up in `OnEnd` (stop movement, cancel tweens).
- [ ] Code talks to a tree only through its variables and events: `behaviorTree.SetVariableValue("Target", target)`, `behaviorTree.SendEvent("Alarm")`. Variable and event names are constants in one static class, not literals spread around.
- [ ] Pooled agents: `DisableBehavior()` on despawn, set variables then `EnableBehavior()` on spawn; check external trees are not reloaded per spawn.
- [ ] Trees with many agents: tick rate and `Restart When Complete` set on purpose; profile with markers around custom tasks (`unity-performance`).

## Patterns

```csharp
using BehaviorDesigner.Runtime;
using BehaviorDesigner.Runtime.Tasks;
using UnityEngine;

namespace MyGame.AI.Tasks
{
    [TaskCategory("MyGame/Combat")]
    [TaskDescription("Moves toward Target until within Range. Success when in range; Failure if there is no target.")]
    public sealed class MoveToTarget : Action
    {
        public SharedTransform Target;
        public SharedFloat Range = 1.5f;

        private EnemyMovement _movement;

        public override void OnAwake()
        {
            _movement = GetComponent<EnemyMovement>();
        }

        public override TaskStatus OnUpdate()
        {
            if (Target.Value == null)
            {
                return TaskStatus.Failure;
            }
            if (Vector3.Distance(transform.position, Target.Value.position) <= Range.Value)
            {
                _movement.Stop();
                return TaskStatus.Success;
            }
            _movement.MoveTowards(Target.Value.position);
            return TaskStatus.Running;
        }

        public override void OnEnd()
        {
            _movement.Stop();
        }
    }

    [TaskCategory("MyGame/Combat")]
    [TaskDescription("Success when the agent's health is below Threshold (0..1).")]
    public sealed class IsHealthBelow : Conditional
    {
        public SharedFloat Threshold = 0.3f;

        private EnemyHealth _health;

        public override void OnAwake()
        {
            _health = GetComponent<EnemyHealth>();
        }

        public override TaskStatus OnUpdate()
        {
            return _health.Normalized < Threshold.Value ? TaskStatus.Success : TaskStatus.Failure;
        }
    }
}
```

```csharp
public static class AIVars
{
    public const string Target = "Target";
    public const string Alarm = "Alarm";
}

// from gameplay code
_behaviorTree.SetVariableValue(AIVars.Target, player.transform);
_behaviorTree.SendEvent(AIVars.Alarm);
```

`[UNVERIFIED]` Behavior Designer is not in the reference project; names follow Behavior Designer 1.x (`BehaviorDesigner.Runtime.Tasks.Action/Conditional`, `TaskStatus`, `OnAwake/OnStart/OnUpdate/OnEnd`, `SharedVariable` types, `BehaviorTree.SetVariableValue/SendEvent/EnableBehavior/DisableBehavior`). **Behavior Designer Pro** (2.x, `Opsive.BehaviorDesigner.Runtime`, DOTS-based) has a different API: if the project uses Pro, write a project module (`docs/conventions/ai.md`) from its package source instead of using this one.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| enemy state machine class with states for chase/attack/flee | a behaviour tree asset + custom `Action`/`Conditional` tasks that call the enemy's components |
| `[SerializeField] private float _range;` in a task | `public SharedFloat Range` (or `public float Range` if not shared) |
| `Update()` polling AI decisions | tree tick; decisions in `OnUpdate` of tasks |
| gameplay code calling enemy AI methods directly | `SetVariableValue` / `SendEvent` on the `BehaviorTree` |

## Detect

- `Assets/Behavior Designer` (or `Assets/Opsive/Behavior Designer`) folder; `using BehaviorDesigner.Runtime;` in game code; `BehaviorTree` components on prefabs.
- `using Opsive.BehaviorDesigner.Runtime` means Behavior Designer **Pro**: see the note above.
- `com.unity.behavior` in `Packages/manifest.json` is Unity's own Behavior package, not this module: write a project module.
