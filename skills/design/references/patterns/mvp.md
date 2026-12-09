# MVP

Group: UI

- **Unity form:** Model: a plain C# class with the data and change events. View: a MonoBehaviour holding the UI references (uGUI or UI Toolkit), no game logic. Presenter: listens to the model, updates the view, forwards view input to the model.
- **Use when:** a screen shows and edits game data (inventory, shop, character stats); the logic should be testable without UI; the same data appears in several views.
- **Not when:** a simple HUD label updated by one event.
- **Add the next one:** a new view reuses the model; a new screen is three small classes.
- **Cost / risk:** three classes per screen.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/mvp)
