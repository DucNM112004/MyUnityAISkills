# Persistence (Postgres)

## Access

- `conventions.db: postgres-sqlc` → write SQL in `internal/store/postgres/queries/*.sql`, generate typed Go with `sqlc generate`, wrap generated code in a store that implements the domain `Store` interface.
- `conventions.db: postgres-pgx` → hand-written queries with `pgxpool`, always with `$1` placeholders.
- The domain package never imports pgx/sqlc types. The store converts rows to domain types.

## Migrations

- Numbered SQL files in `migrations/` (`0003_add_wallet_ledger.up.sql` / `.down.sql`), applied by a migration tool chosen in an ADR (e.g. golang-migrate or goose; `[UNVERIFIED]` CLI flags until checked).
- One concern per migration. Never edit a migration that has run in a shared environment: add a new one.
- Destructive changes (drop column/table) go in two releases: stop using → drop later.

## Transactions

```go
func (s *WalletStore) Debit(ctx context.Context, playerID string, amount int64, key string) (int64, error) {
    tx, err := s.db.Begin(ctx)
    if err != nil {
        return 0, fmt.Errorf("begin: %w", err)
    }
    defer tx.Rollback(ctx) // no-op after Commit

    // Idempotency: same key → same result, no second debit.
    var prev int64
    err = tx.QueryRow(ctx,
        `SELECT balance_after FROM wallet_ledger WHERE player_id = $1 AND idempotency_key = $2`,
        playerID, key).Scan(&prev)
    if err == nil {
        return prev, nil
    }
    if !errors.Is(err, pgx.ErrNoRows) {
        return 0, fmt.Errorf("check idempotency: %w", err)
    }

    var balance int64
    err = tx.QueryRow(ctx,
        `UPDATE wallets SET balance = balance - $2 WHERE player_id = $1 AND balance >= $2 RETURNING balance`,
        playerID, amount).Scan(&balance)
    if errors.Is(err, pgx.ErrNoRows) {
        return 0, wallet.ErrInsufficientFunds
    }
    if err != nil {
        return 0, fmt.Errorf("debit: %w", err)
    }

    if _, err := tx.Exec(ctx,
        `INSERT INTO wallet_ledger (player_id, delta, balance_after, idempotency_key) VALUES ($1, $2, $3, $4)`,
        playerID, -amount, balance, key); err != nil {
        return 0, fmt.Errorf("ledger: %w", err)
    }
    if err := tx.Commit(ctx); err != nil {
        return 0, fmt.Errorf("commit: %w", err)
    }
    return balance, nil
}
```

- The conditional `UPDATE ... WHERE balance >= $2` makes the check-and-debit atomic: no read-then-write race.
- A unique index on `(player_id, idempotency_key)` makes concurrent duplicates fail safely.
- Keep transactions short; no network calls inside them.

## Testing stores

- Domain/service tests use an in-memory fake that implements the same interface and the same rules (including idempotency) so behaviour matches.
- Store tests run against a real Postgres under `//go:build integration`, each test in its own transaction or schema, cleaned up with `t.Cleanup`.

## Caching (if `go.cache: redis`)

Cache reads, never the source of truth for currency or inventory. Every cache entry has a TTL; invalidate on write in the same code path that writes the DB.
