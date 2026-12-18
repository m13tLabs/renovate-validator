import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { patternToRegExp, fileMatches, extract } from '../src/engine.mjs';
import { toJUnit } from '../src/junit.mjs';

const cli = new URL('../bin/renovate-validator.mjs', import.meta.url).pathname;

test('regex patterns', () => {
  assert.ok(patternToRegExp('/\\.sh$/').test('a/b.sh'));
  assert.ok(patternToRegExp('/readme/i').test('README'));
});

test('glob patterns', () => {
  assert.ok(patternToRegExp('**/*.yaml').test('a/b/c.yaml'));
  assert.ok(patternToRegExp('**/*.yaml').test('c.yaml'));
  assert.ok(!patternToRegExp('*.yaml').test('a/c.yaml'));
});

test('fileMatches falls back to legacy fileMatch', () => {
  assert.ok(fileMatches({ fileMatch: ['/x$/'] }, 'ax'));
});

test('extract returns named groups and dedupes', () => {
  const m = { matchStrings: ['v=(?<currentValue>\\d+)', 'v=(?<currentValue>\\d+)'] };
  assert.deepEqual(extract(m, 'v=1\nv=2'), [{ currentValue: '1' }, { currentValue: '2' }]);
});

test('junit escapes and counts failures', () => {
  const xml = toJUnit([
    { suite: 's', name: 'ok', failure: null, time: 0 },
    { suite: 's', name: 'bad <x>', failure: 'a & b', time: 0 },
  ]);
  assert.match(xml, /tests="2" failures="1"/);
  assert.match(xml, /bad &lt;x&gt;/);
  assert.match(xml, /<failure message="a &amp; b">/);
});

test('CLI exits 1 on a failing case and writes a JUnit failure', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rv-'));
  const preset = join(dir, 'p.json');
  const cases = join(dir, 'c.json');
  const junit = join(dir, 'out', 'junit.xml');
  writeFileSync(preset, JSON.stringify({ customManagers: [{ customType: 'regex', description: 'demo', matchStrings: ['v=(?<currentValue>\\d+)'] }] }));
  writeFileSync(cases, JSON.stringify({ manager: 'demo', cases: [{ name: 'wrong', content: 'v=1', expected: [{ currentValue: '2' }] }] }));
  const r = spawnSync(process.execPath, [cli, 'test', '-c', preset, '-t', cases, '-j', junit], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(readFileSync(junit, 'utf8'), /<failure/);
});

test('CLI passes on the bundled example', () => {
  const r = spawnSync(process.execPath, [cli, 'test', '-c', 'examples/preset.json', '-t', 'examples/cases'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout);
});

test('json5 parser', async () => {
  const { parseJson5 } = await import('../src/json5.mjs');
  const v = parseJson5(`// c
  { $schema: 'x', /* c */ a: [1, 0x10, -Infinity,], "b": { c: "d\\n", }, e: true, }`);
  assert.deepEqual(v, { $schema: 'x', a: [1, 16, -Infinity], b: { c: 'd\n' }, e: true });
  assert.throws(() => parseJson5('{ a: }'), SyntaxError);
});

test('cli loads .json5 configs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rv-'));
  writeFileSync(join(dir, 'p.json5'), `{ customManagers: [{ customType: 'regex', description: 'x', managerFilePatterns: ['/a$/'], matchStrings: ['v=(?<currentValue>\\\\d+)'], }], }`);
  writeFileSync(join(dir, 'c.json'), JSON.stringify({ manager: 'x', matchingFiles: ['a'], cases: [{ name: 'n', content: 'v=1', expected: [{ currentValue: '1' }] }] }));
  const r = spawnSync('node', [cli, 'test', '-c', join(dir, 'p.json5'), '-t', join(dir, 'c.json')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
