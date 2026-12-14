# Bug patterns (Spec axis)

Code that reads correctly in a diff and fails in play. The Spec axis checks the diff for these under (c), "looks implemented but wrong". A pattern is a finding only when its trigger can happen on a real path: name the path. Not tied to an engine; examples are C#.

- **Cost before check**: the player pays (currency, a rewarded ad, energy, a limited use, a cooldown) before the code checks the action can succeed, so they pay for nothing. → check first (the same check gates the button), then take the cost, then apply; the apply step still validates.
- **Repeated input**: a double tap or spam runs the action twice (two purchases, two requests, two rewards). → ignore input while the action is in progress.
- **Lock left on**: an input lock, busy flag, loading screen or disabled button set before an operation and cleared only on success. A failure or cancel leaves the game stuck. → clear it on success, failure and cancel.
- **Grant and save out of order**: a reward or currency change and its "claimed" flag are saved separately, so quitting between them grants twice or loses the reward. → change both, then save once; or save the flag first.
- **Handle overwritten**: a field holding something that must be released (subscription, timer, tween, loaded asset, shown popup) is reassigned or set to null without releasing the old one. It leaks, or can never be hidden. → release, then replace.
- **Late result**: an async result, timer or server reply is applied after its owner closed or was destroyed, or after a newer request replaced it. → before applying, check the owner is alive and the request is still the current one.
- **Failure lost in fire-and-forget**: a task nobody awaits (`_ = LoadAsync()`, `async void`) with code that can throw outside its `try`. The exception disappears and the game waits forever. → the whole body inside `try` with logging, or an owner that observes the task.
- **Stale time**: state that depends on time (cooldown, daily reset, energy refill, event window) is changed by an operation that uses a cached or last-known time. Windows shrink or get skipped. → pass the current time into every operation that changes it, from one clock.
- **Tested but unreachable**: behaviour covered by a test or by code, but every real caller path is blocked by a guard or a flag that is never set. → report it as unfinished, naming the guard.
