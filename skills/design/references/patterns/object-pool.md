# Object Pool

Group: Creation

- **Unity form:** `UnityEngine.Pool.ObjectPool<T>` with create / get / release / destroy callbacks, one pool per prefab (or the project's own pool).
- **Use when:** constant spawning (bullets, hit VFX, damage numbers, wave enemies) **and** the Profiler shows GC allocations or `Instantiate` spikes.
- **Not when:** few objects, or spawning is rare.
- **Add the next one:** a new pool for the new prefab.
- **Cost / risk:** every reused object must reset its state; stale-state bugs; memory stays allocated.
- Sources: [GPP](https://gameprogrammingpatterns.com/object-pool.html) · [UDP](https://www.unitydesignpatterns.com/patterns/objectpooling)
