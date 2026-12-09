# Strategy

Group: Kinds, variants and modifiers

- **Unity form:** an interface or abstract class (`IMovement`, or an abstract ScriptableObject `TargetingStrategy` with a method) chosen per object, swappable in the Inspector or at runtime. Use `[SerializeReference]` to pick a plain-class strategy in the Inspector.
- **Use when:** behaviour varies per kind (AI targeting, movement modes, damage formulas) and new variants keep coming, or it must swap at runtime.
- **Not when:** 2–3 variants that rarely change: `enum` + `switch`.
- **Add the next one:** one new class or asset.
- **Cost / risk:** one class per variant; the chosen variant is not visible in the calling code.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/strategy)
