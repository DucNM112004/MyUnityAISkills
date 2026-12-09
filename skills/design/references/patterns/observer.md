# Observer

Group: Communication

- **Unity form:** a C# `event Action<T>` on the owner for code listeners; a `UnityEvent` when designers wire listeners in the Inspector. Unsubscribe in `OnDisable` / `OnDestroy`.
- **Use when:** other systems react to something and the source should not know who they are.
- **Not when:** one caller and one receiver that always exist together: call it directly.
- **Add the next one:** the new listener subscribes; the source does not change.
- **Cost / risk:** listener order is not guaranteed; a missed unsubscribe calls destroyed objects (`MissingReferenceException`) or leaks them; harder to trace who reacts.
- Sources: [GPP](https://gameprogrammingpatterns.com/observer.html) · [UDP](https://www.unitydesignpatterns.com/patterns/observer)
