---
summary: Projects without asmdefs — EditMode tests live in an Editor folder inside Assembly-CSharp-Editor and test plain C# logic from Assembly-CSharp.
rules_target: tests
---

## Rules

- [ ] Tests live in `<code root>/Tests/Editor/<Feature>/` (any folder named `Editor` works) so they compile into Assembly-CSharp-Editor, which can see all game code.
- [ ] Test the **pure rules** (damage, stats, rewards, reward rolls with an injected seed, data parsing). Code that needs `BaseMono` lifecycle, scenes or prefabs is verified by a play-test checklist instead.
- [ ] When logic you need to test is buried in a MonoBehaviour/SO, extract it into a plain class or static method first (a small, separate refactor commit).
- [ ] No PlayMode tests in this setup (Assembly-CSharp-Editor is not a player assembly).
- [ ] Every scenario without an automated test gets a manual check line in the spec's play-test checklist.

## Patterns

```csharp
// Assets/_Root/Scripts/Tests/Editor/Combat/DamageCalculatorTests.cs
using NUnit.Framework;

namespace GodsSlayer.Tests
{
    public class DamageCalculatorTests
    {
        // Scenario: Crit doubles damage
        [Test]
        public void Calculate_WithCrit_DoublesBaseDamage()
        {
            var result = DamageCalculator.Calculate(baseDamage: 100, critMultiplier: 2f, isCrit: true);
            Assert.AreEqual(200, result);
        }
    }
}
```

**Verify once per project** `[UNVERIFIED: depends on Test Framework version]`: add a single trivial test like the one above, open Window → General → Test Runner → EditMode (or run `/unity-flow:check test editmode` with the Editor open) and confirm it is listed and passes. If `NUnit` does not resolve, the fallback is a test asmdef for **pure logic moved into its own small assembly** (record the choice in an ADR) or `testing: none`.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| Test asmdef + `Tests/EditMode` | Test file under a folder named `Editor`, no asmdef |
| PlayMode `[UnityTest]` | Play-test checklist line in the spec |
| `unity-cli.js test` / `unity-batch.js test` run command | The same live runner (`/unity-flow:check test editmode`) once the "Verify once" check above passes; otherwise ask the user to run the Test Runner |

## Detect

- No asmdefs in game code, but `com.unity.test-framework` is installed (directly or via `com.unity.feature.development`).
