---
name: api-contract
description: Own and evolve the client–server API contract in contracts/ — OpenAPI or protobuf definitions, the shared error envelope and error codes, versioning and compatibility rules, example payloads with golden tests, and the changelog clients consume. Use when adding or changing an endpoint or real-time message, error code, or payload field, or when preparing a contract release for the Unity client.
---

# API Contract

The server project owns `contracts/`. The Unity client consumes a tagged version of it (see `unity-backend-client` in the unity-flow plugin). Read `contract.*` in `docs/ProjectConfig.yaml`.

## Layout

```
contracts/
├── openapi.yaml            # format: openapi
├── proto/                  # format: protobuf  (one package per domain, plus common.proto)
├── examples/<operation>/   # request/response JSON examples, one file per case
├── errors.md               # every error code: meaning, HTTP status, what the client should do
└── CHANGELOG.md            # one entry per contract version
```

## Error envelope (both formats)

```json
{ "error": { "code": "ERR_INSUFFICIENT_FUNDS", "message": "Conflict", "details": { "required": 30, "balance": 10 } } }
```

- `code` is the stable, machine-readable part clients switch on. `message` is for logs, not for players.
- Standard codes every project has: `ERR_BAD_REQUEST`, `ERR_UNAUTHORIZED`, `ERR_FORBIDDEN`, `ERR_NOT_FOUND`, `ERR_RATE_LIMITED`, `ERR_VERSION_UNSUPPORTED`, `ERR_TIMEOUT`, `ERR_INTERNAL`.
- Domain codes are added per feature and documented in `errors.md` with the client behaviour from the feature spec.

## Versioning

`MAJOR.MINOR`, sent by clients in `X-Contract-Version` (HTTP) or the handshake (WebSocket).

| Change | Compatible? | Bump |
|---|---|---|
| New endpoint / message type | yes | minor |
| New optional request field, new response field | yes | minor |
| New error code on an existing operation | only if clients handle unknown codes generically | minor + note |
| Remove/rename a field, change a type, make a field required, change semantics | **no** | major + ADR + migration plan |

- The server supports the current major and, during a migration window, the previous one. Unsupported majors get `ERR_VERSION_UNSUPPORTED`.
- Clients must ignore unknown response fields and handle unknown error codes as a generic failure.
- Protobuf: never reuse or renumber field tags; `reserved` removed tags and names.

## Changing the contract (inside /go-flow:feature)

1. Edit `openapi.yaml` or the `.proto` files. Keep names in the project's glossary language.
2. Add/refresh examples in `examples/` for each new case (success and each error code).
3. Golden test: the server's DTOs encode to exactly the example JSON and decode it without loss (normalise whitespace and key order). For protobuf, a round-trip test plus a JSON-mapping example if clients debug with JSON.
4. Validate the spec file with a linter if one is installed (e.g. an OpenAPI linter or `buf lint`, `[UNVERIFIED]` flags), otherwise at least parse it in a test.
5. Bump `contract.version` in `docs/ProjectConfig.yaml`, add a `CHANGELOG.md` entry: version, date, changes, client action required.
6. In the feature spec's contract section, record the version and what the Unity client must do.

## Releasing to the client

Tag the server repo `contract-vX.Y` after merge. The client project updates its copy (`backend.contract_copy`) from that tag and records the version in `ContractVersion.Current`. Never let the client depend on an untagged contract.

## OpenAPI skeleton

```yaml
openapi: 3.1.0
info:
  title: Game API
  version: "1.0"
paths:
  /healthz:
    get:
      responses:
        "200": { description: OK }
components:
  schemas:
    Error:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message]
          properties:
            code: { type: string }
            message: { type: string }
            details: { type: object, additionalProperties: true }
```
