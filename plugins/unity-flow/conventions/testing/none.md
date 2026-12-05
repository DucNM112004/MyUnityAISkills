---
summary: No automated Unity tests; verification by compiling in the Editor and play-test checklists.
rules_target: tests
---

## Rules

- [ ] Every scenario in the spec has a play-test checklist line: steps, expected result, what to look at.
- [ ] Claude states clearly that behaviour is unverified until the user has compiled and play-tested.
- [ ] Pure logic still goes into plain classes, so tests can be added later without refactoring.

## Patterns

```markdown
## Play-test checklist
- [ ] Start a Normal run, kill 10 enemies quickly → combo counter shows 10, resets after 2 s idle
```

## Translate

| Flow skill examples show | Write instead |
|---|---|
| "Red: write the failing test" | Write the play-test checklist line first, then the code |
| "Run tests" | Ask the user to compile and run the checklist; record the result |

## Detect

- No test assemblies and no tests in game code.
