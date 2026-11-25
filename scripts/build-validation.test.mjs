import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const source = `---
title: Invalid work fixture
order: 99
size: small
cover: ../../assets/works/work-01/01.jpg
media:
  - type: video
    src: videos/missing.mp4
---
`;
const invalidWorks = [
  {
    field: 'grid size',
    content: source.replace('size: small', 'size: huge'),
    message: /size/,
  },
  {
    field: 'video source',
    content: source,
    message: /Video file does not exist/,
  },
];

for (const { field, content, message } of invalidWorks) {
  test(`build reports an invalid work's ${field}`, () => {
    const bad = 'src/content/works/zz-invalid.md';
    const out = mkdtempSync(join(tmpdir(), 'nukuvv-build-'));
    try {
      writeFileSync(bad, content, { flag: 'wx' });
      try {
        const result = spawnSync('npx', ['astro', 'build', '--outDir', out], { encoding: 'utf8' });
        assert.ifError(result.error);
        assert.equal(result.status, 1);
        const output = `${result.stdout}${result.stderr}`;
        assert.match(output, /zz-invalid/);
        assert.match(output, message);
      } finally {
        rmSync(bad);
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
}
