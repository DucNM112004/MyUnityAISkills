# Subclass Sandbox

Group: Kinds, variants and modifiers

- **Unity form:** an abstract base (`Ability`) with protected helpers (`PlaySound`, `SpawnVfx`, `DealDamage`) and one abstract `Activate()`; subclasses use only those helpers.
- **Use when:** many subclasses (abilities, power-ups) need the same engine operations, and you want each subclass short and kept away from other systems.
- **Not when:** few subclasses, or the kinds differ only in data: Type Object.
- **Add the next one:** one subclass built from the helpers.
- **Cost / risk:** the base class grows; a change to it reaches every subclass.
- Sources: [GPP](https://gameprogrammingpatterns.com/subclass-sandbox.html)
