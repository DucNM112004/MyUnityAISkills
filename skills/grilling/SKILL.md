---
name: grilling
description: Grill the user about a plan, decision or idea in short rounds of numbered questions, each with a recommended answer, until every decision is settled. Use when the user says "grill me", "stress-test", "poke holes in" or "challenge my plan". It is also the round format /setup, /grill and /design use.
---

Interview the user until you reach a shared understanding. Map this as a **design tree**: every decision branches into the decisions that hang off it.

## Rounds

Work the tree in **rounds**. The **frontier** is every decision whose prerequisites are already settled: the questions you can ask _now_ without guessing at answers you haven't heard yet. A question whose answer depends on another question still open in this round belongs to a _later_ round.

- Ask **at most ~5 questions** per round. If the frontier is larger, ask first the ones most other decisions depend on.
- The calling skill may set the depth or the round size (e.g. `/setup` asks all its questions in one round); follow it.
- Number questions across the whole session (round 2 starts after round 1's last number), so every answer has a unique reference.

## Facts first

Finding _facts_ is your job, never the user's. Look them up with targeted Grep/Read; don't ask for anything you could look up. Use a sub-agent only for a broad sweep across many folders: it starts cold and costs far more than a direct search. While it runs, ask the questions that don't depend on it. The _decisions_ are the user's: put each to them and wait.

Show what you found in one short line before the questions, so the user can correct it: `Found: coins are saved in PlayerPrefs (Wallet.cs:42).`

## Format

```
Found: <facts that shaped this round, one line>

❓ **Q1** - **<question title>**: <1–3 lines. Choices lettered: a) … b) … c) …>

➡️ <recommended answer> — <reason in a few words: a fact, or an earlier answer>

---

❓ **Q2** - …

Reply `ok` to accept all, or answer only what you change: `Q2: b`, `Q4: no, 3 lives`.
```

- Word each question so "yes" accepts your recommended answer.
- Every recommendation gives its reason. If you have no basis for one, write `➡️ no recommendation, your call` instead of guessing.
- Put the reply line under the last question of every round.

## After each answer

- Start the next message with one line of what is settled: `Settled: Q1 a, Q2 3 lives, Q3 deferred (designer)`.
- An unclear answer, or one that contradicts an earlier one, goes back into the next round with the conflict named. Never guess what the user meant.
- "Don't know" or "decide later" is **deferred**: note who decides and what it blocks. The calling skill says where deferred items are written (`/grill`: the spec's Open questions).
- Recompute the frontier: settled decisions unblock the questions that depended on them.

## Done

The session is done when the frontier is empty: every branch of the tree visited, each decision settled or deferred, nothing silently assumed. Show a short summary of all decisions and deferred items, and do not act on it until the user confirms it.
