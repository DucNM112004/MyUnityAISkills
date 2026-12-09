# Factory

Group: Creation

- **Unity form:** a class or ScriptableObject with `Create(kind)` that picks the prefab, instantiates it and calls `Init(...)`, so `Instantiate` plus setup lives in one place.
- **Use when:** creation needs setup (references, data, pooling) and happens in several places, or the kind comes from data at runtime (level file, server).
- **Not when:** one place instantiates one prefab.
- **Add the next one:** one new mapping entry.
- **Cost / risk:** one extra hop between caller and prefab.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/factory)
