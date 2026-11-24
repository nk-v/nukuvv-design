import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// BASE_PATH: "/" for root domain (nukuvv.design), "/nukuvv-design" for the default Pages URL.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  site: process.env.SITE_URL,
  base,
  output: 'static',
  integrations: [mdx()],
});
