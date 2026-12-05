---
name: feature
description: Build a planned Go server feature task by task from its spec in docs/features/ — contract change first, then a failing test, then handler/service/store code, with race-checked tests and contract changelog. User-invoked after /flow-core:plan.
argument-hint: "<docs/features/<name>.md> [task number]"
disable-model-invocation: true
---

# /go-flow:feature — the build loop

Spec and task: $ARGUMENTS. If no spec is given, list specs with status `planned` or `in-progress` and ask.

## 0. Preconditions

- Read the spec, `docs/ProjectConfig.yaml`, `CLAUDE.md`, `.claude/flow/conventions.md`, `.claude/rules/` and related ADRs. Conventions override the examples in go-flow skills.
- The spec needs a task table (`/flow-core:plan`) and, if clients are involved, an **API contract** section.
- Branch `feature/<spec-name>`; set the spec status to `in-progress`.
- `go version` works. If not, stop and ask the user to install Go.
- `team.ai_mode: guided` → confirm the task list and pause after each task. `autonomous` → continue, pause only for destructive actions (migrations that drop data, force pushes) or spec ambiguity.

## 1. Contract first (when the feature touches the API)

Use the `api-contract` skill:

1. Change the contract (`contracts/`): new endpoint/message, fields, error codes.
2. Decide the version bump (additive → minor; breaking → major + ADR) and add a `contracts/CHANGELOG.md` entry.
3. Add example payloads to `contracts/examples/` and a golden test that the server's DTOs encode/decode them exactly.
4. Note in the spec what the client team must do (they update their copy via `/unity-flow:feature`).

## 2. Per task: the loop

For the next `todo` task:

1. **Red.** With the `tdd` skill: write the test at the agreed seam. Domain rules → table test on the service with an in-memory fake store. Endpoint behaviour → `httptest` against the handler. Run it: `go test ./internal/<pkg>/ -run TestName`. It must fail for the right reason.
2. **Green.** Minimal code, following the `go-server` skill:
   - Domain package: types, rules, sentinel errors, store interface.
   - Store implementation (sqlc/pgx) + migration, if persistence changes.
   - Handler: decode → validate → call service → map errors → encode.
   - Wire new dependencies in `cmd/server/main.go`.
3. **Verify.** `go build ./...`, `go test -race ./...` (and `go vet ./...`; the hook already ran gofmt/vet on edited files). Integration tests (`-tags=integration`) when the store changed and a DB is available. Never mark done without real output.
4. **Update the spec.** Task → `done`.
5. **Commit** if the user agreed: `feat(<feature>): <task summary>`; otherwise list files to commit.

## 3. Operational checks before review

- Inputs validated; authorization checked per request; rate limits where the spec asks.
- Idempotency for anything that changes currency, inventory or match results.
- Timeouts on outgoing calls; no goroutine without an owner.
- Structured logs for the new flows (no secrets); metrics if the project has them.
- Migrations are reversible or the ADR says why not.

## 4. Hand back

Run the full suite, set the spec to `in-review`, summarise the contract changes for the client team, and suggest `/flow-core:review`, then a PR.
