---
summary: go-chi/chi router.
---

## Rules

- [ ] Routes registered with `r.Post("/v1/shop/buy", h)`; path params via `chi.URLParam(r, "id")`.
- [ ] Use chi's `middleware` package only for what the project needs (RequestID, Recoverer); keep custom middleware as `func(http.Handler) http.Handler`.

## Patterns

```go
r := chi.NewRouter()
r.Use(middleware.RequestID, middleware.Recoverer)
r.Get("/healthz", health)
r.Route("/v1", func(r chi.Router) {
    r.With(requireAuth(auth)).Post("/shop/buy", handleBuy(log, shop))
})
```

## Translate

| go-flow examples show | Write instead |
|---|---|
| `mux.Handle("POST /path", h)` | `r.Post("/path", h)` |
| `r.PathValue("id")` | `chi.URLParam(r, "id")` |

## Detect

- `github.com/go-chi/chi/v5` in `go.mod`.
