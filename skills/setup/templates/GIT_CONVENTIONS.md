# Git Conventions

## Branches

<!-- /setup keeps the policy the team chose and deletes the other one. -->

**Policy: feature branches**

| Branch | Purpose |
|---|---|
| `main` | Always releasable. Protected; changes arrive by PR only. |
| `feature/<kebab-name>` | One feature spec (`docs/features/<kebab-name>.md`). |
| `fix/<kebab-name>` | A bug fix. |
| `chore/<kebab-name>` | Tooling, dependencies, docs. |

Branch from `main`, keep branches short-lived (days, not weeks), rebase or merge `main` in before opening the PR. The workflow commands work on the branch you are on; create it before `/build`.

**Policy: one branch**

Everyone works on `main` (or the branch the team sets). Pull with rebase before you start a session, and push after each finished task, so work does not drift apart. Commit one task at a time, so a bad change can be reverted alone.

## Commits — Conventional Commits

```
<type>(<scope>): <imperative summary, max 72 chars>

<optional body: why, not what>
```

- Types: `feat`, `fix`, `refactor`, `test`, `perf`, `docs`, `chore`, `build`, `ci`.
- Scope: the feature (its spec's file name in `docs/features/`, without `.md`) or the module, e.g. `feat(double-jump): add coyote time`, `fix(wallet): reject negative spend`. A rework spec (`Kind: rework`) commits as `refactor(<name>): …`, e.g. `refactor(save-rework): move PlayerPrefs writes into SaveService`.
- A `fix` commit names the root cause in the body.
- Commit specs, ADRs and session notes with the code they describe.
- Unity: commit every new or changed asset with its `.meta` file.

## Pull requests

<!-- feature-branch policy only -->

- Title = the main commit subject. Body links the feature spec and lists scenarios covered.
- Run `/review` before requesting human review and paste its one-line summary.
- At least one teammate approves. Squash-merge into `main`.

## Never commit

Secrets (`.env`, keys, keystores, service-account JSON), build output, and the stack's generated folders (listed below by `/setup`).
