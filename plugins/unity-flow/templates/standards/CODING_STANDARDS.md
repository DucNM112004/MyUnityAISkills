# C# Coding Standards (Unity)

> Stack-specific code rules (architecture, async, naming, logging…) come from `.claude/flow/conventions.md` and win over this file. This file covers formatting and general shape for projects that chose the default conventions.

The checklist version is the generated `.claude/rules/unity-conventions.md`. This file explains the shape of the code.

## Formatting

- 4 spaces, no tabs. Allman braces (opening brace on its own line), matching Unity's own C# style. Soft line limit 120.
- One top-level type per file; file name = type name.
- `var` when the type is obvious from the right-hand side.
- File-scoped namespaces are not supported by every Unity version we target: use block namespaces.

## Class member order

1. Nested types
2. Constants and static fields
3. `[SerializeField] private` fields (grouped with `[Header]`)
4. Private fields
5. Events
6. Properties
7. Unity messages in lifecycle order: `Awake`, `OnEnable`, `Start`, `Update`, `FixedUpdate`, `LateUpdate`, `OnDisable`, `OnDestroy`
8. Public methods
9. Private methods

## Thin MonoBehaviour, plain C# core

```csharp
// Plain C#: all the rules, tested in EditMode
public sealed class Health
{
    public event Action Died;
    public event Action<int> Changed;

    public int Current { get; private set; }
    public int Max { get; }
    public bool IsDead => Current == 0;

    public Health(int max) { Max = max; Current = max; }

    public void TakeDamage(int amount)
    {
        if (IsDead || amount <= 0) return;
        Current = Math.Max(0, Current - amount);
        Changed?.Invoke(Current);
        if (IsDead) Died?.Invoke();
    }
}

// MonoBehaviour: wiring only
public sealed class PlayerHealth : MonoBehaviour
{
    [SerializeField] private HealthConfig _config;
    [SerializeField] private IntEventChannel _healthChanged;

    private Health _health;

    private void Awake()
    {
        _health = new Health(_config.MaxHealth);
    }

    private void OnEnable() => _health.Changed += _healthChanged.Raise;
    private void OnDisable() => _health.Changed -= _healthChanged.Raise;

    public void TakeDamage(int amount) => _health.TakeDamage(amount);
}
```

## Async

- Unity 6: `async Awaitable` / `Awaitable<T>` (or `UniTask` when `conventions.async: unitask`), same rules.
- Every async method takes a `CancellationToken` as its last parameter.
- MonoBehaviours pass `destroyCancellationToken`; long-lived services own a `CancellationTokenSource` and cancel it on dispose.
- Catch `OperationCanceledException` at the top-level `async void` entry point only.
- Remember `Awaitable.WaitForSecondsAsync` uses **scaled** time; when `Time.timeScale` may be 0 (pause, hitstop), wait on unscaled time instead.

## Null safety

- Unity objects override `==`; use `if (obj == null)` / `if (obj)` for them, never `?.` or `??`.
- Validate required `[SerializeField]` references in `Awake` or `OnValidate` and log a clear `GameDebug.LogError`.

## Comments

- `/// <summary>` on public APIs of shared code (Core, services). Not on every private method.
- Comments say *why*. Delete commented-out code.
