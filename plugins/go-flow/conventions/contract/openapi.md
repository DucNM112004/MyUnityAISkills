---
summary: OpenAPI 3.1 file + JSON over HTTP, error envelope, MAJOR.MINOR versioning.
---

## Rules

- [ ] Every endpoint and error code is in `contracts/openapi.yaml` before it is implemented; examples in `contracts/examples/`; golden tests compare DTOs with them.
- [ ] Version bumps and `contracts/CHANGELOG.md` per the `api-contract` skill.

## Patterns

`api-contract` skill.

## Translate

Nothing to translate.

## Detect

- `contracts/openapi.yaml` (or another OpenAPI file) exists.
