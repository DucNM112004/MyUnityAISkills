# Command

Group: Actions and history

- **Unity form:** `ICommand { void Execute(); void Undo(); }`. Input or AI creates commands; an invoker runs them and keeps a history list.
- **Use when:** undo/redo (level editor, puzzle moves), replays, input rebinding beyond what the Input System's action maps give, player and AI issuing the same actions, queued turn actions, inputs sent over the network.
- **Not when:** a button calls one method and nothing needs history, queueing or sharing.
- **Add the next one:** one new command class; the invoker does not change.
- **Cost / risk:** an interface plus a class per action; the call flow is harder to follow in the debugger.
- Sources: [GPP](https://gameprogrammingpatterns.com/command.html) · [UDP](https://www.unitydesignpatterns.com/patterns/command)
