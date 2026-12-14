# Architecture map: <project>

Checked: YYYY-MM-DD at <short commit> · written by `/map`

<!-- What exists now and how it connects. Rules live in CLAUDE.md, .claude/rules/ and docs/standards/; decisions and their reasons in docs/adr/; terms in docs/GLOSSARY.md. Link them, don't repeat them. Refresh one area with /map <area>. -->

## Lookup

| To find… | Section | Owner |
|---|---|---|
| where the game starts | [Startup and scenes](#startup-and-scenes) | `Assets/_Game/Core/Bootstrap.cs` |
| how to save a new value | [State and saving](#state-and-saving) | `SaveService` |

## <Area>

Status: Traced · Checked: YYYY-MM-DD

- **Owner:** `path/File.cs`: `Type`, one line of what it is responsible for
- **Plug in:** where new code connects (`add a field to SaveData, register it in SaveService.Register`)
- **Lifecycle:** created by …, initialised in …, depends on … being ready, torn down …
- **Example:** `path/Feature.cs` (feature `<name>`): one line on how it uses this area
- **Links:** ADR 0003 · `.claude/rules/<area>.md` · glossary term

<!-- Located: say what is missing ("owner found, how screens close not followed").
     Absent: "searched: <terms>, nothing found". -->

## Open questions

- <question> — who answers
