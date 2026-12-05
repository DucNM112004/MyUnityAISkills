---
summary: Protocol Buffers in contracts/proto, JSON-mapped error envelope, MAJOR.MINOR versioning.
---

## Rules

- [ ] Messages defined in `contracts/proto/` before implementation; generated Go code is never edited by hand.
- [ ] Never reuse or renumber field tags; `reserved` removed tags and names.
- [ ] Lint and breaking-change checks with the project's proto tool (e.g. `buf`) when installed `[UNVERIFIED]` flags.

## Patterns

`api-contract` skill (protobuf notes).

## Translate

| go-flow examples show | Write instead |
|---|---|
| JSON DTO structs + `encoding/json` | generated protobuf types + `proto.Marshal` (or protojson for HTTP) |

## Detect

- `.proto` files and `google.golang.org/protobuf` in `go.mod`.
