---
summary: uGUI (Canvas) with TextMeshPro, view + presenter.
---

## Rules

- [ ] Views only hold references and expose setters/events; logic in presenters or the feature's core.
- [ ] Update UI on change events, never by polling every frame; per-frame numbers use `TMP_Text.SetText` with format args.
- [ ] Raycast Target off on non-interactive graphics; split canvases by update frequency; hide with `CanvasGroup`.
- [ ] Button listeners added and removed in code (`AddListener`/`RemoveListener`) in matching lifecycle hooks.

## Patterns

`unity-ugui` skill.

## Translate

If the project has its own popup/screen framework (e.g. a `Popups` system), use it instead of creating screens from scratch: find an existing popup and follow it.

## Detect

- `com.unity.ugui`; `Canvas` prefabs; `TMP_Text` usage.
