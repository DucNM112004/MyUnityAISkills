---
summary: Game code has no asmdefs and compiles into Assembly-CSharp (Editor code into Assembly-CSharp-Editor).
---

## Rules

- [ ] Do not add asmdefs to game code folders: one asmdef would cut those scripts off from the rest of Assembly-CSharp and break compilation. Changing this needs an ADR and a planned migration.
- [ ] Editor-only code lives in a folder named `Editor` (or inside `#if UNITY_EDITOR`), so it compiles into Assembly-CSharp-Editor.
- [ ] Organise by feature folder and namespace instead of assemblies; keep cross-feature calls through events/interfaces anyway.
- [ ] A change anywhere recompiles the whole assembly: batch edits, then let the Editor compile once.

## Patterns

New feature = new folder under the code root (e.g. `Assets/_Root/Scripts/<Feature>/`) with the project's root namespace. No `.asmdef` files.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| "Scaffold the feature module with asmdefs" | Create the feature folder only |
| `{Root}.{Feature}` assembly references | Nothing: everything is in Assembly-CSharp |
| Test asmdef referencing the feature assembly | See the testing convention |

## Detect

- No `.asmdef` under the code roots; `Assembly-CSharp.csproj` contains the game scripts.
