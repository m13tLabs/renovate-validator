#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { loadSuites, runSuites } from '../src/runner.mjs';
import { toJUnit } from '../src/junit.mjs';
import { parseJson5 } from '../src/json5.mjs';

const USAGE = `Usage: renovate-validator test --config <preset.json> --cases <dir|file> [options]

Options:
  -c, --config <file>   Renovate preset/config containing customManagers (required)
  -t, --cases <path>    Fixture file or directory of *.json fixtures (required)
  -j, --junit <file>    Write a JUnit XML report
      --validate        Run renovate-config-validator --strict --no-global on the config first
                        (needs renovate installed, or the renovate Docker image)
  -h, --help            Show this help
`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    config: { type: 'string', short: 'c' },
    cases: { type: 'string', short: 't' },
    junit: { type: 'string', short: 'j' },
    validate: { type: 'boolean' },
    help: { type: 'boolean', short: 'h' },
  },
});

if (values.help || positionals[0] !== 'test' || !values.config || !values.cases) {
  process.stdout.write(USAGE);
  process.exit(values.help ? 0 : 2);
}

const results = [];

if (values.validate) {
  const r = spawnSync('renovate-config-validator', ['--strict', '--no-global', values.config], { encoding: 'utf8' });
  const missing = r.error?.code === 'ENOENT';
  results.push({
    suite: 'renovate-config-validator',
    name: values.config,
    failure: missing ? 'renovate-config-validator not found on PATH' : r.status === 0 ? null : (r.stdout + r.stderr).trim(),
    time: 0,
  });
}

const raw = readFileSync(values.config, 'utf8');
const preset = /\.json5$/i.test(values.config) ? parseJson5(raw) : JSON.parse(raw);
results.push(...runSuites(preset, loadSuites(values.cases)));

for (const r of results) console.log(`${r.failure ? '✖' : '✔'} ${r.suite} › ${r.name}${r.failure ? `\n    ${r.failure}` : ''}`);
const failed = results.filter((r) => r.failure).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);

if (values.junit) {
  mkdirSync(dirname(values.junit), { recursive: true });
  writeFileSync(values.junit, toJUnit(results));
}
process.exit(failed ? 1 : 0);
