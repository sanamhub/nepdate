# nepdate.com

The NepDate landing page and documentation, decided in
[ADR-0005](../docs/adr/0005-website-on-nepdate-com.md). [Astro](https://astro.build) with
[Starlight](https://starlight.astro.build) for the docs, built to static files and served by a
Cloudflare Worker.

## Run it

[Bun](https://bun.sh) 1.4 or later (ADR-0013). Bun runs every tool here, Node is not needed.

```sh
bun install
bun run dev      # http://localhost:4321
bun run check    # types, and no version typed outside src/data/ports.ts
bun run build    # dist/, with every internal link checked
bun run lighthouse  # Lighthouse on the built pages, phone and desktop (needs Chrome)
```

The pull request check runs `bun run lighthouse` too, on the home page, the MitiBar page and two
docs pages: every category must stay at 100 and performance at 95 or more (the median of three
runs), and the scores go in a comment on the pull request. The fonts never hold up a first visit
(`web/FontLoader.astro`), which is what keeps performance at 100 on a phone.

## Layout

```
src/pages/index.astro       the landing page
src/layouts/Landing.astro   its header and footer
src/scripts/                landing page behaviour: today's date, tabs, copy, converter
src/content/docs/docs/      the docs, served under /docs/
src/data/ports.ts           every version, package name, install line and cross-language snippet
src/data/benchmarks.ts      benchmark numbers, copied from each port's docs/benchmarks.md
src/components/             Starlight's Head with the fonts, and Fonts.astro for both shells
src/components/landing/     the month-length table and the MitiBar drawing, built from the real calendar
fonts.mjs                   the three font families for Astro's font API (fontsource, self-hosted)
src/styles/tokens.css       colours, fonts, radius, type scale and rhythm, shared by both (from MitiBar's design tokens)
src/styles/starlight.css    Starlight mapped onto the tokens
src/styles/landing.css      the landing page's shell and hero, inlined
src/styles/hero-motion.css  the hero's opening sequence, inlined with the page
src/styles/landing-sections.css  everything below the hero, linked in the body to keep the HTML small
public/_headers             security headers and asset caching
wrangler.jsonc              the Worker that serves dist/
worker.js                   its code: Markdown and JSON for agents (ADR-0010, logic in ../web/agent-worker.js)
src/pages/index.md.ts       the home page as Markdown, and 404.md.ts the Markdown "not found"
```

## Rules

- A new release: change the version in `src/data/ports.ts`. Nothing else names a version, and
  `bun run check` fails if a page does. For MitiBar, do this after the GitHub release is
  published and follow the [MitiBar release
  checklist](https://github.com/sanamhub/mitibar/blob/main/docs/runbooks/release-mitibar.md#after-releasing).
- Benchmark numbers change only with the port's report they come from. The build fails if a number
  says a port is not faster than a library it claims to beat.
- Code samples are copied from the port's README, which its CI runs, or built only from names in its
  `docs/API.md`. Run any new cross-language snippet before it goes on the site.
- UI changes are checked against Vercel's
  [Web Interface Guidelines](https://github.com/vercel-labs/web-interface-guidelines). Sindoor red
  is for today and holidays only.
- No analytics script and no cookies (ADR-0005).
- A page an agent should read as Markdown gets an `index.md` endpoint next to it; the Worker serves
  it to `Accept: text/markdown`.
- `bun run agent-check` after a build runs the agent readiness checks (web/agent-check.mjs) against
  the Worker, served on Bun; CI runs it on every pull request and adds the table to the Lighthouse comment.

## Deploy

Cloudflare Workers Builds watches this repository with `site` as its root directory: `bun install
--frozen-lockfile && bun run build`, then `bun run deploy` (wrangler on Bun) on `main`. Each pull
request gets a preview URL in its checks. The `site` workflow in `.github/workflows/` is the gate
before merge. If a merge does not produce a production deployment, run `bun run deploy` from this
directory and check the live pages.
