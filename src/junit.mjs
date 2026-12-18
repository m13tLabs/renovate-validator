const esc = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]);

/** JUnit XML understood by GitLab (artifacts:reports:junit), GitHub test reporters, Jenkins, ... */
export function toJUnit(results, name = 'renovate-validator') {
  const suites = Map.groupBy(results, (r) => r.suite);
  const body = [...suites].map(([suite, rs]) => {
    const failures = rs.filter((r) => r.failure).length;
    const time = rs.reduce((a, r) => a + r.time, 0).toFixed(6);
    const cases = rs.map((r) =>
      `    <testcase name="${esc(r.name)}" classname="${esc(suite)}" time="${r.time.toFixed(6)}"` +
      (r.failure ? `>\n      <failure message="${esc(r.failure)}">${esc(r.failure)}</failure>\n    </testcase>` : '/>'));
    return `  <testsuite name="${esc(suite)}" tests="${rs.length}" failures="${failures}" errors="0" skipped="0" time="${time}">\n${cases.join('\n')}\n  </testsuite>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites name="${esc(name)}">\n${body.join('\n')}\n</testsuites>\n`;
}
