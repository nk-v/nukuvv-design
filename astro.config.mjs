import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// BASE_PATH: "/" for root domain (nukuvv.design), "/nukuvv-design" for the default Pages URL.
const base = process.env.BASE_PATH ?? '/';
const workBase = `${base.replace(/\/$/, '')}/work`;

export default defineConfig({
  site: process.env.SITE_URL ?? (base === '/' ? 'https://nukuvv.design' : 'https://nk-v.github.io'),
  base,
  output: 'static',
  prefetch: true,
  redirects: {
    ...(base === '/' ? { '/nukuvv-design': '/' } : {}),
    '/work/work-01': `${workBase}/fresh-breezer/`,
    '/work/work-02': `${workBase}/hands/`,
    '/work/work-03': `${workBase}/cloths/`,
    '/work/shell': `${workBase}/cloths/`,
    '/work/work-04': `${workBase}/cresta/`,
    '/work/work-05': `${workBase}/iphone-disintegration/`,
  },
  integrations: [mdx()],
});
