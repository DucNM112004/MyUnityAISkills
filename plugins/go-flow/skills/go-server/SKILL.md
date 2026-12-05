---
name: go-server
description: How this team builds Go game servers — project layout, domain/service/store packages, net/http handlers and middleware, config, slog logging, graceful shutdown, Postgres persistence with transactions and idempotency, WebSocket sessions, testing and debugging/profiling. Use when writing or changing any Go server code, endpoints, persistence, real-time sessions, or when diagnosing a Go server bug or performance problem.
---

# Go Server

Read `.claude/flow/conventions.md` (the project's compiled router/db/realtime/contract choices; it overrides the examples here), `docs/ProjectConfig.yaml` and `docs/standards/CODING_STANDARDS.md` first. Check the Go version in `go.mod` before using newer standard-library features.

## Shape

```
cmd/server/main.go  → wires: config → logger → stores → services → httpapi → http.Server
internal/<domain>/   → types, rules, errors, Store interface, Service (no HTTP, no SQL)
internal/store/...   → implementations of domain Store interfaces
internal/httpapi/    → routing, middleware, decode/validate/encode, error mapping
contracts/           → the API contract this server owns
```

Dependencies point inward to the domain. Tests for rules hit the `Service` with fake stores; tests for endpoints hit handlers with `httptest`.

## Which reference to read

| Task | Read |
|---|---|
| main.go wiring, routing, handlers, middleware, validation, shutdown | [references/http.md](references/http.md) |
| Database, migrations, transactions, idempotency, caching | [references/persistence.md](references/persistence.md) |
| WebSocket sessions, rooms, broadcast, backpressure | [references/realtime.md](references/realtime.md) |
| Contract changes, error envelope, versioning | the `api-contract` skill |

## Game-server specifics

- **Authoritative server.** The client sends intents ("buy item X", "move to Y"); the server decides outcomes. Never accept client-computed results (damage dealt, currency earned) without validating them against server state and rules.
- **Economy safety.** Currency/inventory changes are transactional, idempotent (client-supplied idempotency key, stored with the result) and audited (append-only ledger table).
- **Rate limits** per player on write endpoints and real-time messages.
- **Time** comes from the server clock (injected `func() time.Time` or a `Clock` interface for tests), never from the client.
- **Versioning:** reject clients whose `X-Contract-Version` major version is unsupported with `ERR_VERSION_UNSUPPORTED`.

## Debugging and profiling (with /flow-core:debug)

- Reproduce with a test first: `go test ./internal/<pkg>/ -run TestX -count=1 -v`.
- Flaky/concurrency: `go test -race -count=200 -run TestX ./internal/<pkg>/`.
- Data races or deadlocks in a running server: build with `-race`; send `SIGQUIT` (or hit `/debug/pprof/goroutine?debug=2`) to dump goroutines.
- Performance: write a `BenchmarkX`, run `go test -bench . -benchmem -cpuprofile cpu.out`, inspect with `go tool pprof cpu.out`. For a running server, expose `net/http/pprof` on an **internal-only** port in dev/staging, never publicly.
- Logs: structured slog with `request_id` and `player_id` on every line makes a single request traceable.
- Delve (`dlv test ./internal/<pkg> -- -test.run TestX`) when a breakpoint beats logs.

## Rules

- Standard library first; new modules need a reason (big ones need an ADR).
- `ctx` first parameter for I/O, errors wrapped with `%w`, no globals, no secrets in logs.
- Every exported identifier has a doc comment; package names are short nouns.
- Keep handlers thin: decode → validate → service → map error → encode.
