# Feature: <Name>

Status: specced · Size: S / M / L · YYYY-MM-DD
<!-- status: specced → designed → planned → in-progress → in-review → done / dropped. Size S skips /design. -->

## Goal

1–2 sentences: what the player gets, and why it matters. Optional: "Like <game>: <what to copy>". If it came from a design document: "Source: <path> §<sections>".

## Scope

- In: …
- Out: …

## Behaviour

Each line is an action and what the player should see. It is both the acceptance criterion and the play check. IDs are stable: never renumber; a new line takes the next free number, a dropped line is struck through, not deleted.

- [ ] B1: <action> → <expected result>
- [ ] B2: <limit or edge case> → <expected result>

## Tunables

<!-- only if designers tune values; delete otherwise -->

| Value | Default | Who tunes |
|---|---|---|

## Contract

<!-- only if client and server talk; delete otherwise. Endpoints/messages, payloads, error codes and what the client shows, contract version. The server project owns it. -->

## Open questions

<!-- decisions deferred during /grill; delete the section if none. /slice waits for the ones that block tasks. -->

- <question> — answers: <who> · blocks: <B-IDs, or nothing>

## Design

_Filled by `/design` for size M/L._

## Tasks

_Filled by `/slice`._
