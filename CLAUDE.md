# Unity Claude Skills

AI-first Unity game development skills for Claude Code.

## Workspace Layout
- Unity project should be in `./MyGameUnity/` (or sibling folder)
- Always read `docs/ProjectConfig.yaml` if it exists

## Non-Negotiable Unity Rules
- Use [SerializeField] private only — never public fields for Inspector
- Cache all component references in Awake() or Start()
- Prefer ScriptableObjects for data and configuration
- Game feel (VFX, SFX, camera, feedback) must be considered before writing gameplay code

## How to Use These Skills
- Start with `/grill-feature` for new ideas
- Use `/implement-feature` for full feature loop
- Prefer user-invoked commands over automatic triggering