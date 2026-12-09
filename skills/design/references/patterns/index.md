# Game programming patterns for Unity: index

What `/design` offers: the simple default for each situation (option A), and the patterns it may upgrade to when a signal appears. Read this index only; open a pattern's file (in this folder) only when its signal matches.

Sources, for the user to read more: [Game Programming Patterns](https://gameprogrammingpatterns.com/contents.html) (GPP) and [Unity Design Patterns](https://www.unitydesignpatterns.com/) (UDP). The pattern files are short summaries for Unity, not text from either site.

## Defaults (option A)

| Situation | Default (simple) | Upgrades (signals below) |
|---|---|---|
| Tunable values | `[SerializeField]` field on the MonoBehaviour, tuned in the Inspector | Shared by many objects, or designers need several value sets → ScriptableObject (Flyweight) |
| Notifying other systems | Direct reference, or a C# `event` on the component (Observer) | Event channel, Event Queue, Mediator |
| Behaviour variants | `enum` + `switch` | Type Object (data differs), Strategy (behaviour differs), Subclass Sandbox, Decorator |
| States | `enum` + `switch` in `Update` | State |
| Logic | Directly in the MonoBehaviour that owns it | Complex, or reused elsewhere → plain C# class with no `UnityEngine` dependency |
| Saved data | Fields on the MonoBehaviour | Written to the save file → a plain `[Serializable]` data class, separate from behaviour; Memento if it must also restore |
| Creating objects | `Instantiate` / `Destroy` of a prefab | Factory, Builder, Object Pool |
| Global access | Reference wired in the Inspector or passed in (Dependency Injection, plain form) | Singleton / Service Locator, the way the project already does it |
| Interfaces | Don't create one | 2+ real implementations exist (a test fake counts) |
| Anything else | The shape of the nearest existing feature | Any pattern below whose signal appears |

## Signal → pattern

Each signal is in game terms: ask it as a question when the spec and code don't already answer it.

| Signal (game terms) | Pattern | File |
|---|---|---|
| Undo/redo, replays, input rebinding, player and AI issue the same actions, inputs sent over the network | Command | `command.md` |
| Checkpoints, rewind, restoring a complex state | Memento | `memento.md` |
| Other systems react (UI, audio, VFX, quests, analytics), and the source shouldn't know them | Observer | `observer.md` |
| Sender and receiver live in different scenes/prefabs; many unrelated listeners | Event channel | `event-channel.md` |
| Events must be handled later, batched or deduplicated | Event Queue | `event-queue.md` |
| Several objects coordinate tightly in one scenario (encounter, shop, dialogue) | Mediator | `mediator.md` |
| Many kinds that differ mostly in data; designers add new kinds | Type Object | `type-object.md` |
| Behaviour (not just data) differs per kind, or swaps at runtime | Strategy | `strategy.md` |
| Many subclasses need the same set of engine operations | Subclass Sandbox | `subclass-sandbox.md` |
| Upgrades/buffs/modifiers stack in any combination | Decorator | `decorator.md` |
| More than 3 states with enter/exit logic | State | `state.md` |
| Creation needs setup, or the type is picked at runtime from data | Factory | `factory.md` |
| An object is assembled from many optional parts in steps | Builder | `builder.md` |
| Constant spawning, and the Profiler shows GC or `Instantiate` spikes | Object Pool | `object-pool.md` |
| A tree of items treated like one item (behaviour tree, quest with sub-goals) | Composite | `composite.md` |
| Wrapping a third-party SDK or an old system behind your own interface | Adapter | `adapter.md` |
| Callers repeat the same multi-step calls into a subsystem | Facade | `facade.md` |
| An expensive or remote resource needs lazy loading, caching or an access guard | Proxy | `proxy.md` |
| One global service (audio, save), the way the project already does it | Singleton / Service Locator / Dependency Injection | `singleton.md`, `service-locator.md`, `dependency-injection.md` |
| A UI screen shows and edits game data | MVP | `mvp.md` |
| An expensive derived value is read more often than its inputs change | Dirty Flag | `dirty-flag.md` |
| Many objects ask "what is near me?" every frame | Spatial Partition | `spatial-partition.md` |
| Thousands of similar entities updated every frame | Data Locality | `data-locality.md` |
| Many objects update from each other's state, and update order must not matter | Double Buffer | `double-buffer.md` |

- **Access to services:** pick the one the project already uses. Changing the approach for the whole project is an ADR, not a feature design.
- **Performance patterns** (Object Pool, Dirty Flag, Spatial Partition, Data Locality, Double Buffer) need a Profiler reading or a stated scale, not a guess.

## Already built into Unity: use, don't rebuild

| Pattern | In Unity |
|---|---|
| Game Loop | The player loop. Never write your own. |
| Update Method | `Update` / `FixedUpdate` / `LateUpdate`. With hundreds of objects, one manager looping over a list can beat hundreds of `Update` calls. |
| Component | GameObject + MonoBehaviours. Keep each component to one job. |
| Prototype | Prefabs and prefab variants; `Instantiate` clones. Use a variant when kinds share a base and differ in a few overrides. |
| Flyweight | Shared data in a ScriptableObject, `sharedMaterial` / `sharedMesh`, GPU instancing for many copies. |
| Bytecode | Rarely worth building. Prefer data (ScriptableObjects) or an existing visual-scripting package for designer-authored logic. |

## Adding a pattern

Copy `_template.md` to `<kebab-name>.md`, fill it in, and add a row to the table above.
