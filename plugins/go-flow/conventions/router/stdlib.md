---
summary: net/http ServeMux with Go 1.22+ method and wildcard patterns.
---

## Rules

- [ ] Routes registered as `mux.Handle("POST /v1/shop/buy", ...)`; path params via `r.PathValue("id")`.
- [ ] Middleware are `func(http.Handler) http.Handler`, composed in one place (`NewRouter`).

## Patterns

`go-server` → `references/http.md`.

## Translate

Nothing to translate: go-flow examples use the standard library.

## Detect

- No router module in `go.mod`; `http.NewServeMux()` in code.
