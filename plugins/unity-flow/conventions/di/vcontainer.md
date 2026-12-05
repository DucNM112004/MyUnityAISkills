---
summary: VContainer — LifetimeScope composition roots, constructor injection for plain C# services, method injection for MonoBehaviours.
---

## Rules

- [ ] Each scope has one `LifetimeScope` subclass (`RootLifetimeScope` on a project-wide prefab, one per scene or feature as needed) whose `Configure` is the only place types are registered.
- [ ] Plain C# services: constructor injection, registered with an explicit `Lifetime` (`Singleton`, `Scoped`, `Transient`). Register against interfaces only when there are two implementations or a test fake (`.As<IFoo>()` / `.AsImplementedInterfaces()`).
- [ ] MonoBehaviours get dependencies through one `[Inject] public void Construct(...)` method, never `[Inject]` fields; they are registered with `RegisterComponent` / `RegisterComponentInHierarchy` or created with `IObjectResolver.Instantiate(prefab)` so injection runs.
- [ ] Per-frame and startup logic in services uses VContainer entry points (`IStartable`, `ITickable`, `IAsyncStartable`, `IDisposable`) registered with `RegisterEntryPoint<T>()`, not a MonoBehaviour that only forwards `Update`.
- [ ] No `FindObjectOfType` / static `Instance` singletons for anything the container can provide. Do not inject `IObjectResolver` into gameplay classes (service locator); inject what they need.
- [ ] Data stays in ScriptableObjects: register SO assets with `RegisterInstance(_settings)` from serialized fields on the scope.
- [ ] Tests construct services directly with fakes; do not build a container in unit tests.

## Patterns

```csharp
using VContainer;
using VContainer.Unity;
using UnityEngine;

namespace MyGame.Bootstrap
{
    public sealed class GameLifetimeScope : LifetimeScope
    {
        [SerializeField] private GameSettings _settings;
        [SerializeField] private HudView _hud;

        protected override void Configure(IContainerBuilder builder)
        {
            builder.RegisterInstance(_settings);
            builder.Register<ScoreService>(Lifetime.Singleton);
            builder.Register<SaveService>(Lifetime.Singleton).AsImplementedInterfaces();
            builder.RegisterComponent(_hud);
            builder.RegisterEntryPoint<MatchLoop>();
        }
    }

    public sealed class MatchLoop : IStartable, ITickable
    {
        private readonly ScoreService _score;
        private readonly HudView _hud;

        public MatchLoop(ScoreService score, HudView hud)
        {
            _score = score;
            _hud = hud;
        }

        public void Start()
        {
            _hud.ShowScore(_score.Current);
        }

        public void Tick()
        {
            // per-frame match logic
        }
    }

    public sealed class HudView : MonoBehaviour
    {
        private ScoreService _score;

        [Inject]
        public void Construct(ScoreService score)
        {
            _score = score;
        }

        public void ShowScore(int value)
        {
            // update UI
        }
    }
}
```

`[UNVERIFIED]` VContainer is not in the reference project; names above follow VContainer 1.x documentation (`LifetimeScope.Configure`, `IContainerBuilder.Register/RegisterInstance/RegisterComponent/RegisterEntryPoint`, `IStartable`, `ITickable`, `[Inject]`). Check the installed package source before relying on an overload.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `[SerializeField] private ScoreService _score;` on a MonoBehaviour for a plain C# service | `[Inject] public void Construct(ScoreService score)` |
| `new ScoreService(...)` inside gameplay code | register in the scope's `Configure`, take it as a constructor parameter |
| `Instantiate(prefab)` for a prefab whose components need services | `_resolver.Instantiate(prefab)` in a factory that receives `IObjectResolver` |
| a MonoBehaviour manager whose `Update` drives a plain class | `RegisterEntryPoint<T>()` with `ITickable` |
| `FindObjectOfType<T>()` / `T.Instance` | constructor or `Construct` parameter |

## Detect

- `jp.hadashikick.vcontainer` in `Packages/manifest.json` (git URL `hadashiA/VContainer`) or `Assets/VContainer`.
- `using VContainer;`, classes deriving from `LifetimeScope`, `[Inject]` methods.
