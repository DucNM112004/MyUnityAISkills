# {{PROJECT_NAME}} — Go game server

Go {{GO_VERSION}}, module `{{MODULE_PATH}}`. Project config: `docs/ProjectConfig.yaml` (read it first). This project **owns the client–server contract** in `contracts/`.

## Workflow (plugins: flow-core + go-flow)

1. `/flow-core:grill <idea>` → spec in `docs/features/<name>.md`
2. `/flow-core:plan <spec>` → vertical-slice tasks (contract change first)
3. `/go-flow:feature <spec>` → contract → failing test → handler/service/store
4. `/flow-core:review` → standards + spec review before PR
5. `/flow-core:debug <symptom>`; `/flow-core:handoff` at the end of a session

## Commands

- Build: `go build ./...`
- Test: `go test ./...` (race: `go test -race ./...`; integration: `go test -tags=integration ./...`)
- Lint: `go vet ./...` and `golangci-lint run` (if installed)
- Run locally: `go run ./cmd/server`

## Non-negotiable rules

- Server is authoritative. Validate every client input (bounds, ownership, rate) before it touches state.
- `context.Context` is the first parameter of every function that does I/O; honour cancellation and deadlines.
- Errors are wrapped with `%w` and context; never ignored; mapped to contract error codes only at the transport edge.
- No global mutable state. Dependencies are passed in through constructors (`main` wires everything).
- No secrets in code or logs. Config comes from environment variables.
- Contract changes are versioned: additive = minor bump, breaking = major bump + ADR + client coordination.
- Stack choices (router, db, realtime, contract) are in `docs/ProjectConfig.yaml → conventions`; compiled rules and patterns in `.claude/flow/conventions.md` (read before writing code). Change the stack: edit `conventions:` and run `/flow-core:configure`.
- gofmt and go vet run automatically after edits (go-flow hook).

## Verification

Run the tests before claiming done and show the result. Mark library/API claims `[VERIFIED: source]` or `[UNVERIFIED]`.
