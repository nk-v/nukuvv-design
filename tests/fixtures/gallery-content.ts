import { execFile } from 'node:child_process';
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { Page } from '@playwright/test';

const run = promisify(execFile);

export async function withGalleryWorks(
  page: Page,
  baseURL: string | undefined,
  works: Record<string, string>,
  verify: () => Promise<void>,
) {
  const project = await mkdtemp(join(tmpdir(), 'nukuvv-gallery-'));
  try {
    await Promise.all(['astro.config.mjs', 'package.json', 'public', 'src', 'node_modules'].map((path) =>
      cp(path, join(project, path), {
        recursive: true,
        filter: (source) => !/(^|\/)node_modules\/\.(astro|vite)(\/|$)/.test(source),
      }),
    ));
    await Promise.all(Object.entries(works).map(([slug, markdown]) =>
      writeFile(join(project, 'src/content/works', `${slug}.md`), markdown),
    ));
    await run(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { cwd: project });

    const origin = 'http://gallery-fixture.test';
    const base = new URL(baseURL ?? '/', origin).pathname;
    const url = `${origin}${base}`;
    await page.route(`${url}**`, async (route) => {
      const path = new URL(route.request().url()).pathname.slice(base.length);
      const file = /\.[a-z0-9]+$/i.test(path) ? path : join(path, 'index.html');
      await route.fulfill({ path: join(project, 'dist', file) });
    });
    await page.goto(url);
    await verify();
  } finally {
    await rm(project, { recursive: true, force: true });
  }
}
