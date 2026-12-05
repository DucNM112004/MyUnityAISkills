---
summary: Lofelt Nice Vibrations (preset haptics), possibly alongside a simple vibration package.
---

## Rules

- [ ] Use presets for feel-table haptics (light for frequent events, heavy only for big moments); never on every coin/hit tick.
- [ ] Respect the game's vibration setting before playing any haptic.
- [ ] Check the installed Nice Vibrations version's API before writing calls `[UNVERIFIED]`; follow existing call sites in the project first.

## Patterns

Find an existing haptic call in the project (`grep -rn "HapticPatterns\|NiceVibrations" Assets/<code root>`) and copy its style.

## Translate

| Flow skill examples show | Write instead |
|---|---|
| "plugin haptics call" | the project's existing Nice Vibrations wrapper/call style |

## Detect

- `Lofelt.NiceVibrations` assembly or folder exists.
