# State

Group: State

- **Unity form:** one class per state with `Enter` / `Tick` / `Exit`, run by a small state machine on the MonoBehaviour. Let the Animator drive animation only; don't split gameplay rules between it and code.
- **Use when:** more than 3 states with enter/exit logic, or rules like "can't attack while stunned" are spread across `if`s.
- **Not when:** 2–3 states with no enter/exit logic: `enum` + `switch`.
- **Add the next one:** one state class plus its transitions.
- **Cost / risk:** more classes; transitions spread across states; shared behaviour may need nested (hierarchical) states.
- Sources: [GPP](https://gameprogrammingpatterns.com/state.html) · [UDP](https://www.unitydesignpatterns.com/patterns/state)
