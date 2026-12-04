# Naming Conventions (Unity)

## C#

| Element | Convention | Example |
|---|---|---|
| Namespace | `{Root}.{Feature}` | `MyGame.Combat` |
| Class, struct, enum, method, property | PascalCase | `WeaponData`, `FireRate` |
| Interface | `I` + PascalCase | `IDamageable` |
| Private / protected field | `_camelCase` | `_currentHealth` |
| Private static field | `s_camelCase` | `s_instanceCount` |
| Constant | PascalCase | `MaxPlayers` |
| Parameter, local | camelCase | `damageAmount` |
| Boolean | `is/has/can/should` prefix | `_isGrounded`, `CanJump` |
| C# event | past tense / noun | `Died`, `HealthChanged` |
| Event handler method | `Handle` + event | `HandleDied` |
| Async method | `Async` suffix | `LoadLevelAsync` |
| Test method | `Method_Condition_Result` | `Jump_WhenAirborne_IsIgnored` |

## Assemblies and folders

- Feature asmdef: `{Root}.{Feature}` (file `{Root}.{Feature}.asmdef`).
- Tests: `{Root}.{Feature}.Tests.EditMode`, `{Root}.{Feature}.Tests.PlayMode`.
- Editor code: `{Root}.{Feature}.Editor`.

```
Assets/_Project/
├── Core/                     # shared: GameDebug, event channels, interfaces, contracts
│   ├── Scripts/
│   └── Tests/EditMode/
├── Features/<Feature>/
│   ├── Scripts/              # runtime asmdef
│   ├── Editor/               # editor asmdef (optional)
│   ├── Data/                 # ScriptableObject assets
│   ├── Prefabs/  Art/  Audio/  UI/
│   └── Tests/EditMode/  Tests/PlayMode/
├── Scenes/
└── Settings/                 # URP assets, input actions
```

## Assets

| Asset | Pattern | Example |
|---|---|---|
| Prefab | PascalCase | `PlayerShip.prefab` |
| ScriptableObject asset | `{Name}{Type}` | `SwordWeaponData.asset` |
| Event channel asset | `{Event}Channel` | `PlayerDiedChannel.asset` |
| Scene | PascalCase | `MainMenu.unity` |
| Texture | `T_{Name}_{Suffix}` | `T_Rock_D.png` (D diffuse, N normal, M mask) |
| Material | `M_{Name}` | `M_Rock.mat` |
| Sprite / atlas | `S_{Name}` / `SA_{Name}` | `S_CoinIcon.png` |
| Audio | `SFX_{Name}` / `MUS_{Name}` | `SFX_Jump_01.wav` |
| Animation clip / controller | `A_{Name}` / `AC_{Name}` | `A_Player_Run.anim` |
| VFX prefab | `VFX_{Name}` | `VFX_Dust.prefab` |
| UXML / USS (if used) | PascalCase | `PauseMenu.uxml` |
