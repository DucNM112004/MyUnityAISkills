# Memento

Group: Actions and history

- **Unity form:** a plain `[Serializable]` snapshot class the owner creates and restores from; a caretaker keeps a stack or list of snapshots.
- **Use when:** checkpoints, rewind, undo of a state whose inverse operations are hard to write.
- **Not when:** Command's `Undo` is simple, or the save system already captures this state.
- **Add the next one:** a new field in the snapshot plus its capture and restore lines.
- **Cost / risk:** memory per snapshot; the snapshot must stay in step with the owner's fields.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/memento)
