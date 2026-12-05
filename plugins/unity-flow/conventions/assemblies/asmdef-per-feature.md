---
summary: Every feature has its own runtime, Editor and test assembly definitions under the code root.
---

## Rules

- [ ] Every script is inside an `.asmdef`: `{Root}.{Feature}`, `{Root}.{Feature}.Editor`, `{Root}.{Feature}.Tests.EditMode` / `.PlayMode`.
- [ ] Features reference `{Root}.Core`, never each other unless an ADR records why; no cycles.
- [ ] Runtime assemblies never reference Editor assemblies.

## Patterns

Templates: `unity-architecture` → `references/feature-module.md`.

## Translate

Nothing to translate: flow skill examples assume this option.

## Detect

- `*.asmdef` files next to game scripts (not only in third-party folders).
