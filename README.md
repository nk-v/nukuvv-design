# nukuvv-design
An updated and more simple version of the portfolio website

## Develop
- `npm run build` — static build. `BASE_PATH=/nukuvv-design` for the default Pages URL; unset (or `/`) for the root domain.
- `npx playwright install chromium` once, then `npm run test:e2e` (builds, previews, tests; honors `BASE_PATH`).
- Deploy: `.github/workflows/deploy.yml` (repo Pages source must be "GitHub Actions"). Set repo variables `BASE_PATH`/`SITE_URL` to switch to the root domain.
