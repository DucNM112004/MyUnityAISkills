# Event Queue

Group: Communication

- **Unity form:** a `Queue<T>` of requests filled by senders and drained in `Update` (or a coroutine), with optional deduplication or a per-frame limit.
- **Use when:** events must be handled later, spread over frames, batched or deduplicated (audio requests, notifications, achievement popups).
- **Not when:** listeners must react in the same frame: Observer.
- **Add the next one:** a new request type, or a new consumer rule.
- **Cost / risk:** delayed effects are harder to debug; stale requests after a scene change; possible feedback loops.
- Sources: [GPP](https://gameprogrammingpatterns.com/event-queue.html)
