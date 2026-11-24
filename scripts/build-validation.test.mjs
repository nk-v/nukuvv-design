import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';

test('build fails with a clear message on invalid work frontmatter', () => {
  const bad = 'src/content/works/zz-invalid.md';
  const out = '.tmp-build-validation';
  writeFileSync(bad, '---\ntitle: Broken\norder: not-a-number\nsize: huge\n---\n');
  try {
    const r = spawnSync('npx', ['astro', 'build', '--outDir', out], { encoding: 'utf8' });
    const output = `${r.stdout}${r.stderr}`;
    assert.notEqual(r.status, 0, 'build should fail');
    assert.match(output, /zz-invalid/);
    assert.match(output, /order|size/);
  } finally {
    rmSync(bad, { force: true });
    rmSync(out, { recursive: true, force: true });
  }
});
