# Decorator

Group: Kinds, variants and modifiers

- **Unity form:** a wrapper implementing the same interface (`IWeapon`) that adds to the one inside it (`FireDamage(inner)`), or an ordered list of modifiers applied in turn.
- **Use when:** upgrades, buffs or perks stack in any combination and each changes behaviour, not just a number.
- **Not when:** a list of stat modifiers summed in one place is enough (it often is, and it is simpler).
- **Add the next one:** one new wrapper class.
- **Cost / risk:** nested wrappers are hard to debug; order matters.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/decorator)
