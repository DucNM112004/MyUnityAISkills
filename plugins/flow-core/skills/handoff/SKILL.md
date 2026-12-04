---
name: handoff
description: Compact the current conversation into a session note in docs/sessions/ so a teammate or a fresh session can pick up the work.
argument-hint: "What will the next session be used for?"
disable-model-invocation: true
---

Write a handoff note summarising the current conversation so a fresh agent or a teammate can continue the work.

Next session focus: $ARGUMENTS

1. Use `${CLAUDE_PLUGIN_ROOT}/templates/session.md`. Save as `docs/sessions/YYYY-MM-DD-<kebab-topic>.md` (today's date). The flow-core session-start hook shows the newest note to the next session automatically.
2. Do not duplicate what other artifacts already hold (feature specs, ADRs, commits, diffs, PRs). Link them by path or URL instead.
3. Update the related feature spec's `Status` and task table first, so the note can stay short.
4. Include a "Suggested next commands" section naming the slash commands and skills the next session should use, e.g. `/unity-flow:feature docs/features/double-jump.md` (task 3).
5. Redact secrets: API keys, tokens, passwords, connection strings, personal data.
6. Tell the user the path and whether the note should be committed (default yes for team projects; it is plain project history).
