# Contributing

Bug reports and feature requests go to the [issue tracker](https://github.com/m13tLabs/renovate-validator/issues).
Please search it first, and include the Renovate preset snippet and fixture that reproduce the problem.

## Development

```sh
npm test            # unit tests (node:test, no dependencies)
npm run example     # run the bundled example fixtures and write reports/junit.xml
```

Image smoke tests (need Docker and [bats](https://github.com/bats-core/bats-core)):

```sh
docker build -t renovate-validator:dev .
IMAGE=renovate-validator:dev bats test/image.bats
```

## Guidelines

- The runtime has no dependencies. Keep it that way; use Node built-ins.
- Behavior changes need a test in `test/`. New fixture features need an example in `examples/cases/`.
- `src/engine.mjs` approximates Renovate's regex manager with JS `RegExp` (Renovate uses RE2). Document any known difference in the README.
