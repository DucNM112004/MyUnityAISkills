---
name: handoff
description: Compact the current conversation into a session note in docs/sessions/ so a teammate or a fresh session can pick up the work exactly where it stopped, in any phase of the flow.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

Write a handoff note so a fresh agent or a teammate can continue the work. The note holds what only this conversation knows; everything else is linked.

Next session focus: $ARGUMENTS (if empty, infer it from where the flow stopped).

1. **Sync the spec first.** If this session worked on a feature spec, make sure its task statuses and ticked Behaviour lines match what actually happened (e.g. a play check the user confirmed in chat but that was never recorded). Don't invent a status; change only what the conversation shows.
2. **Check uncommitted work.** Run `git status --short`. If there are uncommitted changes, list them and ask whether to commit them now (and remind the user to push if a teammate continues). Record the answer in the note.
3. **Write the note** from `.claude/skills/handoff/templates/session.md`. Save it as `docs/sessions/YYYY-MM-DD-HHMM-<kebab-topic>.md` (local date and time, so notes from the same day sort in order). The session-start hook (if installed) shows the newest note whose spec is still open.
   - **Spec line:** the spec path, or `Spec: none` when there is no spec (yet). `/grill`, `/design`, `/slice` and `/build` find the note by this line and resume from it, so for an unfinished `/grill` put the idea, the settled answers (by number) and the open questions under **Where in the flow**.
   - **Where in the flow:** the command that was running and where it stopped. Copy open questions or pending choices (an unanswered `/grill` round, `/design` options awaiting a choice, an unconfirmed `/slice` draft) exactly as they were asked.
   - **State right now:** only what the spec and git don't show: a half-done task (files changed, what's left), an open fix loop (the bug as reported, suspected cause, what was tried, fix attempts used), Editor steps given but not confirmed, and things said in chat that aren't written down anywhere. Delete lines that don't apply.
   - **Suggested next commands:** the exact commands to run next, e.g. `/build docs/features/double-jump.md 3`.
4. Do not duplicate what other artifacts already hold (feature specs, ADRs, commits, diffs, PRs). Link them by path or URL instead.
5. Redact secrets: API keys, tokens, passwords, connection strings, personal data.
6. Tell the user the path and suggest committing the note (default yes: it is plain project history, and the hook hides notes once their spec is closed).
