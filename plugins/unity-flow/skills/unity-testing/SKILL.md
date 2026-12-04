---
name: unity-testing
description: Write and run Unity tests — NUnit EditMode tests for plain C# logic and ScriptableObjects, PlayMode tests for lifecycle/physics/scenes, Gherkin scenario mapping, and running the suite from the command line in batch mode. Use when writing tests for a Unity feature, adding coverage, or when a TDD loop needs to run Unity tests.
---

# Unity Testing

Use with the `tdd` skill (method) — this skill is the Unity mechanics. Rules: `.claude/rules/unity-tests.md`.

## EditMode first

Most tests should be EditMode tests against plain C# classes (see `unity-architecture`). They run in milliseconds and need no scene.

```csharp
using NUnit.Framework;

namespace MyGame.Movement.Tests
{
    public sealed class JumpControllerTests
    {
        private FakeClock _clock;
        private JumpController _jump;

        [SetUp]
        public void SetUp()
        {
            _clock = new FakeClock();
            _jump = new JumpController(_clock, maxJumps: 2, coyoteTime: 0.1f);
        }

        // Scenario: Player double-jumps
        [Test]
        public void TryJump_SecondTimeWhileAirborne_Succeeds()
        {
            _jump.SetGrounded(true);
            _jump.TryJump();
            _jump.SetGrounded(false);

            Assert.IsTrue(_jump.TryJump());
        }

        // Scenario: Coyote time
        [Test]
        public void TryJump_JustAfterLeavingLedge_CountsAsGrounded()
        {
            _jump.SetGrounded(true);
            _jump.SetGrounded(false);
            _clock.Now += 0.05f;

            Assert.IsTrue(_jump.TryJump());
            Assert.AreEqual(1, _jump.JumpsRemaining);
        }
    }
}
```

Gherkin → test: Given = arrange, When = one act, Then = assert. Put the scenario title in a comment above the test so `/flow-core:review` can match them.

## PlayMode when you must

Use PlayMode for `Awake`/`Start` order, physics, coroutines/Awaitables, scene loading and prefab wiring.

```csharp
using System.Collections;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.TestTools;

namespace MyGame.Movement.Tests
{
    public sealed class PlayerJumpPlayModeTests
    {
        private GameObject _ground;
        private GameObject _player;

        [SetUp]
        public void SetUp()
        {
            _ground = GameObject.CreatePrimitive(PrimitiveType.Cube);
            _ground.transform.localScale = new Vector3(10f, 1f, 10f);

            _player = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            _player.transform.position = new Vector3(0f, 1.6f, 0f);
            _player.AddComponent<Rigidbody>();
            _player.AddComponent<PlayerJump>();   // its Awake builds JumpController
        }

        [TearDown]
        public void TearDown()
        {
            Object.Destroy(_player);
            Object.Destroy(_ground);
        }

        [UnityTest]
        public IEnumerator Jump_WhenGrounded_MovesUp()
        {
            for (var i = 0; i < 10; i++) yield return new WaitForFixedUpdate();   // settle
            var startY = _player.transform.position.y;

            _player.GetComponent<PlayerJump>().Jump();
            for (var i = 0; i < 5; i++) yield return new WaitForFixedUpdate();

            Assert.Greater(_player.transform.position.y, startY);
        }
    }
}
```

- Wait in frames / fixed steps, not real seconds.
- In PlayMode use `Object.Destroy`; `DestroyImmediate` is for EditMode.
- `[UnityTest]` can also return `IEnumerator` that awaits an `Awaitable` by polling `IsCompleted`, or use `async Awaitable` test methods if your Test Framework version supports them (`[UNVERIFIED]`: check `com.unity.test-framework` version).
- Use `LogAssert.Expect(LogType.Error, ...)` when a test intentionally triggers an error log; unexpected error logs fail the test.

## Running tests from Claude (batch mode)

If `unity.editor_path` is set in `docs/ProjectConfig.yaml` and **the project is not open in the Editor** (Unity locks a project to one instance):

```powershell
& "<editor_path>" -batchmode -projectPath . -runTests -testPlatform EditMode -testResults TestResults/editmode.xml -logFile TestResults/editmode.log
```

- `-testPlatform PlayMode` for PlayMode tests. Add `-testFilter "MyGame.Movement"` to narrow.
- Exit code 0 = all passed, 2 = some failed, other = run failed (read the log).
- Results are NUnit XML: report failing test names and messages from it. Add `TestResults/` to `.gitignore`.
- First run imports the whole project and can take minutes: run it in the background.

If the project is open (the usual case while working), ask the user to run **Window → General → Test Runner → Run All** and paste the failures. Never claim tests pass without a result.

## Test assemblies

See `unity-architecture` → `references/feature-module.md` for EditMode/PlayMode asmdef templates. Tests reference the feature assembly by name; never make production code `public` only for tests. If needed, add `[assembly: InternalsVisibleTo("MyGame.Feature.Tests.EditMode")]` in the feature assembly.
