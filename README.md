# NUKUVV DESIGN

A static Astro portfolio with an editable MDX CV and one Markdown file per work in `src/content/works/`.

## Develop

- Run `npm ci` with Node 22, then `npm run dev`.
- Run `npx playwright install chromium` once, then `npm run test:e2e` and `npm run test:build-validation`.
- Run `npm run build` for a root build. Set `BASE_PATH=/nukuvv-design SITE_URL=https://nk-v.github.io` for the default GitHub Pages build.

## Gallery layout

Set `size` to `small`, `medium`, or `large` to control how prominent a work is. Set `aspectRatio` to a quoted width-to-height ratio to choose the cover crop independently.

```yaml
size: medium
aspectRatio: "4:5"
```

The gallery arranges works in their existing `order`. Add the optional `anchor: row-start` field to make a work begin a new row. The gallery still chooses its width and which following works fit beside it.

## Instagram media

The site hosts ten images from the original posts, including both carousels in order. Three video posts currently show their original covers. The public pages exposed the covers while the playable video files require an owner export.

| Work | Instagram post | Imported |
| --- | --- | --- |
| 01 | `CzRC3hPNU53` | Cover; video needed |
| 02 | `DT71tvkgnZv` | Three images |
| 03 | `CyX6H4Jt4Q4` | One image |
| 04 | `DKffCpdt5nA` | Two images |
| 05 | `DM_Bt3rt_W3` | Cover; video needed |
| 06 | `Cztuu-QNIA2` | Cover; video needed |
| 07 | `Cx2Ja_XNNnB` | One image |

On instagram.com, open **More → Settings → Accounts Center** (also called **Meta Account**), then **Your information and permissions → Export your information → Create export**. Select your Instagram profile and choose **Export to device**. Select **Posts** (and **Reels** if listed separately), **All time**, **JSON**, and **High** media quality. Start the export. Once it’s ready, return to **Export your information → Available downloads** for the ZIP. Share the three videos privately with their post links, or share the videos and their matching export JSON entries. [Instagram export help](https://help.instagram.com/181231772500920)

Put covers, images, and video posters in `src/assets/works/`. Put web-optimized MP4 or WebM files under `public/videos/`. In each work’s frontmatter, reference the cover and list the images and videos in Instagram carousel order. Use relative paths for Astro images and paths such as `videos/work-02/01.mp4` for videos. Keep the original Instagram URL.

## First deployment

Set this repository’s **Settings → Pages → Source** to **GitHub Actions**. The current GitHub plan does not support Pages for this private repository. Keep the repository private by using a plan with private-repository Pages support, or explicitly change repository visibility before enabling Pages. Once enabled, a push to `main` runs the build and tests and deploys to [nk-v.github.io/nukuvv-design/](https://nk-v.github.io/nukuvv-design/).

## Moving nukuvv.design

1. Verify the default project URL, including navigation, media and the CV. Verify ownership of `nukuvv.design` in the GitHub account’s Pages settings before releasing it from the old repository.
2. At cutover, clear **Custom domain** in **Settings → Pages** for `nk-v/3d-artist-portfolio`. If the old publishing branch contains a `CNAME`, remove it so a later build cannot reapply it.
3. Immediately set `nukuvv.design` as the custom domain in this repository’s **Settings → Pages**. Set Actions variables `BASE_PATH=/` and `SITE_URL=https://nukuvv.design`, then run the **Deploy** workflow on `main`. GitHub Actions takes the custom domain from Pages settings and does not require a repository `CNAME`.
4. Wait for GitHub’s DNS check. If records need fixing, point the apex to GitHub Pages using `ALIAS` or `ANAME` to `nk-v.github.io`, or the documented Pages `A` records. If using `www`, point its DNS `CNAME` to `nk-v.github.io`.
5. Once GitHub provisions the certificate, enable **Enforce HTTPS**. Check the gallery, a work page, the CV, and HTTP-to-HTTPS redirects. If the cutover fails and must be rolled back, clear the domain on this repository and restore it on the old one.

See [GitHub’s custom domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) for current DNS records and verification steps.
