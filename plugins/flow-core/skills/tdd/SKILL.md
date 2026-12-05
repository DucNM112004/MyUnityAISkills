---
name: tdd
description: Test-driven development in vertical red-green slices. Use when building features or fixing bugs test-first, when the user mentions "red-green-refactor" or TDD, or when a /feature loop reaches implementation. Works for Unity C# (NUnit) and Go (testing package).
---

# Test-Driven Development

TDD is the red → green loop. This skill makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Consult every section before and during the loop, not after.

Read `docs/GLOSSARY.md` (if it exists) so test names match the project's domain language, and respect ADRs in `docs/adr/` for the area you touch.

**Project conventions win.** If `.claude/flow/conventions.md` exists, its `testing` section decides where tests live, which seams are testable and what replaces a test when none is possible (e.g. a play-test checklist line written *before* the code). Red-before-green still applies to that check.

## What a good test is

Tests verify behaviour through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification ("player cannot double-jump after landing") and survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for C# and Go examples and [mocking.md](mocking.md) for when to fake things.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behaviour without reaching inside.

**Test only at pre-agreed seams.** The feature spec (`docs/features/<name>.md`) lists them. If it does not, propose seams and confirm with the user before writing any test. Give each a one-line note on what it catches and what it misses.

Typical seams:

| Stack | Prefer | Use sparingly |
|---|---|---|
| Unity | Plain C# logic classes (EditMode `[Test]`), ScriptableObject event channels, public MonoBehaviour methods | PlayMode `[UnityTest]` for lifecycle, physics, scene loading |
| Go | Exported package functions/types, HTTP handlers via `httptest`, a service interface with a fake store | Real DB in integration tests behind a build tag |

Design for seams: in Unity, keep rules in plain C# classes that MonoBehaviours call, so most tests are fast EditMode tests.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel. The tell: the test breaks on refactor while behaviour is unchanged.
- **Tautological**: the expected value is computed the way the code computes it, so it passes by construction. Expected values come from an independent source: a literal, a worked example, the spec.
- **Horizontal slicing**: all tests first, then all code. Work in **vertical slices**: one test → one minimal implementation → repeat, each a tracer bullet informed by the last cycle.

## Rules of the loop

- **Red before green.** Write the failing test, run it, see it fail for the right reason. Then write only enough code to pass.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Run the tests yourself when you can.** Go: `go test ./...`. Unity: see the `unity-testing` skill (`unity-cli.js test` in the open Editor) or ask the user to run the Test Runner and paste the result. Never claim green without a result.
- **Refactoring is not part of the loop.** It belongs to `/flow-core:review`.
