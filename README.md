# nukuvv-design
An updated and more simple version of the portfolio website

## Develop
- `npm run build` — static build. `BASE_PATH=/nukuvv-design` for the default Pages URL; unset (or `/`) for the root domain.
- `npx playwright install chromium` once, then `npm run test:e2e` (builds, previews, tests; honors `BASE_PATH`).
- Deploy: `.github/workflows/deploy.yml` (repo Pages source must be "GitHub Actions"). Set repo variables `BASE_PATH`/`SITE_URL` to switch to the root domain.

## Moving nukuvv.design to this repo (manual; not yet done)

Keep the old site live until the last step. This repo does not contain a `CNAME` yet.

1. In `nk-v/3d-artist-portfolio` → Settings → Pages, clear the **Custom domain** field and save (delete its `CNAME` file if one is committed, so it is not re-applied).
2. In this repo, set Settings → Pages → Source to **GitHub Actions**.
3. Add repo variables (Settings → Secrets and variables → Actions → Variables): `BASE_PATH=/` and `SITE_URL=https://nukuvv.design`.
4. Add `public/CNAME` containing `nukuvv.design`, commit and push to `main` so the workflow deploys.
5. Settings → Pages → Custom domain: enter `nukuvv.design` and save (GitHub runs a DNS check).
6. DNS: only if the check fails or the domain moves providers. Apex `A` records → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` (optionally the matching `AAAA` records); `www` `CNAME` → `nk-v.github.io`. Existing records pointing at GitHub Pages usually need no change. Propagation can take minutes to hours.
7. Once the check passes, tick **Enforce HTTPS** (certificate provisioning can take up to an hour).
8. Verify `https://nukuvv.design` serves this site (gallery, a work page, `/cv`, favicon) and that `http://` redirects to HTTPS.
