# Dependency Injection

Group: Access to services

- **Unity form:** pass references in: Inspector fields, an `Init(...)` method, constructors for plain classes. A container (VContainer, Zenject) only if the project already has one.
- **Use when:** always, in its plain form: this is the default "reference passed in".
- **Not when:** adding a container for one feature.
- **Cost / risk:** plain form: wiring by hand. Container: setup and "where does this come from?" questions.
- Sources: [UDP](https://www.unitydesignpatterns.com/patterns/dependencyinjection)
