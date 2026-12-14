# Rework: <Name>

Kind: rework · Status: specced · Size: S / M / L · YYYY-MM-DD
<!-- A rework changes how the code is built; the player sees no difference. status: specced → designed → planned → in-progress → in-review → done / dropped. Size S skips /design. -->

## Goal

What hurts today and its consequence (a bug class, the cost of the next feature, a build break, data at risk), and why now. Source: `docs/audits/<report>.md` R<n> / ADR NNNN / <who asked>.

## Target

What is true in the code afterwards, each checkable by reading or Grep, with the check named. IDs are stable, like Behaviour IDs.

- [ ] T1: <statement> — check: <Grep or read that proves it>

## Behaviour

What the player sees **today** that runs through this code, and must keep working. Each line passes on the current code: `/build` plays them all once before the first task.

Baseline: not played yet
<!-- /build replaces this with "played YYYY-MM-DD, all lines work". -->

- [ ] B1: <action> → <result the player sees today>

## Must not change

<!-- Each item found in the code and confirmed by the user. Changing one is a migration: it needs an ADR and its own Behaviour line. /review treats a change here as a hard violation. -->

- Saved data: <keys, format> — existing saves still load
- Serialized fields and Inspector values on: <prefabs, assets>
- Asset references, GUIDs, Addressables addresses: <which>
- Public APIs other code uses: <types, members>
- Server contract: <version>

## Scope

- In: <owners, folders>
- Out: new behaviour (→ a feature spec); bugs found on the way (→ their own fix or spec); …

## Open questions

<!-- delete the section if none. /slice waits for the ones that block tasks. -->

- <question> — answers: <who> · blocks: <IDs, or nothing>

## Design

_Filled by `/design` for size M/L._

## Tasks

_Filled by `/slice`._
