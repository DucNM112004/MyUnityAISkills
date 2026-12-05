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

If the folder already has a `go.mod` and code, this is an **adopt**: detect each convention axis from the `## Detect` sections of the modules in `${CLAUDE_PLUGIN_ROOT}/conventions/` (list them with `node "${CLAUDE_PLUGIN_ROOT}/../flow-core/scripts/resolve-conventions.js" --library "${CLAUDE_PLUGIN_ROOT}/conventions" --list`), present what you found with evidence, never replace an existing CLAUDE.md (append a `<!-- flow:begin -->…<!-- flow:end -->` workflow block instead) and skip the code skeleton in step 4.

Ask in one numbered round, with your recommended default (or detected value) for each:

1. Module path (default: $ARGUMENTS, or `github.com/<org>/<folder>`).
2. Conventions: `router` (stdlib | chi), `db` (postgres-sqlc | postgres-pgx | none), `realtime` (none | websocket), `contract` (openapi | protobuf). A project-only choice can be `custom` with its own `docs/conventions/<axis>.md`.
3. Who consumes the contract (e.g. the Unity client repo) and how they receive it (git tag, submodule, package).
4. Dev mode: guided (default) or autonomous.

Write `docs/ProjectConfig.yaml` from `templates/ProjectConfig.yaml`, then generate the conventions:

```
node "${CLAUDE_PLUGIN_ROOT}/../flow-core/scripts/resolve-conventions.js" --project . --library "${CLAUDE_PLUGIN_ROOT}/conventions"
```

This writes `.claude/flow/conventions.md`, the lock file and `.claude/rules/go-conventions.md` / `go-tests-conventions.md`.

## 3. Docs, rules and standards

| Source | Target |
|---|---|
| `templates/CLAUDE.md` (fill `{{...}}`) | `CLAUDE.md` |
| `templates/standards/*.md` + flow-core `templates/GIT_CONVENTIONS.md` | `docs/standards/` |
| flow-core `templates/GLOSSARY.md` | `docs/GLOSSARY.md` |
| — | `docs/features/`, `docs/adr/`, `docs/bugs/`, `docs/sessions/` with `.gitkeep` |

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
✅ docs/ProjectConfig.yaml  ✅ CLAUDE.md  ✅ .claude/flow/conventions.md + rules  ✅ docs/standards (2)
✅ go.mod + cmd/server + internal/{config,httpapi}  ✅ contracts v1.0
✅ go build / go test: <result>
Next: /flow-core:grill <first feature> (existing code: /flow-core:adr retrofit first)
```
