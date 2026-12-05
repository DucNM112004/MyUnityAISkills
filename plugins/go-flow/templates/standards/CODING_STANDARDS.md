# Go Coding Standards

Baseline: [Effective Go](https://go.dev/doc/effective_go), [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments) and the Google Go Style Guide. This file records our choices; the checklist is the generated `.claude/rules/go-conventions.md`.

## Layout

```
.
├── cmd/server/main.go          # wiring only: config → logger → db → services → http server
├── internal/
│   ├── config/                 # env loading + validation
│   ├── httpapi/                # handlers, middleware, error mapping, request/response DTOs
│   ├── realtime/               # websocket sessions (if used)
│   ├── <domain>/               # e.g. wallet/, player/, match/: types, rules, service, store interface
│   └── store/postgres/         # DB implementations of domain store interfaces (sqlc output lives here)
├── contracts/                  # the client–server contract (OpenAPI or .proto) + example payloads
├── migrations/                 # numbered SQL migrations
├── docs/                       # ProjectConfig, standards, features, adr, sessions
└── go.mod
```

Dependencies point inward: `httpapi` → domain ← `store/postgres`. The domain package knows nothing about HTTP or SQL.

## A domain package

```go
package wallet

var (
    ErrInsufficientFunds = errors.New("insufficient funds")
    ErrInvalidAmount     = errors.New("invalid amount")
)

// Store is what the wallet service needs from persistence.
type Store interface {
    Balance(ctx context.Context, playerID string) (int64, error)
    Debit(ctx context.Context, playerID string, amount int64, idempotencyKey string) (int64, error)
}

// Service applies wallet rules.
type Service struct {
    store Store
}

func NewService(store Store) *Service { return &Service{store: store} }

// Spend debits amount if the player can afford it and returns the new balance.
func (s *Service) Spend(ctx context.Context, playerID string, amount int64, key string) (int64, error) {
    if amount <= 0 {
        return 0, fmt.Errorf("spend %d: %w", amount, ErrInvalidAmount)
    }
    bal, err := s.store.Balance(ctx, playerID)
    if err != nil {
        return 0, fmt.Errorf("read balance: %w", err)
    }
    if bal < amount {
        return bal, ErrInsufficientFunds
    }
    return s.store.Debit(ctx, playerID, amount, key)
}
```

(The real check-and-debit must be atomic in the store: a conditional `UPDATE ... WHERE balance >= $2` in one transaction. The service-level check is for a clear error, not for safety.)

## Errors at the edge

The HTTP layer maps domain errors to the contract's error envelope in one place:

```go
func writeError(w http.ResponseWriter, r *http.Request, log *slog.Logger, err error) {
    status, code := http.StatusInternalServerError, "ERR_INTERNAL"
    switch {
    case errors.Is(err, wallet.ErrInsufficientFunds):
        status, code = http.StatusConflict, "ERR_INSUFFICIENT_FUNDS"
    case errors.Is(err, auth.ErrUnauthorized):
        status, code = http.StatusUnauthorized, "ERR_UNAUTHORIZED"
    case errors.Is(err, context.DeadlineExceeded):
        status, code = http.StatusGatewayTimeout, "ERR_TIMEOUT"
    }
    if status >= 500 {
        log.ErrorContext(r.Context(), "request failed", slog.String("path", r.URL.Path), slog.Any("err", err))
    }
    writeJSON(w, status, errorEnvelope{Error: errorBody{Code: code, Message: http.StatusText(status)}})
}
```

Internal error text never reaches the client.

## Configuration

Read env vars once in `internal/config`, validate, fail fast at startup with a clear message. Pass the typed config down. No `os.Getenv` outside `config`.

## Dependencies

Prefer the standard library (`net/http`, `log/slog`, `encoding/json`, `database/sql`/pgx). Adding a module needs a reason in the PR; large frameworks need an ADR. Run `go mod tidy` before committing.
