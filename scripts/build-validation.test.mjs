import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const source = `---
title: Invalid work fixture
releaseDate: "2025-01-01"
columnSpan: 2
cover: ../../assets/works/fresh-breezer/01.jpg
media:
  - type: image
    src: ../../assets/works/fresh-breezer/01.jpg
---
`;
const invalidWorks = [
  {
    field: 'release date',
    content: source.replace('2025-01-01', '2025-02-30'),
    message: /releaseDate:/,
  },
  {
    field: 'gallery column span',
    content: source.replace('columnSpan: 2', 'columnSpan: 0'),
    message: /columnSpan:/,
  },
  {
    field: 'video source',
    content: source.replace(
      'type: image\n    src: ../../assets/works/fresh-breezer/01.jpg',
      'type: video\n    src: fresh-breezer/videos/missing.mp4',
    ),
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
        const output = stripVTControlCharacters(`${result.stdout}${result.stderr}`);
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
