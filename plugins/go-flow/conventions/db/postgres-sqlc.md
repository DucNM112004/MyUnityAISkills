---
summary: PostgreSQL with sqlc-generated queries over pgx.
---

## Rules

- [ ] SQL lives in `internal/store/postgres/queries/*.sql`; run `sqlc generate` after editing; never edit generated files.
- [ ] Domain packages never import sqlc/pgx types; the store converts.
- [ ] Money/inventory writes are transactional and idempotent (see `references/persistence.md`).

## Patterns

`go-server` → `references/persistence.md`.

## Translate

Nothing to translate.

## Detect

- `sqlc.yaml`/`sqlc.json` in the repo; `github.com/jackc/pgx/v5` in `go.mod`.
