# Double Buffer

Group: Performance

- **Unity form:** two arrays: read the current one, write the next, swap at the end of the step.
- **Use when:** many objects update from each other's state and the result must not depend on update order (cellular automata, simultaneous turn resolution).
- **Not when:** objects don't read each other's state during the update.
- **Cost / risk:** twice the memory for that state.
- Sources: [GPP](https://gameprogrammingpatterns.com/double-buffer.html)
