---
name: setup
description: Set up a Go game-server project for the flow workflow — ProjectConfig, CLAUDE.md, rules, standards, docs folders, go.mod, cmd/internal layout, health endpoint, contracts folder and git files. User-invoked once per project (safe to re-run; never overwrites without asking).
argument-hint: "[module path]"
disable-model-invocation: true
---

# /go-flow:setup

Run from the server project root. Templates: `${CLAUDE_PLUGIN_ROOT}/templates/`; shared ones in the flow-core plugin's `templates/` (`${CLAUDE_PLUGIN_ROOT}/../flow-core/templates/`; if missing, locate the installed flow-core plugin or ask the user to install it).

**Never overwrite an existing file silently.** If a target exists, summarise the difference and ask: keep, replace or merge.

## 1. Check the toolchain

Run `go version`. If Go is missing, tell the user to install it from https://go.dev/dl/ and stop: the workflow's hooks and tests need it. Note whether `golangci-lint` is installed (optional).

## 2. ProjectConfig (one round of questions)

Ask in one numbered round, with your recommended default for each:

1. Module path (default: $ARGUMENTS, or `github.com/<org>/<folder>`).
2. Router: standard library `net/http` with method patterns (default) or chi.
3. Real-time: none (default) or WebSocket.
4. Database: Postgres + sqlc (default), Postgres + hand-written pgx, or none yet.
5. Contract format: OpenAPI/JSON (default for REST) or protobuf (real-time-heavy games).
6. Who consumes the contract (e.g. the Unity client repo) and how they receive it (git tag, submodule, package).
7. Dev mode: guided (default) or autonomous.

Write `docs/ProjectConfig.yaml` from `templates/ProjectConfig.yaml`.

## 3. Docs, rules and standards

| Source | Target |
|---|---|
| `templates/CLAUDE.md` (fill `{{...}}`) | `CLAUDE.md` |
| `templates/rules/*.md` | `.claude/rules/` |
| `templates/standards/*.md` + flow-core `templates/GIT_CONVENTIONS.md` | `docs/standards/` |
| flow-core `templates/GLOSSARY.md` | `docs/GLOSSARY.md` |
| — | `docs/features/`, `docs/adr/`, `docs/sessions/` with `.gitkeep` |

## 4. Code skeleton (only what is missing)

Follow the `go-server` skill. Create:

- `go.mod` via `go mod init <module>`; set the `go` directive from config.
- `cmd/server/main.go`: load config → slog JSON logger → build services → `http.Server` with timeouts → graceful shutdown on SIGINT/SIGTERM.
- `internal/config/config.go`: env-based config with validation (`PORT`, `DATABASE_URL`, `LOG_LEVEL`).
- `internal/httpapi/`: router, `GET /healthz`, recovery + request-ID + logging middleware, JSON helpers, error envelope from the `api-contract` skill.
- `internal/httpapi/health_test.go`: an `httptest` test for `/healthz`. This proves the loop works.
- `contracts/`: from the `api-contract` skill (`openapi.yaml` v1.0 with `/healthz` and the error envelope, or `proto/` with a `common.proto`), plus `contracts/CHANGELOG.md`.
- `migrations/` (if a database is configured), `Makefile` or `Taskfile` only if the user wants one.

Run `go mod tidy`, `go build ./...`, `go test ./...` and show the results.

## 5. Git

- `git init` with `main` if needed. `.gitignore`: binaries (`/bin/`, `/server`, `*.exe`), `coverage.out`, `.env`, `.env.*` (keep `.env.example`), IDE folders, `.claude/settings.local.json`.
- Create `.env.example` with every config key and safe dev values (no real secrets).
- Team plugin settings in `.claude/settings.json` (merge if present):

```json
{
  "extraKnownMarketplaces": {
    "game-dev-flow": { "source": { "source": "github", "repo": "<owner>/<workflow-repo>" } }
  },
  "enabledPlugins": { "flow-core@game-dev-flow": true, "go-flow@game-dev-flow": true }
}
```

- Do not commit automatically. Show `git status`, suggest `chore: set up flow workflow`.

## 6. Report

```
✅ docs/ProjectConfig.yaml  ✅ CLAUDE.md  ✅ .claude/rules (2)  ✅ docs/standards (2)
✅ go.mod + cmd/server + internal/{config,httpapi}  ✅ contracts v1.0
✅ go build / go test: <result>
Next: /flow-core:grill <first feature>
```
