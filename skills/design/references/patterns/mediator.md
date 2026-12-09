# Mediator

Group: Communication

- **Unity form:** one MonoBehaviour per scenario (e.g. `CombatEncounter`, `ShopController`) that participants talk to instead of each other.
- **Use when:** several objects coordinate tightly in one scenario and direct references would form a web.
- **Not when:** one-way broadcasting: Observer.
- **Add the next one:** the new participant talks only to the mediator.
- **Cost / risk:** the mediator can become a god class; keep one per scenario.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/mediator)
