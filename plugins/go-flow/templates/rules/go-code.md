---
paths:
  - "**/*.go"
---

# Go rules

`/flow-core:review` checks the diff against this list. gofmt and go vet are enforced by the go-flow hook, so they are not listed.

## Structure
- [ ] `cmd/<binary>/main.go` only wires dependencies and starts servers. Logic lives in `internal/`.
- [ ] Packages are named by what they provide (`wallet`, `matchmaking`), not `utils`, `common`, `models`.
- [ ] Interfaces are defined by the consumer, kept small, and only where there are two implementations (real + fake) or a real seam.
- [ ] No package-level mutable variables (except `var ErrX = errors.New(...)` sentinels and compiled regexps).
- [ ] No `init()` with side effects.

## Errors
- [ ] Every error is handled or returned; no `_ = f()` on fallible calls without a comment explaining why.
- [ ] Wrap with context: `fmt.Errorf("load player %s: %w", id, err)`. Compare with `errors.Is`/`errors.As`.
- [ ] Domain errors are sentinel values or typed errors in the domain package; HTTP status / contract error code mapping happens only in the transport layer.
- [ ] No `panic` for expected failures. Recover in the HTTP middleware, not in business code.

## Context and concurrency
- [ ] `ctx context.Context` is the first parameter of anything that does I/O or may block; it is never stored in a struct.
- [ ] Every goroutine has an owner and a way to stop (context cancel or closed channel); no fire-and-forget goroutines in request paths.
- [ ] Shared state is protected (mutex or single-owner goroutine); tests run with `-race`.
- [ ] Outgoing calls (DB, HTTP, Redis) have timeouts via context.

## Security and trust
- [ ] All request input is validated (type, range, length, ownership) before use; reject unknown fields where the contract says so.
- [ ] Authorization is checked per request against the authenticated player, never trusted from the payload.
- [ ] SQL only with parameters (sqlc/pgx placeholders); never string-built queries.
- [ ] No secrets, tokens or personal data in logs.
- [ ] Money/currency/inventory changes are idempotent (idempotency key) and transactional.

## Logging and observability
- [ ] `log/slog` with structured fields (`slog.String("player_id", id)`); no `fmt.Println`/`log.Printf` in server code.
- [ ] Logger passed in (or taken from context), not a global.
- [ ] Errors logged once, at the edge that handles them; not logged and returned.

## Naming
- [ ] MixedCaps; initialisms upper-case (`playerID`, `HTTPServer`). No `Get` prefix on getters.
- [ ] Receiver names short and consistent per type (`func (w *Wallet) Spend`).
- [ ] Exported identifiers have doc comments starting with the identifier name.
