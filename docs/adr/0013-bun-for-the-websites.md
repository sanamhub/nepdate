# ADR-0013: Bun runs the websites' tooling

- **Status:** accepted
- **Date:** 2026-12-08
- **Approved by:** Sanam
- **Amends:** [ADR-0005](0005-website-on-nepdate-com.md) decision 1 (how packages are installed)
  and [ADR-0010](0010-worker-for-agents.md) decision 5 (how the Worker tests run)

## Context

`site/` and `patro/` were built, checked and tested with Node and npm: `npm ci`, `npm audit`,
`node --test`, and `wrangler dev` under Node for the agent readiness check. Production is a
Cloudflare Worker in front of static files; Node never runs there. The owner wants one runtime for
the websites' tooling, and that runtime to be Bun.

Every tool was tried on Bun 1.4.5 before this decision: `astro check` and `astro build`, the
version check, the Worker and patro tests, Lighthouse with chrome-launcher, `bun audit`, and
`wrangler deploy --dry-run` all pass with the same results as on Node. One does not: `wrangler dev`
starts on Bun but answers every request with 503, because its local Workers server does not run
there.

## Decision

1. **Bun installs, runs and tests both sites.** Each project pins Bun in `packageManager`, commits
   `bun.lock`, and has a `bunfig.toml` that runs package scripts on Bun even when a tool's bin asks
   for Node. `package-lock.json`, `.node-version` and `engines.node` are removed.
2. **The install rules of ADR-0005 carry over.** Versions stay exact. The one-week cooldown is
   `minimumReleaseAge` in `bunfig.toml`, with NepDate's own packages excluded as Dependabot already
   excludes them. CI runs `bun install --frozen-lockfile` and `bun audit --audit-level=high`.
   Dependabot uses its `bun` ecosystem.
3. **Tests use `bun test`.** The Worker and patro tests import `bun:test`.
4. **The agent readiness check serves the built site on Bun.** It runs each site's own `worker.js`
   under `Bun.serve`, with a stand-in for the static assets binding that follows the two settings
   the sites use (`html_handling: auto-trailing-slash`, `not_found_handling: 404-page`). It no
   longer starts `wrangler dev`.
5. **Deployment runs on Bun.** Workers Builds installs with `bun install --frozen-lockfile`, builds
   with `bun run build` and deploys with `bun run deploy`. The commands live in the Cloudflare
   dashboard and change there when this lands.

## Consequences

- No Node install in the site and patro workflows; setup-bun replaces setup-node.
- The agent readiness check tests the Worker code and the asset rules it depends on, not the
  Workers runtime itself. Workers Builds previews still run the real runtime on every pull request.
- Library docs keep `npm install` for the packages: that is how most people install them.
- If a later tool the sites need does not run on Bun, it is a new decision, not a quiet return to
  Node.
