# Data Locality

Group: Performance

- **Unity form:** arrays of structs processed in tight loops; the Jobs system with Burst; DOTS/ECS for very large counts.
- **Use when:** thousands of similar entities update every frame and the Profiler shows that loop as the bottleneck.
- **Not when:** anything else. Moving a system to Jobs or ECS is an ADR.
- **Cost / risk:** a different programming model; harder to debug.
- Sources: [GPP](https://gameprogrammingpatterns.com/data-locality.html)
