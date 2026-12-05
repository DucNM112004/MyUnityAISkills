---
summary: NUnit EditMode/PlayMode tests in per-feature test assemblies; runnable from the command line (`/unity-flow:check`).
rules_target: tests
---

## Rules

- [ ] Every Gherkin scenario in the spec has a test; name `Method_Condition_Result`; scenario title in a comment above it.
- [ ] EditMode by default (plain C# logic); PlayMode only for lifecycle, physics, scenes. EditMode asmdef is Editor-only; PlayMode asmdef targets all platforms.
- [ ] Fresh state per test (`[SetUp]`); destroy created objects/ScriptableObjects in `[TearDown]`.
- [ ] No real network, time or randomness: inject fakes. Floats compared with a tolerance.

## Patterns

See the `unity-testing` skill (examples and the command-line runner) and `references/feature-module.md` for asmdefs.

## Translate

Nothing to translate.

## Detect

- `*.Tests*.asmdef` files referencing `UnityEngine.TestRunner`.
