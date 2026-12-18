#!/usr/bin/env bats
# Smoke tests against the freshly built image ($IMAGE is set by the CI template).

@test "--help prints usage" {
  run docker run --rm "$IMAGE" --help
  [ "$status" -eq 0 ]
  [[ "$output" == *"Usage: renovate-validator"* ]]
}

@test "runs the bundled example and writes a JUnit report" {
  run docker run --rm --user "$(id -u)" -v "$PWD/examples:/work" "$IMAGE" \
    test --config preset.json --cases cases --junit out/junit.xml
  [ "$status" -eq 0 ]
  [ -f examples/out/junit.xml ]
  rm -rf examples/out
}
