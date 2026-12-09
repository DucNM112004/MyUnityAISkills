# Service Locator

Group: Access to services

- **Unity form:** a static registry (`Services.Get<IAudio>()`) filled at boot, returning a null (do-nothing) service when none is registered.
- **Use when:** global services must be swappable (fake in tests, null in editor) without a DI container.
- **Not when:** the project uses DI or passes references.
- **Cost / risk:** dependencies are still hidden; a missing registration fails only at runtime.
- Sources: [GPP](https://gameprogrammingpatterns.com/service-locator.html) · [UDP](https://www.unitydesignpatterns.com/patterns/servicelocator)
