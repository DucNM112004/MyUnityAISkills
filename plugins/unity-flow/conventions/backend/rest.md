---
summary: The team's own game server over HTTP/WebSocket, contract owned by the server project.
---

## Rules

- [ ] Gameplay/UI depend on specific API interfaces (`IShopApi`), never on `UnityWebRequest` or URLs.
- [ ] Client types come from the server's tagged contract version; never invent endpoints, fields or error codes.
- [ ] Retries only for idempotent calls or with an idempotency key; error codes mapped to player-facing behaviour in presenters.
- [ ] No tokens or secrets in logs or plain PlayerPrefs.

## Patterns

`unity-backend-client` skill (REST/WebSocket sections).

## Translate

Nothing to translate.

## Detect

- `UnityWebRequest` API client code or a WebSocket library; `backend.base_url_*` config.
