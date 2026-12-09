# Dirty Flag

Group: Performance

- **Unity form:** setters set `_dirty = true`; the getter (or `LateUpdate`) recomputes only when dirty.
- **Use when:** a derived value is expensive (final stats from many modifiers, a path, a UI layout, a generated mesh) and is read more often than its inputs change.
- **Not when:** it is cheap to compute.
- **Cost / risk:** a setter that forgets the flag leaves a stale value.
- Sources: [GPP](https://gameprogrammingpatterns.com/dirty-flag.html) · [UDP](https://www.unitydesignpatterns.com/patterns/dirtyflag)
