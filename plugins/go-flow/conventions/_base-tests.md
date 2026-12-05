---
summary: Test rules for every Go server project.
rules_target: tests
---

## Rules

- One Gherkin scenario in the feature spec → at least one test or table case. Put the scenario title in the case name.
- Table-driven tests with `t.Run(tt.name, ...)` for variations of one behaviour.
- Test through exported APIs and HTTP handlers (`httptest.NewRecorder` / `httptest.NewServer`), not unexported helpers.
- Fakes over mocks: in-memory implementations of store interfaces in a `*test` package or `_test.go` file.
- No sleeps for synchronisation. Inject a clock; use channels or `t.Cleanup` with proper waits.
- `t.Parallel()` where tests share no state.
- Integration tests that need a real DB/Redis use `//go:build integration` and a disposable instance (container or test schema); they are not part of the default `go test ./...`.
- Golden files for contract payloads live in `testdata/` and are compared byte-for-byte (after JSON normalisation).
- Use `t.Fatalf` with got/want: `t.Fatalf("balance = %d, want %d", got, want)`.
