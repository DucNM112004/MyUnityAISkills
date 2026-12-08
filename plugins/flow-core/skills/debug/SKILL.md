---
name: debug
description: Diagnosis loop for hard bugs and performance regressions in game clients or servers. Use when the user says "diagnose", "debug this", or reports something broken, throwing, failing, flaky or slow.
argument-hint: "<symptom, error message or failing test>"
---

# Diagnosing bugs

Symptom: $ARGUMENTS

Read `docs/ProjectConfig.yaml` (stack, test commands) and the project rules (`CLAUDE.md`, `.claude/rules/`: logging style, where tests live). Read glossary entries and ADRs only for the area the symptom points at. Use a project debugging skill in `.claude/skills/` if one exists.

**Redact** every secret in commands, outputs and artifacts you show (`<REDACTED>`); keep credentials in env vars. If redacted output is not enough, say so and ask.

Skip a phase only with a stated reason.

## Phase 1: Build a feedback loop (most of the effort goes here)

With a tight pass/fail signal that goes red on *this* bug, you will find the cause. Without one, reading code won't save you. Ways to build one, roughly in order:

1. **Failing test** at a seam that reaches the bug, run with `commands.test_one`. Prefer a plain logic test; an engine-running test only when the bug needs lifecycle or physics.
2. **Command-line run** with no human: the project's test or game runner from the shell, plus a way to read its recent errors with stack traces.
3. **HTTP / WebSocket script** against a local server (`curl`, a small test client).
4. **Repeat loop** for concurrency: run the test many times with the race detector or stress settings on; in a client, loop the trigger N times inside one test.
5. **Replay a captured trace** (payload, log line, input recording) through the code path in isolation.
6. **Throwaway harness**: the smallest subset of the system that hits the path with one call.
7. **Fuzz loop** for "sometimes wrong": 1000 random inputs.
8. **Bisection**: automate "build state X, check" and `git bisect run` it.
9. **Differential**: same input through old vs new version or two configs, diff the outputs.
10. **Human in the loop**, last resort: drive the person with `${CLAUDE_PLUGIN_ROOT}/skills/debug/scripts/hitl-loop.template.sh` so the loop stays structured.

Then tighten it: faster (narrow scope, skip unrelated init), sharper (assert the exact symptom, not "didn't crash"), deterministic (pin time, seed RNG, isolate files and network). Flaky bugs: raise the reproduction rate (loop 100×, parallelise, stress, narrow timing) until it is debuggable; 50% is workable, 1% is not.

**Cannot build one?** Stop and say so, list what you tried, and ask for environment access, a redacted artifact (log, HAR, recording with timestamps) or permission for temporary instrumentation. Do not hypothesise without a loop.

**Done when** you can name **one command you have already run** (show it and its redacted output) that is red-capable (drives the real path, asserts the user's exact symptom), deterministic, fast (seconds) and runs unattended. Reading code to build a theory before this exists is the failure this skill prevents.

## Phase 2: Reproduce and minimise

Run the loop and confirm it shows the **user's** failure, not a nearby one, reproducibly, with the exact symptom captured. Then cut inputs, callers, config and steps one at a time, re-running after each, until every remaining element is load-bearing. The minimal repro becomes the regression test.

## Phase 3: Hypothesise

Write **3–5 ranked, falsifiable hypotheses** before testing any: "If X is the cause, changing Y makes it disappear / changing Z makes it worse." Drop any you can't phrase that way. Show the list to the user (they often re-rank instantly); don't block if they're away.

## Phase 4: Instrument

Each probe tests one prediction; change one variable at a time. Prefer a debugger breakpoint, then targeted logs at the boundaries that separate hypotheses; never "log everything". Tag every debug log with a unique prefix (`[DEBUG-a4f2]`) so cleanup is one grep. Use the project's logging wrapper if it has one.

**Performance:** measure before fixing. Baseline with the stack's profiler (frame time and allocations on a client; benchmarks, CPU/heap profiles and query plans on a server); then bisect.

## Phase 5: Fix and regression test

Write the regression test **before** the fix, at a seam that exercises the real bug pattern as it occurs at the call site. If only a too-shallow seam exists, don't fake one: record "no correct seam" as a finding.

1. Turn the minimal repro into a failing test; watch it fail (if you forced red by mutating code or a fixture, diff against a pristine copy to prove it).
2. Fix; watch it pass.
3. Re-run the Phase 1 loop on the original, un-minimised scenario.

## Phase 6: Cleanup (required)

- [ ] Original repro no longer reproduces
- [ ] Regression test passes, or the missing seam is documented
- [ ] All `[DEBUG-...]` logs removed (grep the prefix)
- [ ] Throwaway harnesses deleted or clearly marked
- [ ] The confirmed hypothesis is stated in the commit / PR message
