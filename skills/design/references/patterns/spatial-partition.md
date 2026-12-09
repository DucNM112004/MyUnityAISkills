# Spatial Partition

Group: Performance

- **Unity form:** first try physics queries (`Physics.OverlapSphereNonAlloc`, triggers), which are already partitioned. For non-physics objects, a grid (`Dictionary<Vector2Int, List<T>>`).
- **Use when:** many objects (hundreds of units, boids, RTS) ask "what is near me?" each frame, and the Profiler shows it.
- **Not when:** few objects, or physics queries fit.
- **Cost / risk:** the grid must be updated as objects move.
- Sources: [GPP](https://gameprogrammingpatterns.com/spatial-partition.html) · [UDP](https://www.unitydesignpatterns.com/patterns/spatialpartition)
