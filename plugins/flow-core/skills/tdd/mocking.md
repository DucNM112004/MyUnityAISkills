# When to Fake

Fake at **system boundaries** only:

- Network (the game backend from Unity; third-party APIs from Go)
- Databases and caches (Go: prefer an in-memory fake of your own store interface; real DB only in tagged integration tests)
- Time and randomness
- Platform services (ads, IAP, push, file system when awkward)

Don't fake:

- Your own classes or packages
- Internal collaborators
- Unity engine types you could just create (`new GameObject()`, `ScriptableObject.CreateInstance<T>()`)

Prefer hand-written fakes over mocking libraries: they read like real implementations and don't couple tests to call order.

## Design for fakeability

**1. Inject the boundary**

```csharp
// Unity: logic takes the boundary as an interface
public interface IClock { float Now { get; } }

public sealed class Cooldown
{
    private readonly IClock _clock;
    private readonly float _duration;
    private float _readyAt;

    public Cooldown(IClock clock, float duration) { _clock = clock; _duration = duration; }
    public bool IsReady => _clock.Now >= _readyAt;
    public void Trigger() => _readyAt = _clock.Now + _duration;
}

// Test fake
private sealed class FakeClock : IClock { public float Now { get; set; } }
```

```go
// Go: accept an interface defined by the consumer
type PlayerStore interface {
    Get(ctx context.Context, id string) (Player, error)
    Save(ctx context.Context, p Player) error
}

type memStore struct{ m map[string]Player }
func (s *memStore) Get(_ context.Context, id string) (Player, error) {
    p, ok := s.m[id]
    if !ok { return Player{}, ErrNotFound }
    return p, nil
}
func (s *memStore) Save(_ context.Context, p Player) error { s.m[p.ID] = p; return nil }
```

**2. Specific operations over generic fetchers**

```csharp
// GOOD: each operation is independently fakeable
public interface IShopApi
{
    Awaitable<ShopCatalog> GetCatalog(CancellationToken ct);
    Awaitable<PurchaseResult> Buy(string itemId, CancellationToken ct);
}

// BAD: fakes need conditional logic on the path
public interface IApi { Awaitable<string> Send(string path, string body, CancellationToken ct); }
```

Specific interfaces mean each fake returns one shape, no conditional setup, and it is obvious which operations a test exercises.
