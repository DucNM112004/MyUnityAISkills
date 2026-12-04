---
name: unity-ugui
description: Build Unity uGUI screens, HUDs, popups, menus and scrolling lists with a presenter pattern, TextMeshPro, safe-area handling, pooled list items and allocation-free updates. Use when creating or changing any in-game UI (health bar, HUD, shop, inventory, settings, pause menu, dialogs, leaderboards) in a uGUI/Canvas project.
---

# uGUI

Read `docs/ProjectConfig.yaml` (`unity.ui_system` should be `uGUI` or `Mixed`) and the feature spec. UI code lives in the feature's assembly (`references: UnityEngine.UI, Unity.TextMeshPro`).

## Pattern: View + Presenter

```
Model (plain C# / SO data / event channels)  →  Presenter (plain C#)  →  View (MonoBehaviour on the prefab)
```

- **View**: only serialized references to UI components plus methods like `SetHealth(float normalized, string label)` and C# events for clicks. No game logic.
- **Presenter**: subscribes to the model, formats values, calls the view, handles view events. Plain C#, tested in EditMode with a fake view interface.
- The screen's MonoBehaviour (or a composition root) creates the presenter in `Awake`/`OnEnable` and disposes it in `OnDisable`.

```csharp
public interface IHealthBarView
{
    void SetFill(float normalized);
    void SetLabel(string text);
}

public sealed class HealthBarPresenter : IDisposable
{
    private readonly Health _health;
    private readonly IHealthBarView _view;

    public HealthBarPresenter(Health health, IHealthBarView view)
    {
        _health = health;
        _view = view;
        _health.Changed += HandleChanged;
        HandleChanged(_health.Current);
    }

    private void HandleChanged(int current)
    {
        _view.SetFill(_health.Max > 0 ? (float)current / _health.Max : 0f);
        _view.SetLabel(current.ToString());   // only on change, not per frame
    }

    public void Dispose() => _health.Changed -= HandleChanged;
}

public sealed class HealthBarView : MonoBehaviour, IHealthBarView
{
    [SerializeField] private Image _fill;          // Image Type: Filled
    [SerializeField] private TMP_Text _label;

    public void SetFill(float normalized) => _fill.fillAmount = normalized;
    public void SetLabel(string text) => _label.SetText(text);
}
```

Update UI **on change events**, never by polling in `Update`. For per-frame numbers (timers), use `TMP_Text.SetText("{0:0}", value)`, which avoids string allocation.

## Buttons

```csharp
[SerializeField] private Button _playButton;

private void OnEnable() => _playButton.onClick.AddListener(HandlePlay);
private void OnDisable() => _playButton.onClick.RemoveListener(HandlePlay);
```

Wire listeners in code (searchable, reviewable), not in the Inspector's OnClick list, unless a designer owns that wiring.

## Canvas setup

- Canvas Scaler: **Scale With Screen Size**, reference resolution from the GDD (e.g. 1080×1920 portrait), match 0.5 (or 1 for portrait-first games, 0 for landscape-first).
- **Split canvases** by update frequency: static frame, frequently changing HUD, popups. Any change rebuilds the whole canvas it's on.
- Turn off **Raycast Target** on every Graphic that isn't clickable (labels, decorations, backgrounds).
- Hide screens with a `CanvasGroup` (`alpha = 0`, `interactable = false`, `blocksRaycasts = false`) or by disabling the Canvas component, not by toggling many GameObjects each frame.
- Mobile notches: put content under a `SafeArea` RectTransform that applies `Screen.safeArea` to its anchors (re-apply when the safe area or orientation changes).
- Use one `EventSystem` with the Input System UI Input Module.

## Lists

- Up to ~30 items: instantiate item prefabs into a `VerticalLayoutGroup` + `ContentSizeFitter` once, and reuse (pool) them on refresh instead of destroying.
- Long lists (inventory, leaderboard): a recycled scroll view (only visible rows exist). Disable layout groups on the scrolled content and position rows manually; layout rebuilds are the main uGUI cost.

## Animation and feel

- Screen transitions and button feedback come from the spec's feel table: fade/scale with the tween library (`unity-game-feel`) on **unscaled time** so they work while paused.
- Button press: small scale punch + click SFX, at least. Disabled buttons look disabled.

## Text

- TextMeshPro only (`TMP_Text`). Create font assets with the character sets the game needs (localisation!) and a fallback font.
- No hard-coded user-facing strings in code when localisation is planned: keep keys in data.

## Tests

- Presenter logic in EditMode with a fake `IHealthBarView` that records calls.
- One PlayMode smoke test per screen prefab if it has complex wiring: instantiate, assert no missing references.

## Rules

- `[SerializeField] private` references; validate them in `OnValidate` or `Awake`.
- No `GetComponent`/`Find` in UI update paths. No string building per frame.
- Every `AddListener`/`+=` has a matching remove in `OnDisable`/`Dispose`.
