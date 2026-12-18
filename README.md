# renovate-validator

<p align="center"><img src="assets/logo.svg" width="420" alt="renovate-validator"></p>

Unit-test your Renovate **regex custom managers** against fixtures, and get a **JUnit report** your CI understands (GitLab test reports, GitHub, Jenkins, ...). Optionally runs `renovate-config-validator` first, so schema validation and behavior tests are one step with one report.

`renovate-config-validator` tells you a config is *valid*. It does not tell you that your `matchStrings` actually extract `3.14.0` from `HELM_VERSION="3.14.0"`. This does.

## Usage

```sh
npx @m13t/renovate-validator test --config default.json --cases tests/cases --junit reports/junit.xml
```

| Option | |
|---|---|
| `-c, --config` | Renovate preset/config with `customManagers` (`.json` or `.json5`) |
| `-t, --cases` | fixture file or directory of `*.json` |
| `-j, --junit` | write a JUnit XML report |
| `--validate` | run `renovate-config-validator --strict --no-global` first (needs Renovate installed) |

Exit code is `1` if anything fails.

### Fixtures

```json
{
  "manager": "Dockerfiles",
  "matchingFiles": ["Dockerfile", "app.Dockerfile"],
  "nonMatchingFiles": ["docker-compose.yml"],
  "cases": [
    {
      "name": "ENV with quoted value",
      "content": "# renovate: datasource=github-releases depName=helm/helm\nENV HELM_VERSION=\"3.14.0\"\n",
      "expected": [{ "datasource": "github-releases", "depName": "helm/helm", "currentValue": "3.14.0" }]
    }
  ]
}
```

- `manager` is a case-insensitive regex matched against the manager's `description`, so give each custom manager a unique description.
- `expected` lists dependencies in match order. Only the fields you list are compared; the number of dependencies must match.
- `managerFilePatterns` (or legacy `fileMatch`) entries may be `/regex/` or globs.

See [examples/](examples/) for a complete preset with fixtures.

## GitLab CI

```yaml
Renovate Tests:
  stage: test
  image:
    name: ghcr.io/m13tlabs/renovate-validator:latest
    entrypoint: [""]
  script:
    - node /app/bin/renovate-validator.mjs test --config default.json --cases tests/cases --junit reports/junit.xml
  artifacts:
    when: always
    reports:
      junit: reports/junit.xml
```

Or with Node: `npx --yes renovate-validator test ...`. To also run schema validation, use the Renovate image and `npx` the validator there:

```yaml
  image: { name: ghcr.io/renovatebot/renovate:latest, entrypoint: [""] }
  script:
    - npx --yes renovate-validator test --validate -c default.json -t tests/cases -j reports/junit.xml
```

## GitHub Actions

```yaml
- run: npx --yes renovate-validator test -c default.json -t tests/cases -j reports/junit.xml
```

## Limitations

- Matching uses JavaScript `RegExp`; Renovate uses RE2. Patterns using features RE2 lacks (lookaheads, backreferences) are rejected by Renovate but accepted here, and the reverse is rare. `--validate` catches the former.
- Only `customType: "regex"` with the default `any` matching strategy is supported. `recursive`/`combination` strategies and the `*Template` options are not evaluated yet.
- Overlapping `matchStrings` that report the same dependency are de-duplicated.

## Development

See [CONTRIBUTING](.github/CONTRIBUTING.md). MIT licensed.
