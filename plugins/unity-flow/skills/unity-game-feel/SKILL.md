---
name: unity-game-feel
description: Add juice and game feel to Unity gameplay events — screen shake, hitstop, tweens, squash/stretch, particles, audio variation, haptics, shader flashes — driven by the feature spec's feel table. Use for "add juice", "make this feel better", "make the hit impactful", "add screen shake/particles/tween", or any feel, polish or feedback work.
---

# Unity Game Feel

Read first: the feature spec's **Game feel** table (source of truth), `docs/GDD.md` feel baseline, and `feel_tools` in `docs/ProjectConfig.yaml`.

## Principles

- **Rule of three:** every meaningful event gets at least visual + audio + kinesthetic (camera, object motion, hitstop or haptics).
- **Sensation first:** name the sensation (weight, sharpness, elasticity, friction…) before choosing effects. See [references/gamefeel-theory.md](references/gamefeel-theory.md).
- **Sync the envelope:** attack and release times match across channels. If the SFX tails over 0.3 s, the shake damps over 0.3 s.
- **Exaggerate, then dial back** with the team in Play Mode.
- **Everything tunable lives in data** (a `FeelProfile` ScriptableObject), never literals in gameplay code.
- **Feel code is cheap code:** pooled, allocation-free, killed on disable.

## Implementation order per event

audio → VFX → camera → object tween / squash → hitstop → haptics.

## Library references

| `feel_tools.tweening` | Read |
|---|---|
| `dotween` | [references/dotween.md](references/dotween.md) |
| `primetween` | [references/primetween.md](references/primetween.md) |
| `none` | the patterns below (Awaitable + unscaled time) |

Shader-driven feel (hit flash, dissolve, outline): [references/shaders-as-feel.md](references/shaders-as-feel.md).

## Feel profile (data)

```csharp
using UnityEngine;

namespace MyGame.Core.Feel
{
    [CreateAssetMenu(fileName = "FeelProfile", menuName = "MyGame/Feel/Feel Profile")]
    public sealed class FeelProfile : ScriptableObject
    {
        [Header("Camera")]
        [SerializeField, Range(0f, 1f)] private float _shakeTrauma = 0.3f;

        [Header("Time")]
        [SerializeField, Min(0f)] private float _hitstopSeconds = 0.05f;

        [Header("Object")]
        [SerializeField] private Vector3 _punchScale = new(0.2f, 0.2f, 0f);
        [SerializeField, Min(0f)] private float _punchSeconds = 0.15f;

        [Header("Audio")]
        [SerializeField] private AudioClip[] _clips;
        [SerializeField, Range(0f, 0.5f)] private float _pitchVariance = 0.1f;

        public float ShakeTrauma => _shakeTrauma;
        public float HitstopSeconds => _hitstopSeconds;
        public Vector3 PunchScale => _punchScale;
        public float PunchSeconds => _punchSeconds;
        public AudioClip[] Clips => _clips;
        public float PitchVariance => _pitchVariance;
    }
}
```

## Hitstop (works at timeScale 0, overlap-safe)

`Awaitable.WaitForSecondsAsync` uses **scaled** time, so it never finishes while `Time.timeScale == 0`. Track unscaled time instead:

```csharp
using UnityEngine;

namespace MyGame.Core.Feel
{
    public sealed class Hitstop : MonoBehaviour
    {
        private float _resumeAt;
        private float _savedTimeScale = 1f;
        private bool _isActive;

        public void Trigger(float seconds)
        {
            if (seconds <= 0f) return;
            if (!_isActive)
            {
                _savedTimeScale = Time.timeScale;
                Time.timeScale = 0f;
                _isActive = true;
            }
            _resumeAt = Mathf.Max(_resumeAt, Time.unscaledTime + seconds);
        }

        private void Update()   // Update still runs at timeScale 0
        {
            if (_isActive && Time.unscaledTime >= _resumeAt)
            {
                Time.timeScale = _savedTimeScale;
                _isActive = false;
            }
        }

        private void OnDisable()
        {
            if (_isActive)
            {
                Time.timeScale = _savedTimeScale;
                _isActive = false;
            }
        }
    }
}
```

If the game also has a pause menu that sets `timeScale`, route both through one time-scale service so they don't overwrite each other.

## Camera shake (trauma model, no library)

Shake strength = trauma²; trauma decays linearly. Apply to a **child** of the camera rig so it never fights camera follow code. With Cinemachine (`feel_tools.camera: cinemachine`), use an Impulse Source/Listener instead.

```csharp
using UnityEngine;

namespace MyGame.Core.Feel
{
    public sealed class CameraShake : MonoBehaviour
    {
        [SerializeField] private float _maxOffset = 0.5f;
        [SerializeField] private float _maxRollDegrees = 3f;
        [SerializeField] private float _decayPerSecond = 1.5f;
        [SerializeField] private float _frequency = 25f;

        private float _trauma;
        private float _seed;

        private void Awake() => _seed = Random.value * 100f;

        public void AddTrauma(float amount) => _trauma = Mathf.Clamp01(_trauma + amount);

        private void LateUpdate()
        {
            if (_trauma <= 0f)
            {
                transform.localPosition = Vector3.zero;
                transform.localRotation = Quaternion.identity;
                return;
            }

            var shake = _trauma * _trauma;
            var t = Time.unscaledTime * _frequency;
            transform.localPosition = new Vector3(
                _maxOffset * shake * (Mathf.PerlinNoise(_seed, t) * 2f - 1f),
                _maxOffset * shake * (Mathf.PerlinNoise(_seed + 1f, t) * 2f - 1f),
                0f);
            transform.localRotation = Quaternion.Euler(0f, 0f,
                _maxRollDegrees * shake * (Mathf.PerlinNoise(_seed + 2f, t) * 2f - 1f));

            _trauma = Mathf.Max(0f, _trauma - _decayPerSecond * Time.unscaledDeltaTime);
        }
    }
}
```

## Audio with variation

```csharp
public void PlayOneShot(FeelProfile profile, AudioSource source)
{
    var clips = profile.Clips;
    if (clips == null || clips.Length == 0) return;
    source.pitch = 1f + Random.Range(-profile.PitchVariance, profile.PitchVariance);
    source.PlayOneShot(clips[Random.Range(0, clips.Length)]);
}
```

Avoid identical back-to-back clips for frequent events (footsteps, coins): pick a random clip different from the last one.

## Pooling VFX and floating text

Use Unity's built-in `UnityEngine.Pool.ObjectPool<T>`:

```csharp
using UnityEngine;
using UnityEngine.Pool;

namespace MyGame.Core.Feel
{
    public sealed class VfxPool : MonoBehaviour
    {
        [SerializeField] private ParticleSystem _prefab;
        [SerializeField, Min(0)] private int _prewarm = 8;

        private ObjectPool<ParticleSystem> _pool;

        private void Awake()
        {
            _pool = new ObjectPool<ParticleSystem>(
                createFunc: () =>
                {
                    var ps = Instantiate(_prefab, transform);
                    var main = ps.main;
                    main.stopAction = ParticleSystemStopAction.Callback;
                    ps.gameObject.AddComponent<ReturnToPool>().Init(this, ps);
                    return ps;
                },
                actionOnGet: ps => ps.gameObject.SetActive(true),
                actionOnRelease: ps => ps.gameObject.SetActive(false),
                actionOnDestroy: ps => Destroy(ps.gameObject),
                defaultCapacity: _prewarm);

            var warm = new ParticleSystem[_prewarm];
            for (var i = 0; i < _prewarm; i++) warm[i] = _pool.Get();
            for (var i = 0; i < _prewarm; i++) _pool.Release(warm[i]);
        }

        public void Play(Vector3 position)
        {
            var ps = _pool.Get();
            ps.transform.position = position;
            ps.Play();
        }

        public void Release(ParticleSystem ps) => _pool.Release(ps);
    }

    // Separate file: ReturnToPool.cs
    public sealed class ReturnToPool : MonoBehaviour
    {
        private VfxPool _owner;
        private ParticleSystem _system;

        public void Init(VfxPool owner, ParticleSystem system)
        {
            _owner = owner;
            _system = system;
        }

        private void OnParticleSystemStopped() => _owner.Release(_system);
    }
}
```

## Tween cleanup

Kill tweens in `OnDisable` (pooled objects are disabled, not destroyed) and `OnDestroy`. Library specifics are in the references. Without a library, link every Awaitable to `destroyCancellationToken`.

## Haptics (mobile)

Short and rare: haptics on every coin numbs the player. Start with a light impact on landings/hits and a strong one only for big moments. Always respect a settings toggle. `Handheld.Vibrate()` is the only built-in call and is coarse; for controlled impacts, use a plugin (`feel_tools.haptics`) and mark the API `[UNVERIFIED]` until checked against its docs.

## After implementing

- Update the spec's feel table with the values used and status.
- Test feel *values* in EditMode (profile defaults in range, hitstop restores timeScale). Feel *quality* needs a human play-test: tell the user what to try.
