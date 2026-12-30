# web-dra-leticia

Site of Dra. Letícia Penin's dental clinic: [draleticiapenin.com.br](https://draleticiapenin.com.br). A static site (HTML, CSS, JS and images) without a build, on the JonomaIT platform: `runtime = "cloudfront"`.

## How it is published

| | |
|---|---|
| Files | `site/`, exactly as they are served |
| Infrastructure | the platform's CloudFront runner: a private S3 bucket (and a copy in `sa-east-1`, read when the primary fails), CloudFront on every edge location, a certificate of its own for `draleticiapenin.com.br` (a customer domain allowed by the platform, `site-zones`) |
| DNS | Cloudflare, zone `draleticiapenin.com.br`, proxied |
| Deploy | every merge to `main` (`deploy-app` of [`pipelines`](https://github.com/JonomaIT/pipelines)); by hand, *Actions → CI → Run workflow* |

Cache: HTML, CSS, JS, JSON, XML and text are always revalidated; images and fonts are cached for 7 days. Every deploy invalidates the whole distribution.

The site does not depend on the lab: the platform parameters it needs (`global/platform`) and the zone settings (`global/cloudflare-zone`) are persistent.

## Design

Plain HTML and CSS, no framework and nothing from third parties at runtime. The visual rules are in [`DESIGN.md`](DESIGN.md).

| File | What |
|---|---|
| `site/css/tokens.css` | the brand: colors, type sizes, spacing, the local fonts |
| `site/css/site.css` | the page, in the order of the sections |
| `site/main.js` | improvements only: focus stays in the open menu, the flower is stitched once, offline copy |
| `site/404.html` | what an address that does not exist shows, with status 404; its paths start with `/` |

`design/originals/` keeps what is not published: the original photos and video.

The Google rating and reviews are a copy of the public profile, with the date it was checked. To update them, edit `#depoimentos` in `site/index.html` and change the date.

## Change the site

Edit `site/`, open a pull request (the app contract and the browser test are checked), merge: the deploy runs by itself.

`tests/` opens the site in the installed Chrome and checks, on phone and desktop sizes, what a patient needs: the booking button on the first screen, no sideways scroll, the menu by keyboard, a menu that still works without `main.js` and image files that exist. Run it with `cd tests && npm ci && npm test`.

## Migrated from

`JoshuelNobre/front-dra-leticia` (AWS account `550094086634`, Route 53), November 2026.
