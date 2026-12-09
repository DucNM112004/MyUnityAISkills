# Event channel

Group: Communication

- **Unity form:** a ScriptableObject asset (e.g. `GameEvent<T>` with `Raise` and an event) that sender and listeners both reference, so neither references the other.
- **Use when:** sender and receiver are in different scenes or prefabs; many unrelated listeners; designers wire reactions in the Inspector.
- **Not when:** a C# event on an object the listener can already reach does the job.
- **Add the next one:** a new channel asset, or a new listener on an existing one.
- **Cost / risk:** the wiring lives in assets, not code, so it is harder to trace; channels keep listeners across scene loads unless they unsubscribe.
