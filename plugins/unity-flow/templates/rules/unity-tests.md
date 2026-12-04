---
paths:
  - "Assets/**/Tests/**/*.cs"
---

# Unity test rules

- One Gherkin scenario in the feature spec → at least one test. Name: `Method_Condition_ExpectedResult`.
- Default to EditMode tests on plain C# classes. PlayMode only for lifecycle, physics, coroutines/Awaitables, scene loading.
- EditMode tests live in `Tests/EditMode/` (asmdef: Editor platform only). PlayMode tests live in `Tests/PlayMode/` (asmdef: all platforms, `UNITY_INCLUDE_TESTS` define constraint).
- Fresh state per test via `[SetUp]`. No shared mutable statics between tests.
- Create ScriptableObjects with `ScriptableObject.CreateInstance<T>()` and destroy them in `[TearDown]` (`Object.DestroyImmediate` in EditMode, `Object.Destroy` + `yield return null` in PlayMode).
- Floats: `Assert.AreEqual(expected, actual, tolerance)`.
- No real network, real time or real randomness: inject fakes (`IClock`, `IRandom`, backend interfaces).
- Do not wait on real seconds in PlayMode tests (`WaitForSeconds`) when a frame count or injected clock works.
