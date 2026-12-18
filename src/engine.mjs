// Re-implementation of the parts of Renovate's regex manager needed to test
// matchStrings and managerFilePatterns. Uses JS RegExp, not RE2.

/** Renovate pattern: "/regex/flags" is a regex; anything else is a glob. */
export function patternToRegExp(pattern) {
  const m = /^\/(.*)\/([a-z]*)$/s.exec(pattern);
  if (m) return new RegExp(m[1], m[2]);
  const glob = pattern.replace(/\*\*\/|\*\*|\*|\?|[.+^${}()|[\]\\]/g, (t) =>
    ({ '**/': '(?:.*/)?', '**': '.*', '*': '[^/]*', '?': '[^/]' })[t] ?? `\\${t}`);
  return new RegExp(`^${glob}$`);
}

export function fileMatches(manager, fileName) {
  return (manager.managerFilePatterns ?? manager.fileMatch ?? []).some((p) => patternToRegExp(p).test(fileName));
}

/**
 * Runs every matchString globally over `content` (strategy "any", Renovate's
 * default) and returns the named groups of each match, duplicates removed.
 */
export function extract(manager, content) {
  const deps = [];
  for (const matchString of manager.matchStrings ?? []) {
    for (const m of content.matchAll(new RegExp(matchString, 'g'))) {
      const dep = {};
      for (const [k, v] of Object.entries(m.groups ?? {})) if (v !== undefined) dep[k] = v;
      deps.push(dep);
    }
  }
  const seen = new Set();
  return deps.filter((d) => !seen.has(JSON.stringify(d)) && seen.add(JSON.stringify(d)));
}

export function regexManagers(preset) {
  return (preset.customManagers ?? []).filter((m) => m.customType === 'regex');
}
