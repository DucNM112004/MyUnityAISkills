# Singleton

Group: Access to services

- **Unity form:** `public static X Instance` set in `Awake`, duplicates destroyed, often `DontDestroyOnLoad`.
- **Use when:** exactly one instance for the whole game, and the project already uses singletons for that kind of service.
- **Not when:** only for convenient access; anything with one instance per scene or per player; anything you want to fake in tests.
- **Cost / risk:** hidden dependencies, scene-load order bugs, hard to test; statics must be reset when domain reload is off (Enter Play Mode options).
- Sources: [GPP](https://gameprogrammingpatterns.com/singleton.html) · [UDP](https://www.unitydesignpatterns.com/patterns/singleton)
