---
name: tdd
description: Test-driven development in vertical red-green slices. Use when building features or fixing bugs test-first, when the user mentions "red-green-refactor" or TDD, or when /flow-core:build reaches implementation. Language-agnostic; examples in C# and Go.
---

# Test-Driven Development

TDD is the red → green loop. This skill makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Consult every section before and during the loop, not after.

Read `docs/GLOSSARY.md` (if it exists) so test names match the project's domain language, and respect ADRs in `docs/adr/` for the area you touch.

**Project rules win.** `CLAUDE.md`, `.claude/rules/`, `docs/standards/` and any project testing skill in `.claude/skills/` decide where tests live, which seams are testable and what replaces a test when none is possible (e.g. a play-test checklist line written *before* the code). Red-before-green still applies to that check.

## What a good test is

Tests verify behaviour through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification ("player cannot double-jump after landing") and survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for when to fake things.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behaviour without reaching inside.

**Test only at pre-agreed seams.** The feature spec (`docs/features/<name>.md`) lists them. If it does not, propose seams and confirm with the user before writing any test. Give each a one-line note on what it catches and what it misses.

Prefer fast seams: plain logic classes and exported functions, a service with a fake store, a handler driven in-process. Use slow seams sparingly: tests that need the engine running (lifecycle, physics, scene loading), a real database or network.

Design for seams: keep rules in plain classes with no engine or framework dependency, and let engine objects call them, so most tests are fast unit tests.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel. The tell: the test breaks on refactor while behaviour is unchanged.
- **Tautological**: the expected value is computed the way the code computes it, so it passes by construction. Expected values come from an independent source: a literal, a worked example, the spec.
- **Horizontal slicing**: all tests first, then all code. Work in **vertical slices**: one test → one minimal implementation → repeat, each a tracer bullet informed by the last cycle.

## Rules of the loop

- **Red before green.** Write the failing test, run it, see it fail for the right reason. Then write only enough code to pass.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Run the tests yourself when you can**, with `commands.test_one` / `commands.test` from `docs/ProjectConfig.yaml`. When they are empty or need a tool you can't drive (an open editor), ask the user to run them and paste the result. Never claim green without a result.
- **Refactoring is not part of the loop.** It belongs to `/flow-core:review`.
