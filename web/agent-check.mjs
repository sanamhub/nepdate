// Agent readiness on a built site, the pull request check beside Lighthouse (.github/workflows/
// site.yml and patro.yml). Each project calls run() from its own scripts/agent-check.mjs.
//
// Is Agentic (is-agentic.com) scores only the live domain from a stored report, so it cannot
// score a pull request. This runs the checks it reports that the sites can pass, against the
// real Worker and static files, served on Bun (startWorker): Markdown for the home page, Markdown and
// JSON 404s, llms.txt with when-to-use guidance, JSON-LD and trust pages. Writes
// lighthouse/agent-readiness.md (also to the job summary), which the Lighthouse comment appends,
// and exits 1 when a check fails.
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const OUT = "lighthouse";
const PROBE = "/__agent-readiness-probe-404";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ics": "text/calendar; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

/**
 * The Workers static assets binding over dist/, with the two settings both wrangler.jsonc files
 * use: html_handling "auto-trailing-slash" (a directory answers at its slash URL, the other form
 * redirects) and not_found_handling "404-page".
 */
function assets(dist) {
  const file = async (path) => {
    const f = Bun.file(join(dist, path));
    return (await f.exists()) ? f : null;
  };
  const send = (f, status, method) =>
    new Response(method === "HEAD" ? null : f, {
      status,
      headers: { "Content-Type": TYPES[f.name.slice(f.name.lastIndexOf("."))] ?? "application/octet-stream" },
    });
  return {
    async fetch(request) {
      const url = new URL(request.url);
      const path = decodeURIComponent(url.pathname);
      if (path.endsWith("/index.html")) return Response.redirect(new URL(path.slice(0, -10), url), 307);
      if (path.endsWith("/")) {
        const page = await file(`${path}index.html`);
        if (page) return send(page, 200, request.method);
      } else {
        const exact = await file(path);
        if (exact) return send(exact, 200, request.method);
        if (await file(`${path}/index.html`)) return Response.redirect(new URL(`${path}/`, url), 307);
      }
      const missing = await file("/404.html");
      return missing ? send(missing, 404, request.method) : new Response("Not found", { status: 404 });
    },
  };
}

/**
 * Serves the built site in `cwd` through its own worker.js, the code Cloudflare runs, on Bun.
 * Every request goes through the Worker; it passes anything that is not a page straight to the
 * assets, which is what run_worker_first's exclusions do in production.
 */
async function startWorker(cwd, port) {
  const { default: worker } = await import(pathToFileURL(join(cwd, "worker.js")).href);
  const env = { ASSETS: assets(join(cwd, "dist")) };
  const server = Bun.serve({ hostname: "127.0.0.1", port, fetch: (request) => worker.fetch(request, env) });
  return { origin: `http://127.0.0.1:${server.port}`, stop: () => server.stop(true) };
}

const get = (origin, path, accept) => fetch(new URL(path, origin), { headers: accept ? { Accept: accept } : {}, redirect: "follow" });
const varyHasAccept = (res) => /(^|,)\s*accept\s*(,|$)/i.test(res.headers.get("Vary") ?? "");

/** The JSON-LD objects on a page, flattened out of any @graph. */
function jsonLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return blocks.flatMap(([, json]) => {
    const data = JSON.parse(json);
    return data["@graph"] ?? [data];
  });
}

/** The visible text of an HTML page's <main>, roughly: tags and whitespace collapsed. */
const mainText = (html) =>
  (html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * The checks. Each returns [ok, detail].
 * @param {string} origin
 * @param {{ trustPages: string[], softwareUrls: boolean }} options
 */
function checks(origin, { trustPages, softwareUrls }) {
  return [
    [
      "Markdown for the home page",
      async () => {
        const md = await get(origin, "/", "text/markdown");
        const body = await md.text();
        const html = await get(origin, "/", "text/html");
        const ok =
          md.status === 200 &&
          md.headers.get("Content-Type")?.startsWith("text/markdown") &&
          varyHasAccept(md) &&
          body.trim().length > 0 &&
          html.headers.get("Content-Type")?.startsWith("text/html");
        return [ok, `${md.status} ${md.headers.get("Content-Type")}, Vary: ${md.headers.get("Vary")}; HTML: ${html.headers.get("Content-Type")}`];
      },
    ],
    [
      "Markdown 404",
      async () => {
        const res = await get(origin, PROBE, "text/markdown");
        const body = await res.text();
        const ok = res.status === 404 && res.headers.get("Content-Type")?.startsWith("text/markdown") && body.length >= 20 && /llms\.txt|sitemap/.test(body);
        return [ok, `${res.status} ${res.headers.get("Content-Type")}, ${body.length} characters`];
      },
    ],
    [
      "JSON 404",
      async () => {
        const res = await get(origin, PROBE, "application/json");
        let error;
        try {
          ({ error } = await res.json());
        } catch {}
        const ok = res.status === 404 && res.headers.get("Content-Type")?.startsWith("application/json") && !!error?.code && !!error?.message && !!error?.resolution;
        return [ok, `${res.status} ${res.headers.get("Content-Type")}, code ${error?.code ?? "missing"}`];
      },
    ],
    [
      "llms.txt says when to use it",
      async () => {
        const res = await get(origin, "/llms.txt");
        const body = await res.text();
        return [res.status === 200 && /^## When to use/m.test(body), `${res.status}, ${/^## When to use/m.test(body) ? "has" : "no"} "When to use" section`];
      },
    ],
    [
      "JSON-LD: Organization with a contact point",
      async () => {
        const entities = jsonLd(await (await get(origin, "/", "text/html")).text());
        const org = entities.find((e) => e["@type"] === "Organization");
        const apps = entities.filter((e) => e["@type"] === "SoftwareApplication");
        const appsOk = !softwareUrls || apps.every((e) => e.url);
        const ok = !!org?.contactPoint && !!org?.url && appsOk;
        return [ok, `${entities.map((e) => e["@type"]).join(", ")}${apps.length ? `; SoftwareApplication url ${appsOk ? "set" : "missing"}` : ""}`];
      },
    ],
    ...trustPages.map((path) => [
      `Trust page ${path}`,
      async () => {
        const res = await get(origin, path, "text/html");
        const length = mainText(await res.text()).length;
        return [res.status === 200 && length >= 500, `${res.status}, ${length} characters`];
      },
    ]),
  ];
}

/**
 * Runs the checks against the built site in `cwd` (after `bun run build`) and exits with the result.
 * @param {{ site: string, cwd: string, port?: number, trustPages?: string[], softwareUrls?: boolean }} options
 */
export async function run({ site, cwd, port = 8799, trustPages = [], softwareUrls = true }) {
  const { origin, stop } = await startWorker(cwd, port);
  const rows = [];
  try {
    for (const [name, check] of checks(origin, { trustPages, softwareUrls })) {
      try {
        const [ok, detail] = await check();
        rows.push({ name, ok, detail });
      } catch (error) {
        rows.push({ name, ok: false, detail: String(error) });
      }
    }
  } finally {
    stop();
  }

  const failed = rows.filter((row) => !row.ok);
  const summary = [
    `### Agent readiness on ${site}: ${failed.length ? `${failed.length} of ${rows.length} checks failed` : `all ${rows.length} checks pass`}`,
    "",
    "The checks Is Agentic reports that a static site can pass, run against the built site and its Worker.",
    "",
    "| | Check | Result |",
    "|---|---|---|",
    ...rows.map((row) => `| ${row.ok ? "OK" : "FAIL"} | ${row.name} | ${row.detail.replaceAll("|", "\\|")} |`),
    "",
  ].join("\n");

  mkdirSync(join(cwd, OUT), { recursive: true });
  writeFileSync(join(cwd, OUT, "agent-readiness.md"), summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  console.log(summary);
  process.exit(failed.length ? 1 : 0);
}
