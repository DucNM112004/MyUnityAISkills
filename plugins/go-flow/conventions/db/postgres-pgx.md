---
summary: PostgreSQL with hand-written pgx queries.
---

## Rules

- [ ] Queries use `$1` placeholders only; never build SQL with string formatting.
- [ ] Scan into store-local row structs, convert to domain types; domain packages never import pgx.
- [ ] Money/inventory writes are transactional and idempotent (see `references/persistence.md`).

## Patterns

`go-server` → `references/persistence.md` (the transaction example is pgx).

## Translate

| go-flow examples show | Write instead |
|---|---|
| `sqlc generate` step | hand-written query in the store method |

## Detect

- `github.com/jackc/pgx/v5` in `go.mod`, no sqlc config.
