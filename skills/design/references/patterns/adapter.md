# Adapter

Group: Structure and wrapping

- **Unity form:** a class that implements your own interface by calling a third-party SDK or asset (ads, analytics, IAP, input plugin).
- **Use when:** wrapping a third-party or legacy API so it can be swapped, or faked in tests.
- **Not when:** used in one place and will never be swapped or faked.
- **Add the next one:** one new adapter for the new provider.
- **Cost / risk:** one extra class per wrapped API.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/adapter)
