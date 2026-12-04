# HTTP: wiring, handlers, middleware

Go 1.22+ `net/http.ServeMux` supports method and wildcard patterns (`"POST /v1/shop/buy"`, `"GET /v1/players/{id}"`, `r.PathValue("id")`). Use it unless config says `chi`.

## main.go

```go
func main() {
    if err := run(context.Background()); err != nil {
        fmt.Fprintln(os.Stderr, err)
        os.Exit(1)
    }
}

func run(ctx context.Context) error {
    ctx, stop := signal.NotifyContext(ctx, os.Interrupt, syscall.SIGTERM)
    defer stop()

    cfg, err := config.Load()
    if err != nil {
        return fmt.Errorf("config: %w", err)
    }
    log := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: cfg.LogLevel}))

    db, err := pgxpool.New(ctx, cfg.DatabaseURL)
    if err != nil {
        return fmt.Errorf("db: %w", err)
    }
    defer db.Close()

    walletSvc := wallet.NewService(postgres.NewWalletStore(db))
    handler := httpapi.NewRouter(log, httpapi.Deps{Wallet: walletSvc})

    srv := &http.Server{
        Addr:              ":" + cfg.Port,
        Handler:           handler,
        ReadHeaderTimeout: 5 * time.Second,
        ReadTimeout:       10 * time.Second,
        WriteTimeout:      15 * time.Second,
        IdleTimeout:       60 * time.Second,
    }

    errCh := make(chan error, 1)
    go func() {
        log.Info("listening", slog.String("addr", srv.Addr))
        errCh <- srv.ListenAndServe()
    }()

    select {
    case err := <-errCh:
        if !errors.Is(err, http.ErrServerClosed) {
            return err
        }
    case <-ctx.Done():
        log.Info("shutting down")
    }

    shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
    defer cancel()
    return srv.Shutdown(shutdownCtx)
}
```

`run` returning an error keeps `main` testable and makes deferred cleanups run.

## Router and middleware

```go
func NewRouter(log *slog.Logger, d Deps) http.Handler {
    mux := http.NewServeMux()
    mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusOK) })
    mux.Handle("POST /v1/shop/buy", requireAuth(d.Auth, handleBuy(log, d.Shop)))

    var h http.Handler = mux
    h = contractVersion(h)
    h = logRequests(log, h)
    h = requestID(h)
    h = recoverPanics(log, h)
    return h
}
```

Order matters: the outermost wrapper (applied last) runs first.

## Handler shape

```go
type buyRequest struct {
    ItemID string `json:"item_id"`
}

type buyResponse struct {
    Balance int64  `json:"balance"`
    ItemID  string `json:"item_id"`
}

func handleBuy(log *slog.Logger, shop *shop.Service) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        var req buyRequest
        if err := decodeJSON(w, r, &req); err != nil {
            writeError(w, r, log, err)
            return
        }
        if req.ItemID == "" || len(req.ItemID) > 64 {
            writeError(w, r, log, errInvalid("item_id"))
            return
        }
        playerID := auth.PlayerID(r.Context())
        key := r.Header.Get("Idempotency-Key")

        res, err := shop.Buy(r.Context(), playerID, req.ItemID, key)
        if err != nil {
            writeError(w, r, log, err)
            return
        }
        writeJSON(w, http.StatusOK, buyResponse{Balance: res.Balance, ItemID: res.ItemID})
    })
}

func decodeJSON(w http.ResponseWriter, r *http.Request, dst any) error {
    r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
    dec := json.NewDecoder(r.Body)
    dec.DisallowUnknownFields()
    if err := dec.Decode(dst); err != nil {
        return fmt.Errorf("%w: %v", errBadRequest, err)
    }
    return nil
}
```

- Limit body size, reject unknown fields (if the contract says strict), validate every field.
- The player ID comes from the authenticated token in context, **never** from the request body.
- `writeError` maps domain errors to the contract envelope (see `docs/standards/CODING_STANDARDS.md`).

## Handler test

```go
func TestBuy_InsufficientFunds_Returns409WithCode(t *testing.T) {
    svc := shop.NewService(newMemStore(withBalance("p1", 10)), catalog("sword", 30))
    h := NewRouter(slog.New(slog.DiscardHandler), Deps{Shop: svc, Auth: fakeAuth("p1")})

    req := httptest.NewRequest("POST", "/v1/shop/buy", strings.NewReader(`{"item_id":"sword"}`))
    req.Header.Set("Authorization", "Bearer test")
    req.Header.Set("X-Contract-Version", "1.0")
    rec := httptest.NewRecorder()

    h.ServeHTTP(rec, req)

    if rec.Code != http.StatusConflict {
        t.Fatalf("status = %d, want 409", rec.Code)
    }
    if !strings.Contains(rec.Body.String(), `"ERR_INSUFFICIENT_FUNDS"`) {
        t.Fatalf("body = %s", rec.Body)
    }
}
```

(`slog.DiscardHandler` needs Go 1.24+; on older versions use `slog.New(slog.NewTextHandler(io.Discard, nil))`.)

## Auth

Verify tokens in middleware (JWT with a vetted library, or session lookup), put the player ID in the context with an unexported key type, and expose `auth.PlayerID(ctx)`. Token parsing and key handling details: mark `[UNVERIFIED]` until checked against the chosen library's docs.
