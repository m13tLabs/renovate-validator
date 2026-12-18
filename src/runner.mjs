import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { extract, fileMatches, regexManagers } from './engine.mjs';

export function loadSuites(path) {
  const files = statSync(path).isDirectory()
    ? readdirSync(path).filter((f) => f.endsWith('.json')).sort().map((f) => join(path, f))
    : [path];
  return files.map((file) => ({ file, ...JSON.parse(readFileSync(file, 'utf8')) }));
}

function check(fn) {
  try { fn(); return null; } catch (e) { return e.message; }
}

function assertSubset(actual, expected) {
  if (actual.length !== expected.length) {
    throw new Error(`expected ${expected.length} dependencies, got ${actual.length}: ${JSON.stringify(actual)}`);
  }
  expected.forEach((exp, i) => {
    for (const [k, v] of Object.entries(exp)) {
      if (actual[i][k] !== v) {
        throw new Error(`dependency #${i} field "${k}": expected ${JSON.stringify(v)}, got ${JSON.stringify(actual[i][k])}`);
      }
    }
  });
}

/** Returns [{ suite, name, failure: string|null, time }] for every test. */
export function runSuites(preset, suites) {
  const managers = regexManagers(preset);
  const results = [];
  const add = (suite, name, fn) => {
    const start = performance.now();
    results.push({ suite, name, failure: check(fn), time: (performance.now() - start) / 1000 });
  };

  for (const s of suites) {
    const suite = `${s.manager} (${s.file.split('/').pop()})`;
    const manager = managers.find((m) => new RegExp(s.manager, 'i').test(m.description ?? ''));
    add(suite, 'manager exists', () => {
      if (!manager) throw new Error(`no regex customManager description matches /${s.manager}/i`);
    });
    if (!manager) continue;
    for (const f of s.matchingFiles ?? []) {
      add(suite, `managerFilePatterns matches ${f}`, () => {
        if (!fileMatches(manager, f)) throw new Error(`${f} is not matched`);
      });
    }
    for (const f of s.nonMatchingFiles ?? []) {
      add(suite, `managerFilePatterns ignores ${f}`, () => {
        if (fileMatches(manager, f)) throw new Error(`${f} is unexpectedly matched`);
      });
    }
    for (const c of s.cases ?? []) {
      add(suite, c.name, () => assertSubset(extract(manager, c.content), c.expected));
    }
  }
  return results;
}
