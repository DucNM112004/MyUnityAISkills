# ScriptableObject Patterns

## 1. Data container (config)

```csharp
using UnityEngine;

namespace MyGame.Combat
{
    [CreateAssetMenu(fileName = "WeaponData", menuName = "MyGame/Combat/Weapon Data")]
    public sealed class WeaponData : ScriptableObject
    {
        [Header("Combat")]
        [SerializeField, Min(0f)] private float _damage = 10f;
        [SerializeField, Min(0.01f)] private float _fireInterval = 0.5f;

        [Header("Ammo")]
        [SerializeField, Min(1)] private int _maxAmmo = 30;

        [Header("Feel")]
        [SerializeField] private FeelProfile _hitFeel;
        [SerializeField] private AudioClip _fireSound;

        public float Damage => _damage;
        public float FireInterval => _fireInterval;
        public int MaxAmmo => _maxAmmo;
        public FeelProfile HitFeel => _hitFeel;
        public AudioClip FireSound => _fireSound;
    }
}
```

- Treat data assets as **read-only at runtime**. Changes made in Play Mode persist in the Editor (they don't in builds), so runtime state goes into plain C# objects, not into the asset.
- Use `[Min]`, `[Range]` and `OnValidate` to keep designers inside valid values.
- Pass the asset (or the values) into the plain C# core's constructor.

## 2. Event channels

```csharp
using System;
using UnityEngine;

namespace MyGame.Core.Events
{
    [CreateAssetMenu(fileName = "VoidEventChannel", menuName = "MyGame/Events/Void Event Channel")]
    public sealed class VoidEventChannel : ScriptableObject
    {
        public event Action Raised;
        public void Raise() => Raised?.Invoke();
    }

    public abstract class EventChannel<T> : ScriptableObject
    {
        public event Action<T> Raised;
        public void Raise(T value) => Raised?.Invoke(value);
    }

    [CreateAssetMenu(fileName = "IntEventChannel", menuName = "MyGame/Events/Int Event Channel")]
    public sealed class IntEventChannel : EventChannel<int> { }

    [CreateAssetMenu(fileName = "FloatEventChannel", menuName = "MyGame/Events/Float Event Channel")]
    public sealed class FloatEventChannel : EventChannel<float> { }
}
```

Each concrete channel goes in its own file (file name = class name). Usage:

```csharp
// Publisher
[SerializeField] private IntEventChannel _scoreChanged;
_scoreChanged.Raise(newScore);

// Subscriber
[SerializeField] private IntEventChannel _scoreChanged;
private void OnEnable() => _scoreChanged.Raised += HandleScoreChanged;
private void OnDisable() => _scoreChanged.Raised -= HandleScoreChanged;
```

Rules:
- Every `+=` in `OnEnable` has a `-=` in `OnDisable`.
- C# `event Action<T>` over `UnityEvent`: no boxing, no serialized listener surprises. Use `UnityEvent` only when designers must wire responses in the Inspector.
- Name assets by what happened: `PlayerDiedChannel`, `ScoreChangedChannel`.
- With **Enter Play Mode Options → domain reload disabled**, subscribers that never unsubscribe survive between play sessions. Unsubscribing in `OnDisable` prevents that.

## 3. Runtime sets (live object tracking without Find)

```csharp
using System.Collections.Generic;
using UnityEngine;

namespace MyGame.Core
{
    public abstract class RuntimeSet<T> : ScriptableObject
    {
        private readonly List<T> _items = new();

        public IReadOnlyList<T> Items => _items;
        public int Count => _items.Count;

        public void Add(T item)
        {
            if (!_items.Contains(item)) _items.Add(item);
        }

        public void Remove(T item) => _items.Remove(item);

        // Clears when the asset unloads (exiting Play Mode with domain reload,
        // or the last reference going away in a build).
        private void OnDisable() => _items.Clear();
    }
}

// Concrete set (own file): Unity cannot create assets of an open generic type.
[CreateAssetMenu(fileName = "EnemySet", menuName = "MyGame/Sets/Enemy Set")]
public sealed class EnemySet : RuntimeSet<Enemy> { }

// Self-registration
public sealed class Enemy : MonoBehaviour
{
    [SerializeField] private EnemySet _activeEnemies;

    private void OnEnable() => _activeEnemies.Add(this);
    private void OnDisable() => _activeEnemies.Remove(this);
}
```

When iterating a set while items may remove themselves, iterate backwards by index.

## Testing SOs

```csharp
[Test]
public void Raise_WithSubscriber_DeliversValue()
{
    var channel = ScriptableObject.CreateInstance<IntEventChannel>();
    var received = -1;
    channel.Raised += v => received = v;

    channel.Raise(42);

    Assert.AreEqual(42, received);
    Object.DestroyImmediate(channel);
}
```
