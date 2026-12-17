---
name: unity-dotween
description: Traps of the DOTween tweening plugin (DG.Tweening, Demigiant) in Unity — tweens outliving their objects, kill and autoKill, recycled tween references, Sequences, From tweens, time scale, awaiting tweens, modules and setup. Use when writing, changing or reviewing code that calls DO* shortcuts (DOMove, DOFade, DOScale…), DOTween.To, DOTween.Sequence, SetLink, Kill/DOKill, OnComplete or other DG.Tweening APIs.
---

# DOTween: traps

Checked against DOTween 1.3.045 (its documentation, December 2026). DOTween is an Asset Store / website plugin, usually under `Assets/Plugins/Demigiant/DOTween` (DOTween Pro adds `DOTweenPro`); its version is in the Utility Panel (**Tools → Demigiant → DOTween Utility Panel**) or the plugin's readme. Engine rules (async outliving its object, time scale) are in `.claude/skills/unity/SKILL.md` and still apply. The project's own conventions (a wrapper, IDs, default settings) win.

Each item: the rule, what goes wrong, the safe way.

## Tweens outlive their objects

- **A tween keeps running after its GameObject is disabled or destroyed.** It is updated by DOTween, not by the MonoBehaviour. On a destroyed target it fails (safe mode catches and logs it) and its `OnComplete` may never run or run against a dead object. → link every tween that can outlive its object: `.SetLink(gameObject)` kills it on destroy; `.SetLink(gameObject, LinkBehaviour.PauseOnDisableRestartOnEnable)` (or another `LinkBehaviour`) also reacts to disable. Or kill it in `OnDisable` / `OnDestroy`: `transform.DOKill()`, `DOTween.Kill(target or id)`, or a kept reference's `Kill()`.
- **`DOKill()` and `DOTween.Kill(target)` only find tweens whose target is that object.** Shortcuts set the target to the object they were called on (`transform.DOMove` → the transform, `image.DOFade` → the image, `material.DOColor` → the material). A `DOTween.To(...)` lambda tween has no target unless you call `.SetTarget(x)` or `.SetId(id)`. → kill by the same object the shortcut was called on, or give the tween an id.
- **Safe mode is not a fix.** It is on by default and turns destroyed-target errors into warnings, but the tween's callbacks and game state still misbehave; on iOS it also needs a stripping setting the docs name. Don't rely on it instead of `SetLink` or `Kill`.

## Kill, autoKill and references

- **A finished tween is killed by default** (`autoKill`). Calling `Restart`, `Rewind`, `PlayBackwards` or `Kill` on a stored reference after it completed does nothing or warns. → `.SetAutoKill(false)` for a tween you replay (for example a panel's show/hide), create it once, and kill it yourself when its owner is destroyed.
- **Don't start a new tween on the same property while the old one runs.** Two tweens on `transform.position` fight. → `transform.DOKill()` (or kill the stored reference) before starting the new one, or reuse one tween with `SetAutoKill(false)`.
- **Recycling:** if the project turned on recycling (`DOTween.Init(true, …)`, `DOTween.defaultRecyclable`, or the Utility Panel), a killed tween object is reused for a different tween. A stored reference can then control someone else's tween. → clear references when killed (`.OnKill(() => myTween = null)`) and check `myTween.IsActive()` before using one.

## Sequences and settings

- **Settings go on before the tween starts** (normally the next frame after creation, unless it is paused): `SetLoops`, `SetDelay`, `From` and most `Set*` calls have no effect later. `SetOptions` must come right after the creation call.
- **Inside a Sequence, the Sequence rules:** a nested tween's `SetUpdate`, `SetLink` and infinite loops are ignored; set them on the Sequence. Build a tween fully before inserting it; it is locked afterwards. A tween can be in only one Sequence, and nested tweens cannot be controlled on their own.
- **`From()` moves the target the moment that line runs**, not when the tween starts, so an object can jump on screen during a delay. → `From(value, setImmediately: false)` when that matters.
- **Infinite loops (`SetLoops(-1)`) never complete:** `OnComplete` never fires and `Complete()` does nothing. Kill them explicitly, or link them.

## Time and update

- **Tweens use scaled time:** at `Time.timeScale = 0` (pause menus) they freeze. → `.SetUpdate(true)` for UI and anything that must move while paused (on a Sequence, set it on the Sequence). `UpdateType.Fixed` for tweens that move physics bodies; independent update with `Fixed` does not run at time scale 0.
- `DOTween.timeScale` slows every tween, independent ones included; check it before blaming a single tween.

## Waiting for a tween

- `yield return tween.WaitForCompletion()` and `await tween.AsyncWaitForCompletion()` finish when the tween completes **or is killed**. Code after them must not assume the end state was reached; check it, or use `Kill(true)` (complete, then kill) where the end state matters.
- `AsyncWaitFor*` returns a `Task`; awaiting it after the object is destroyed has the usual async-lifetime problem. With UniTask, tweens are awaitable directly once the `UNITASK_DOTWEEN_SUPPORT` define is set (see the `unity-unitask` skill); follow how the project already awaits tweens.

## Setup and builds

- **Shortcuts for UI, physics, sprites, audio and TextMeshPro come from DOTween modules** chosen in the Utility Panel (**Setup DOTween**). A compile error such as `Image does not contain a definition for DOFade` usually means the module is off: tell the user to enable it there, don't write the shortcut yourself. Modules are switched by scripting defines the panel adds, so enabling one is a Project Settings change. If the project uses assembly definitions, the panel's **Add/remove ASMDEF** button and an asmdef reference may be needed: ask before changing either. After importing a DOTween update, **Setup DOTween** must be run again.
- DOTween's preferences (safe mode, recycling, autoKill default, log level) are set in the Utility Panel and used when `DOTween.Init()` is called without arguments (or on the first tween). Passing arguments to `Init` overrides them for the whole game: don't add or change an `Init` call without asking.
- **Capacity warnings** ("max Tweeners reached") mean many tweens alive at once, often unkilled infinite loops or leaks. Find the leak before raising `SetTweensCapacity`.
