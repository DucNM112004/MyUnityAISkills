---
summary: No database yet (in-memory or external services only).
---

## Rules

- [ ] State that must survive a restart needs a persistence decision (ADR) before it ships.

## Patterns

In-memory stores behind the domain `Store` interface, so a database can be added later without touching services.

## Translate

| go-flow examples show | Write instead |
|---|---|
| Postgres store + migration | in-memory store implementing the same interface |

## Detect

- No database driver in `go.mod`.
