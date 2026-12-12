# NUKUVV DESIGN

A static Astro portfolio with an editable MDX CV and one Markdown file per work in `src/content/works/`.

Name each Markdown file after its project using a URL slug such as `fresh-breezer.md`. Set `title` for the display name and `releaseDate` in `YYYY-MM-DD` format. The gallery opens with the projects in `featuredWorkOrder` in `src/lib/works.ts`. The remaining projects are grouped by `pin`, with pinned projects first and newest releases first in each group. Set `pin: true` in frontmatter to pin a project. The default is `false`.

## Develop

- Run `npm ci` with Node 22, then `npm run dev`.
- Run `npx playwright install chromium` once, then `npm run test:e2e` and `npm run test:build-validation`.
- Run `npm run build` for a root build. Set `BASE_PATH=/nukuvv-design SITE_URL=https://nk-v.github.io` for the default GitHub Pages build.

## Google Analytics

Create or open the Google Analytics 4 web data stream for the site and copy its `G-` Measurement ID. In GitHub, add it under **Settings → Secrets and variables → Actions → Variables** as `PUBLIC_GA_MEASUREMENT_ID`, then run the **Deploy** workflow on `main`. For another host, set the same variable in its production build environment.

The tag is omitted when the variable is empty and during local development or GitHub pull request builds. After deployment, visit the site and check the **Realtime** report in Google Analytics for your visit. [Google Analytics setup guide](https://support.google.com/analytics/answer/14183469)

## Instagram media

The site hosts images and videos from the original posts. One video post listed below still needs an owner export.

| Work | Instagram post | Imported |
| --- | --- | --- |
| Fresh Breezer | `CzRC3hPNU53` | Gallery preview and full video |
| Hands | `DT71tvkgnZv` | Gallery preview, full video, and three images |
| Shell | `CyX6H4Jt4Q4` | One image |
| Cresta | `DKffCpdt5nA` | Two images |
| iPhone Disintegration | `DM_Bt3rt_W3` | Cover, gallery preview, and full video |
| 06 | `Cztuu-QNIA2` | Cover; video needed |
| 07 | `Cx2Ja_XNNnB` | One image |

On instagram.com, open **More → Settings → Accounts Center** (also called **Meta Account**), then **Your information and permissions → Export your information → Create export**. Select your Instagram profile and choose **Export to device**. Select **Posts** (and **Reels** if listed separately), **All time**, **JSON**, and **High** media quality. Start the export. Once it’s ready, return to **Export your information → Available downloads** for the ZIP. Share the remaining videos privately with their post links or matching export JSON entries. [Instagram export help](https://help.instagram.com/181231772500920)

Keep each work’s covers, stills, posters, and video files together under `src/assets/works/` in a folder for that project. Put web-ready MP4 or WebM exports in the work’s `videos/` folder. Source videos can sit alongside the stills in the work folder for future editing. In frontmatter, use paths relative to the Markdown file for images and paths such as `fresh-breezer/videos/fresh-breezer-preview.mp4` for videos. Set `previewVideo` for the gallery loop and list detail-page images and videos under `media` in Instagram carousel order. Keep the original Instagram URL.

Work detail pages show the title beside the site name in the header, with a single full-width media column and project details below.

Set `columnSpan: 2` in a work’s frontmatter to make its gallery preview span two columns. The default is one column, and the span adjusts to the number of columns available at each viewport width.

## First deployment

Set this repository’s **Settings → Pages → Source** to **GitHub Actions**. The current GitHub plan does not support Pages for this private repository. Keep the repository private by using a plan with private-repository Pages support, or explicitly change repository visibility before enabling Pages. Once enabled, a push to `main` runs the build and tests and deploys to [nk-v.github.io/nukuvv-design/](https://nk-v.github.io/nukuvv-design/).

## Moving nukuvv.design

1. Verify the default project URL, including navigation, media and the CV. Verify ownership of `nukuvv.design` in the GitHub account’s Pages settings before releasing it from the old repository.
2. At cutover, clear **Custom domain** in **Settings → Pages** for `nk-v/3d-artist-portfolio`. If the old publishing branch contains a `CNAME`, remove it so a later build cannot reapply it.
3. Immediately set `nukuvv.design` as the custom domain in this repository’s **Settings → Pages**. Set Actions variables `BASE_PATH=/` and `SITE_URL=https://nukuvv.design`, then run the **Deploy** workflow on `main`. GitHub Actions takes the custom domain from Pages settings and does not require a repository `CNAME`.
4. Wait for GitHub’s DNS check. If records need fixing, point the apex to GitHub Pages using `ALIAS` or `ANAME` to `nk-v.github.io`, or the documented Pages `A` records. If using `www`, point its DNS `CNAME` to `nk-v.github.io`.
5. Once GitHub provisions the certificate, enable **Enforce HTTPS**. Check the gallery, a work page, the CV, and HTTP-to-HTTPS redirects. If the cutover fails and must be rolled back, clear the domain on this repository and restore it on the old one.

See [GitHub’s custom domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) for current DNS records and verification steps.
