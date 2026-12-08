# Feature: <Name>

| Field | Value |
|---|---|
| Status | specced <!-- specced → designed → planned → in-progress → in-review → done / dropped --> |
| Size | S / M / L <!-- S skips /design and uses the simple defaults --> |
| Owner | <name> |
| Project | client / server |
| Spec date | YYYY-MM-DD |
| Related | ADRs, other specs, tickets |

## Goal

One or two sentences: what the player (or API caller) gets, and why it matters.

## Scope

- **In:** …
- **Out:** …
- **Quality bar:** prototype / production

## References

| Reference | What to copy |
|---|---|
| <Game / repo / doc> | <the specific behaviour or technique> |

## Behaviour (Gherkin)

```gherkin
Scenario: <happy path>
  Given …
  When …
  Then …

Scenario: <limit / edge case>
  Given …
  When …
  Then …
```

## Seams under test

| Seam (public interface) | Catches | Misses |
|---|---|---|
| `Health.TakeDamage` (unit) | damage math, death event | VFX timing |

## Tunable data

| Value | Default | Lives in |
|---|---|---|
| Jump height | 2.5 m | <decided in `/flow-core:design`> |

## Game feel (`kind: client` only — delete otherwise)

Sensation: <weight / sharpness / elasticity / friction / …>. Integrate: **now** / **pending**.

| Event | Visual | Audio | Camera / kinesthetic | Haptics | Hitstop / time | Status |
|---|---|---|---|---|---|---|
| <Player lands> | dust puff, squash 0.1 s | thud, pitch ±10% | small shake 0.1 s / 0.15 | light | — | todo |

## API contract (only if client and server talk)

- Contract version: vX.Y (owned by the server project, `contracts/`)
- Messages / endpoints: `POST /v1/...` or `message DamageRequest { ... }`
- Errors: `ERR_...` codes and what the client shows for each
- Auth / rate limits / idempotency: …

## Ops (`kind: server` only — delete otherwise)

Persistence, migrations, idempotency, rate limits, logs/metrics to add.

## Play-test checklist

Manual checks for behaviour no automated test covers (feel, scene wiring, device-only). Written before the code, ticked after a real run.

- [ ] <steps> → <expected result>

## Design

_Filled by `/flow-core:design` (size M/L). One line: `Design: <option> — <reason>`, then the sketch. The build follows it; review checks it._

## Tasks

_Filled by `/flow-core:plan`._

## Open questions

- …
