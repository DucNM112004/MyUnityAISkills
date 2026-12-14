# Audit: <scope> (YYYY-MM-DD)

Checked at `<short commit>` · criteria: project rules, `smells.md`, `defects.md`, `unity-smells.md` · written by `/audit`

<!-- Report only: no code was changed. Ratings are judgements on what was read, not measurements. Compile and runtime were not run. -->

## Summary

- **Top priorities:** 1. … 2. … 3. …
- **Parts:** <part> `act` · <part> `watch` · <part> `ok`
- **Not verified:** compile and runtime (not run); <parts> sampled, not read in full

## Parts

| # | Part | Owner paths | Status |
|---|---|---|---|
| 1 | State and saving | `Assets/_Game/Save/` | pending |

## 1. <Part>

Rating: `watch` · Read: owner + 5 files with leads + `Shop/ShopController.cs` (map example) · Not inspected: …

**Strengths**
- …

**Risks**
- **R1** (confirmed): <trigger> → <what goes wrong> → <consequence>. `path/File.cs:42`. Kind: hard check "<name>" / pattern "<name>" / smell "<name>".

**Project choices**
- <pattern>: used in <count> places (<how counted>), e.g. `path`. Costs: … Keep it → rule; move away → ADR.

## Across parts

- **Duplicates:** …
- **Dependency direction:** …
- **Conflicts with ADRs or rules:** …
- **Totals:** <risks per part and kind, each with how it was gathered>

## Priorities

| # | Change | Why | Size | Next step |
|---|---|---|---|---|
| 1 | … | … | S | spec / ADR / rule |

## Proposed lines

- `.claude/rules/<area>.md`: "<line>" — accepted / declined
