# Git Conventions

## Branches

| Branch | Purpose |
|---|---|
| `main` | Always releasable. Protected; changes arrive by PR only. |
| `feature/<kebab-name>` | One feature spec (`docs/features/<kebab-name>.md`). |
| `fix/<kebab-name>` | A bug fix. |
| `chore/<kebab-name>` | Tooling, dependencies, docs. |

Branch from `main`, keep branches short-lived (days, not weeks), rebase or merge `main` in before opening the PR.

## Commits — Conventional Commits

```
<type>(<scope>): <imperative summary, max 72 chars>

<optional body: why, not what>
```

- Types: `feat`, `fix`, `refactor`, `test`, `perf`, `docs`, `chore`, `build`, `ci`.
- Scope: the feature or module, e.g. `feat(double-jump): add coyote time`, `fix(wallet): reject negative spend`.
- A `fix` commit names the root cause in the body (from `/flow-core:debug`).
- Commit specs, ADRs and session notes with the code they describe.

## Pull requests

- Title = the main commit subject. Body links the feature spec and lists scenarios covered.
- Run `/flow-core:review` before requesting human review and paste its one-line summary.
- At least one teammate approves. Squash-merge into `main`.

## Never commit

Secrets (`.env`, keys, keystores, service-account JSON), build output, and for Unity: `Library/`, `Temp/`, `Logs/`, `obj/`, `UserSettings/`, `*.csproj`, `*.sln`.
