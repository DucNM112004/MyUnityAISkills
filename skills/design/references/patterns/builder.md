# Builder

Group: Creation

- **Unity form:** a builder class with chained setters and `Build()`, for objects put together in steps.
- **Use when:** many optional parts assembled in order (a generated level, a procedural character, a popup with optional buttons).
- **Not when:** an `Init` with a few parameters, or a ScriptableObject config, covers it.
- **Add the next one:** one new builder method.
- **Cost / risk:** small; can hide which parts are required.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/builder)
