# Composite

Group: Structure and wrapping

- **Unity form:** a node interface with children (behaviour-tree nodes, nested menus, a quest with sub-objectives). The Transform hierarchy is already one.
- **Use when:** a tree where a group must act like a single item.
- **Not when:** a flat list.
- **Add the next one:** one new node type.
- **Cost / risk:** recursion; saving a tree needs `[SerializeReference]` or custom serialization.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/composite)
