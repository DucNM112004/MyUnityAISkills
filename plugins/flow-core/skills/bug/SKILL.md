---
name: bug
description: File, triage, verify and close bug reports as markdown files in docs/bugs/ (BUG-NNNN.md with severity, repro steps, expected/actual, evidence). User-invoked when someone reports a bug, wants the open bugs ranked, or wants a fix confirmed.
argument-hint: "[report <description> | triage | verify BUG-NNNN | close BUG-NNNN]"
disable-model-invocation: true
---

# /flow-core:bug — bug reports in the repo

Arguments: $ARGUMENTS. The first word picks the mode; with no mode, treat the text as `report`. With no arguments, ask which mode.

Bugs live in `docs/bugs/BUG-NNNN-<kebab-title>.md` from `${CLAUDE_PLUGIN_ROOT}/templates/bug.md`. Numbers are zero-padded and never reused: next = highest existing + 1. Create `docs/bugs/` if missing.

## Severity (ask, never guess silently)

| Severity | Meaning | Examples |
|---|---|---|
| S1 Blocker | Crash, data or save loss, purchase/currency broken, cannot progress, store rejection | crash on boot, coins lost after IAP |
| S2 Major | Core feature broken or wrong, with no reasonable workaround | boss never spawns in level 3 |
| S3 Minor | Wrong but has a workaround, or a non-core feature | settings toggle resets on restart |
| S4 Trivial | Cosmetic, text, polish | misaligned label on one aspect ratio |

Priority is separate: `P1` fix now, `P2` this milestone, `P3` backlog. Default P = S number, then let the user adjust.

## report

1. Collect, in one round of questions, only what is missing from $ARGUMENTS:
   - steps to reproduce (numbered, from a known state: fresh install, a save, a scene)
   - expected vs actual
   - how often (always, N of M tries, once)
   - build or commit, platform and device, OS version
   - evidence: log lines, screenshot or video path, save file
   - severity (offer your suggestion with the reason)
2. Search `docs/bugs/` for a duplicate (same symptom or same area). If one exists, show it and ask: append as a new occurrence, or file separately.
3. Do a quick, read-only look at the likely area (grep the error message, the feature spec in `docs/features/`). Write findings under **Notes** as suspicions, not conclusions. Do not change code in this mode.
4. Write the file with `Status: open`. Show the path and one line: `BUG-0012 S2/P2 — Boss never spawns in level 3`.
5. Suggest next steps: `/flow-core:debug docs/bugs/BUG-0012-...md` to diagnose; a failing test first when the bug is in code with tests (`tdd`).

## triage

1. Read every bug with status `open`, `confirmed` or `in-progress`.
2. Flag reports missing repro steps, expected/actual or severity, and anything older than 30 days with no update.
3. Print a table sorted by priority, then severity, then age:

```
| Bug | S/P | Status | Age | Area | Title |
```

4. Propose changes (re-prioritise, mark duplicates, close as cannot-reproduce) and apply only those the user approves. Update `Updated:` on each file you change.

## verify BUG-NNNN

1. Read the bug and the fix (linked commit or PR, or `git log --grep BUG-NNNN`).
2. Re-run the evidence that proves it: the regression test (Unity: `/unity-flow:check test --filter <test>`; Go: `go test ./... -run <Test>`), and give the user the original repro steps to replay when the bug is only reproducible by playing.
3. Record the result under **Verification** with the date, build or commit and who checked. Passed → `Status: verified`. Failed → `Status: open` again, with what still happens.

## close BUG-NNNN

Close only `verified` bugs, or with a resolution other than fixed: `wont-fix`, `duplicate of BUG-NNNN`, `cannot-reproduce`, `by-design`. Ask for the reason when it is not `fixed`. Set `Status: closed`, `Resolution:` and `Updated:`. Leave the file in place (it is history).

## Rules

- One bug per file. Split reports that describe two symptoms.
- Reference the bug in fix commits and PRs: `fix(<area>): <summary> (BUG-0012)`.
- Redact secrets and personal data from pasted logs (tokens, emails, player IDs where the project treats them as personal).
- Status flow: `open → confirmed → in-progress → fixed → verified → closed` (or `closed` with a non-fixed resolution at any point).
