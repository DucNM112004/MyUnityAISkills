---
summary: The in-house Dacodelaac framework — BaseMono/BaseSO lifecycle hooks, Ticker instead of Update, BaseEvent/BaseVariable ScriptableObject events and variables, Pools, launchers, GameData persistence (Odin-based).
---

## Rules

- [ ] Components derive from `Dacodelaac.Core.BaseMono`; managers and data assets from `BaseSO`. Plain C# classes are still preferred for pure rules (testable, no lifecycle).
- [ ] Never declare `OnEnable`, `OnDisable`, `Update`, `FixedUpdate` or `LateUpdate` in a `BaseMono`/`BaseSO` subclass. Override the hooks instead: `BindVariable`, `ListenEvents`, `DoEnable` / `DoDisable`, `StopListenEvents`, `UnbindVariable`; always call `base.` first.
- [ ] Per-frame work overrides `EarlyTick`/`Tick`/`LateTick`/`FixedTick` and is opted in with the matching inspector bool (`tick`, `fixedTick`…) plus an assigned `ticker`. Tell the user which bool to tick on which prefab/asset.
- [ ] One-time setup goes in `Initialize()` (called by the scene launcher, or on Start when `initOnStart` is set), not in `Awake`/`Start`.
- [ ] Events: raise `BaseEvent`/`BaseEvent<T>` assets; listen by implementing `IEventListener` / `IEventListener<T>` and calling `evt.AddListener(this)` in `ListenEvents`, `evt.RemoveListener(this)` in `StopListenEvents`. Inspector wiring via `*EventListener` components is also used; check how the feature you touch does it.
- [ ] State shared across systems uses `BaseVariable<T>` assets. `isSavable` variables persist through `GameData` keyed by the asset `Id`: never rename or duplicate such assets casually (it changes or duplicates save keys). Use `SetValueWithoutNotify` for silent resync.
- [ ] Persistence goes through `GameData.Get/Set` (or `IDataPersistent`), keyed by `Id` plus a suffix (`$"{Id}_vip_level"`); never `PlayerPrefs` directly.
- [ ] Spawn and despawn through `pools.Spawn(...)` / `pools.Despawn(...)`, never `Instantiate`/`Destroy` for gameplay objects.
- [ ] SO managers that must react to events across scenes are listed in the scene's `BaseSOListenerLauncher` (tell the user to add new ones).
- [ ] Assets that derive `BaseMono`/`BaseSO` get their `Id` from `ResetId` (snake_case of the asset name).

## Patterns

**Component with events and tick**

```csharp
namespace GodsSlayer
{
    using Dacodelaac.Core;
    using Dacodelaac.Events;
    using UnityEngine;

    public class ComboCounter : BaseMono, IEventListener<float>
    {
        [SerializeField] private FloatEvent damageDealt;      // event asset
        [SerializeField] private ComboConfig config;          // SO data

        private int _combo;
        private float _lastHitTime;

        public override void Initialize()
        {
            base.Initialize();
            _combo = 0;
        }

        public override void ListenEvents()
        {
            base.ListenEvents();
            damageDealt.AddListener(this);
        }

        public override void StopListenEvents()
        {
            base.StopListenEvents();
            damageDealt.RemoveListener(this);
        }

        public void OnEventRaised(float damage)
        {
            _combo++;
            _lastHitTime = Time.time;
        }

        // Runs only with the "tick" bool enabled on this component and a Ticker assigned.
        public override void Tick()
        {
            if (_combo > 0 && Time.time - _lastHitTime > config.ResetSeconds) _combo = 0;
        }
    }
}
```

**Manager as BaseSO with persistence**

```csharp
[CreateAssetMenu(fileName = "Manager_Combo", menuName = "Data/Combo/Manager")]
public class ComboManager : BaseSO
{
    public int BestCombo
    {
        get => GameData.Get($"{Id}_best_combo", 0);
        set => GameData.Set($"{Id}_best_combo", value);
    }
}
```

**State machine:** use `Dacodelaac.FiniteStateMachine.State` (a `BaseMono`) with `OnStateEnter/OnStateUpdate/OnStateExit` and `ChangeState<T>()`, not the flow skills' `StateMachine` class.

**Pure rules:** keep calculations (damage, stats, rewards) in plain C# classes or static methods that `BaseMono`/`BaseSO` call. Those are the testable seams.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `: MonoBehaviour` | `: BaseMono` |
| `: ScriptableObject` manager/data | `: BaseSO` |
| `Awake`/`Start` setup | `Initialize()` (+ tell the user who calls it) |
| `OnEnable` subscribe / `OnDisable` unsubscribe | `ListenEvents` / `StopListenEvents` |
| `void Update()` | `override void Tick()` + enable `tick` on the component |
| `EventChannel<T>` with `event Action<T>` | `BaseEvent<T>` asset + `IEventListener<T>` |
| ScriptableObject runtime value | `BaseVariable<T>` (`IntegerVariable`, `FloatVariable`, `BooleanVariable`…; check `Dacodelaac/Scripts/Variables` before adding a type) |
| `ObjectPool<T>` / `Instantiate` | `pools.Spawn` / `pools.Despawn` |
| `PlayerPrefs` / custom save | `GameData.Get/Set` keyed by `Id` |
| flow `StateMachine` / `FlowStateMachine` | `Dacodelaac.FiniteStateMachine.State` / `StateMachine`, scene flow via launchers |

## Detect

- `Assets/**/Dacodelaac/Scripts/Core/BaseMono.cs` exists.
- Many classes `: BaseMono` / `: BaseSO`; overrides of `ListenEvents`, `Tick`, `Initialize`.
- `BaseEvent`, `BaseVariable<`, `GameData.Get` usages; `Ticker` asset.
