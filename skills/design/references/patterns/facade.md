# Facade

Group: Structure and wrapping

- **Unity form:** one class with a simple API over a subsystem (`Audio.PlaySfx(id)` hiding sources, mixer groups and pooling).
- **Use when:** callers repeat the same multi-step calls into a subsystem.
- **Not when:** the subsystem is already simple to call.
- **Add the next one:** one new facade method.
- **Cost / risk:** the facade can grow into a god class.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/facade)
