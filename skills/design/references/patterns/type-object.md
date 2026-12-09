# Type Object

Group: Kinds, variants and modifiers

- **Unity form:** a ScriptableObject class (`EnemyType`, `WeaponData`) holding the data that defines a kind; each instance references its type and keeps its own runtime state.
- **Use when:** 4+ kinds and more coming that differ mostly in data (stats, icons, prefabs, sounds); designers create new kinds.
- **Not when:** a few fixed kinds: `enum` + `switch`. Kinds differ in behaviour, not data: Strategy.
- **Add the next one:** one new asset, no code.
- **Cost / risk:** assets to manage; never write runtime state into the ScriptableObject (it is shared, and in the editor the change persists).
- Sources: [GPP](https://gameprogrammingpatterns.com/type-object.html)
