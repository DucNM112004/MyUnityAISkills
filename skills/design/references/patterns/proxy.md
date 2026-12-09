# Proxy

Group: Structure and wrapping

- **Unity form:** a stand-in with the same interface as the real object: lazy Addressables loading, a cached remote data service, a guard that logs or checks access.
- **Use when:** the real object is expensive to load, remote, or needs access control.
- **Not when:** the real object is cheap and local.
- **Add the next one:** one new proxy for the new resource.
- **Cost / risk:** hidden latency and stale-cache bugs.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/proxy)
