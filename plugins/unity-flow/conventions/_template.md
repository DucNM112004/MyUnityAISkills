---
summary: One line saying what this option is.
# rules_target: tests   ← only for testing-axis modules whose rules apply to test files
---

<!-- Copy to plugins/unity-flow/conventions/<axis>/<option>.md (shared option)
     or to <project>/docs/conventions/<axis>.md (project-only override), fill in, then run /flow-core:configure.
     Optional lint rules: same name with .lint.json (see _base.lint.json for the format). -->

## Rules

- [ ] Checklist items reviewers and Claude must follow. Short, checkable.

## Patterns

Code Claude must use for this option (the canonical way to write a component, an event, a test…).

## Translate

| Flow skill examples show | Write instead |
|---|---|
| `Awaitable` | … |

## Detect

Signals that an existing codebase uses this option (used by `/unity-flow:setup` adopt mode), e.g. grep patterns and file counts.
