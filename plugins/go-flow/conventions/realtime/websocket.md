---
summary: WebSocket sessions with one owner goroutine per room/match.
---

## Rules

- [ ] Authenticate before upgrading; bind the session to the player ID.
- [ ] One goroutine owns each room's state; sessions send intents over channels.
- [ ] Bounded per-session send queues; slow clients are dropped, never block the room.
- [ ] Every incoming message validated and rate-limited; heartbeat and reconnect per the contract.

## Patterns

`go-server` → `references/realtime.md`. The library (e.g. `coder/websocket`, `gorilla/websocket`) is recorded in an ADR.

## Translate

Nothing to translate.

## Detect

- `github.com/coder/websocket` or `github.com/gorilla/websocket` in `go.mod`.
