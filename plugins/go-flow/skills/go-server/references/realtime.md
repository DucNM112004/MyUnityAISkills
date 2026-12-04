# Real-time (WebSocket)

Use a maintained WebSocket library (e.g. `github.com/coder/websocket` or `github.com/gorilla/websocket`), chosen in an ADR. API details below are shape, not exact signatures: `[UNVERIFIED]` until checked against the chosen library.

## Session model

```
Client conn ──▶ Session (one per connection)
                 ├── read loop goroutine: decode → validate → hand intent to the Room
                 └── write loop goroutine: drains a bounded send channel
Room / Match (one goroutine owns its state) ◀── intents from sessions, ticks from a ticker
```

- **One owner per piece of state.** A room's state is touched only by the room goroutine, which receives intents over a channel. No mutex soup.
- **Bounded send queues.** Each session has `send chan []byte` with a fixed buffer. If it's full, the client is too slow: drop non-critical messages or disconnect it. Never block the room on one slow client.
- **Every goroutine has an exit:** connection close or context cancel ends read loop → cancels session context → write loop exits → session unregisters from the room.

```go
type Session struct {
    playerID string
    send     chan []byte
    cancel   context.CancelFunc
}

func (s *Session) enqueue(msg []byte) bool {
    select {
    case s.send <- msg:
        return true
    default:
        return false // slow client: caller decides to drop or disconnect
    }
}
```

## Protocol rules

- Authenticate **before** upgrading (token in the handshake request), then bind the session to that player ID.
- Message envelope from the contract (`type`, `seq`, `payload`); decode once at the edge.
- Validate and rate-limit every incoming message (per type) per session.
- Server ticks at a fixed rate for simulations; send snapshots/deltas, not every internal change.
- Heartbeat: ping interval and read deadline per the contract; close idle connections.
- Reconnect: the client resumes with a session token and last `seq`; the server resends state or a full snapshot.

## Testing

- Room logic: feed intents into the room's channel in a unit test, assert outgoing messages captured by fake sessions. Inject the ticker/clock.
- End to end: `httptest.NewServer` + a real WebSocket client in the test, with `-race`.
- Load: a small Go load-test client that opens N connections and measures message latency before launch.
