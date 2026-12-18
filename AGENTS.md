# renovate-validator

CLI that unit-tests Renovate regex custom managers against JSON fixtures and writes JUnit XML
(for GitLab `artifacts:reports:junit` and similar). Optionally runs `renovate-config-validator` first.

- [README.md](README.md): usage, fixture format, CI snippets, limitations.
- [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md): dev commands and guidelines.

## Layout

- `bin/renovate-validator.mjs`: CLI (arg parsing, optional validator step, console output, exit code).
- `src/engine.mjs`: approximation of Renovate's regex manager (`managerFilePatterns`, `matchStrings`).
- `src/runner.mjs`: loads fixtures, produces `{ suite, name, failure, time }` results.
- `src/junit.mjs`: JUnit XML writer.
- `src/json5.mjs`: dependency-free JSON5 parser, used for `.json5` configs.
- `test/`: `node:test` unit tests and `image.bats` (Docker smoke test, needs `$IMAGE`).
- `examples/`: sample preset + fixtures; also the CI integration test (`npm run example`).

## Commands

- `npm test`: unit tests. Run before declaring a change done.
- `npm run example`: runs the example suite and writes `reports/junit.xml`.
- Image: `docker build -t renovate-validator:dev . && IMAGE=renovate-validator:dev npx bats test/image.bats`.

## Rules

- No runtime dependencies; Node built-ins only, plain ESM (`.mjs`), Node >= 20.
- Behavior changes need a test in `test/`; new fixture features need an example in `examples/cases/`.
- The engine uses JS `RegExp`, Renovate uses RE2. Keep the README "Limitations" section accurate
  when changing matching behavior (strategies, templates, dedupe).
- Fixture format is public API: don't rename keys (`manager`, `matchingFiles`, `nonMatchingFiles`,
  `cases[].name/content/expected`) without a major version bump.
- JUnit output must stay valid for GitLab: one `<testsuite>` per fixture, `<failure>` on failed cases.
- CI mirrors `m13tLabs/ai-agent-for-gitlab` and reuses `m13tLabs/gh-actions-templates`
  (`docker-ci.yml`, `docker-release.yml`). Keep `build-result` as the single required check.
- `examples/preset.json` is a copy of the m13t Renovate preset; keep it passing, don't tailor it to the tool.
