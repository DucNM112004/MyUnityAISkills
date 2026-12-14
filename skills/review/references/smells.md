# Smell baseline (Standards axis)

Fowler, _Refactoring_, ch. 3, plus a few failure and hygiene smells at the end. These rules bind it:

- **The project overrides.** A documented standard always wins; where it endorses something the baseline would flag, suppress the smell.
- **Always a judgement call.** Each smell is a labelled heuristic ("possible Feature Envy"), never a hard violation. Skip anything tooling already enforces (formatters, linters, hooks).
- **Speculative Generality is checked against the spec's `## Design`:** an abstraction the chosen design names is not speculative; one it doesn't name is.

- **Mysterious Name**: a name that doesn't reveal what it does or holds. → rename; if no honest name comes, the design is murky.
- **Duplicated Code**: the same logic shape in more than one hunk or file. → extract the shared shape.
- **Feature Envy**: a method that reaches into another object's data more than its own. → move it to the data.
- **Data Clumps**: the same few fields/params keep travelling together. → bundle them into one type.
- **Primitive Obsession**: a primitive standing in for a domain concept. → give it a small type.
- **Repeated Switches**: the same `switch`/`if`-cascade on the same type recurs. → polymorphism or one shared map.
- **Shotgun Surgery**: one logical change forces scattered edits. → gather what changes together.
- **Divergent Change**: one file edited for several unrelated reasons. → split by reason to change.
- **Speculative Generality**: abstraction or hooks the spec doesn't need. → inline until a real need shows.
- **Message Chains**: long `a.b().c().d()` navigation. → hide the walk behind one method.
- **Middle Man**: a class that mostly delegates. → call the real target.
- **Refused Bequest**: a subtype that ignores most of what it inherits. → composition.
- **Swallowed Failure**: an empty `catch`, or one that only returns a default without logging; a catch-all around a large block. → catch what this code can recover from, log once with context, or let it propagate; an intended ignore gets a one-line reason.
- **Unowned Async**: `async void` outside an event handler, or a started task nobody awaits or observes. → await it, or give it an owner that observes failures (see "Failure lost in fire-and-forget" in `defects.md` when it can throw).
- **Dead Code**: unused members, commented-out code or leftover debug logs added in the diff. → delete them; git keeps the history.
- **Ownerless TODO**: a `TODO` / `FIXME` with no name, ticket or spec link. → name the owner, or move it to the spec's Open questions.
- **Flag Argument**: a boolean parameter that switches what a method does (`Load(path, true)`). → two methods named for their intent.
