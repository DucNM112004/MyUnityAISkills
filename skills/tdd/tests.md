# Good and Bad Tests

## Good: behaviour through the public interface

**C# (NUnit)**

```csharp
[Test]
public void TakeDamage_MoreThanCurrentHealth_ClampsToZeroAndDies()
{
    var health = new Health(max: 100);
    var died = false;
    health.Died += () => died = true;

    health.TakeDamage(150);

    Assert.AreEqual(0, health.Current);
    Assert.IsTrue(died);
}
```

**Go (table-driven)**

```go
func TestWallet_Spend(t *testing.T) {
    tests := []struct {
        name    string
        balance int64
        spend   int64
        want    int64
        wantErr error
    }{
        {"enough funds", 100, 30, 70, nil},
        {"exact balance", 100, 100, 0, nil},
        {"insufficient", 10, 30, 10, ErrInsufficientFunds},
    }
    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            w := NewWallet(tt.balance)
            err := w.Spend(tt.spend)
            if !errors.Is(err, tt.wantErr) {
                t.Fatalf("err = %v, want %v", err, tt.wantErr)
            }
            if got := w.Balance(); got != tt.want {
                t.Fatalf("balance = %d, want %d", got, tt.want)
            }
        })
    }
}
```

Characteristics: tests what callers care about, uses only the public API, survives internal refactors, name describes WHAT not HOW, one logical assertion per test (several `Assert`s about one outcome is fine).

## Bad: implementation details

```csharp
// BAD: asserts on an internal collaborator call
[Test]
public void TakeDamage_CallsHealthBarUpdate()
{
    var bar = new FakeHealthBar();
    var health = new Health(100, bar);
    health.TakeDamage(10);
    Assert.AreEqual(1, bar.UpdateCallCount);   // breaks if we batch UI updates
}
```

Red flags: mocking your own classes, testing private methods (or making them `internal` just to test), asserting call counts/order, the test breaking on a pure refactor.

```go
// BAD: bypasses the interface and checks the DB row
func TestCreatePlayer_InsertsRow(t *testing.T) {
    svc.CreatePlayer(ctx, "alice")
    row := db.QueryRow("SELECT name FROM players WHERE name = ?", "alice")
    // ...
}

// GOOD: verifies through the interface
func TestCreatePlayer_IsRetrievable(t *testing.T) {
    p, _ := svc.CreatePlayer(ctx, "alice")
    got, _ := svc.GetPlayer(ctx, p.ID)
    if got.Name != "alice" { t.Fatalf("name = %q", got.Name) }
}
```

## Bad: tautological

```csharp
// BAD: expected value recomputed the same way the code does it
Assert.AreEqual(baseDamage * critMultiplier, calc.Damage(baseDamage, isCrit: true));

// GOOD: an independent, known literal from the spec
Assert.AreEqual(25, calc.Damage(10, isCrit: true));   // spec: crit = x2.5
```

## Floats and time

- Compare floats with a tolerance (`Assert.AreEqual(expected, actual, 0.001f)`), never exact equality.
- Inject time instead of reading the engine clock / `time.Now()` inside logic, so tests are deterministic (see mocking.md).
