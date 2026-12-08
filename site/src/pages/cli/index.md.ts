// The /cli page as Markdown, built to dist/cli/index.md. The Worker (worker.js) serves it for
// `/cli/` when a client asks for text/markdown. Built from the same cli.ts as the HTML page.
import type { APIRoute } from "astro";
import {
  AGENT_SKILL,
  CLI_RELEASES,
  CLI_REPO,
  CLI_VERSION,
  JSON_SCHEMA_DOC,
  archives,
  commands,
  exitCodes,
  flags,
  install,
  jsonExample,
  mcpClients,
  mcpTools,
  numbers,
} from "../../data/cli";

export const GET: APIRoute = ({ site }) => {
  const base = site?.href ?? "https://nepdate.com/";
  const url = (path: string) => new URL(path, base).href;
  const released = CLI_VERSION !== null;
  const fence = (lang: string, code: string) => ["```" + lang, code, "```"].join("\n");

  const body = [
    "# nepdate: the Nepali calendar on the command line",
    "",
    "> `nepdate` converts Bikram Sambat (BS) dates to AD and back, formats and parses them, prints month calendars, and gives the tithi, public holiday and events of a day. Every command has JSON output with a fixed schema, and `nepdate mcp` serves the same answers to AI agents over the Model Context Protocol. One static binary, offline.",
    "",
    `Source: ${CLI_REPO}. ${released ? `Version ${CLI_VERSION}.` : "The first release, 1.0.0, is coming soon; until then, build from source."}`,
    "",
    "## Install",
    "",
    ...(released
      ? [
          "Linux and macOS:",
          "",
          fence("sh", install.unix),
          "",
          "Windows (PowerShell):",
          "",
          fence("powershell", install.windows),
          "",
          "Both download the release for the system, check it against SHA256SUMS and put `nepdate` on PATH. Run the same command again to upgrade.",
          "",
        ]
      : []),
    "From source, with Rust 1.85 or later:",
    "",
    fence("sh", install.source),
    "",
    `${released ? "Release archives" : "From the first release, archives"}: ${archives.flatMap((a) => a.files).map((f) => `\`${f}\``).join(", ")}${released ? ` at ${CLI_RELEASES}` : ""}. Verify one with \`gh attestation verify <file> -R sanamhub/nepdate-cli\`.`,
    "",
    "## Commands",
    "",
    "Dates are BS unless a command says AD, written `2081-04-15`, `2081/04/15` or `२०८१/०४/१५`.",
    "",
    "| Run | To get |",
    "|---|---|",
    ...commands.map((c) => `| \`${c.usage}\` | ${c.does} |`),
    "",
    "Flags on every command:",
    "",
    ...flags.map((f) => `- \`${f.flag}\`: ${f.does}`),
    "",
    `Exit codes: ${exitCodes}.`,
    "",
    "## For scripts and AI agents",
    "",
    ...(jsonExample ? [fence("console", `$ ${jsonExample.command}\n${jsonExample.output}`), ""] : []),
    `JSON schema: ${JSON_SCHEMA_DOC}. Skill file for agents with a shell: ${AGENT_SKILL}.`,
    "",
    `MCP server: \`nepdate mcp\` over stdio, with ${mcpTools.length} read-only tools: ${mcpTools.map((t) => `\`${t}\``).join(", ")}.`,
    "",
    ...mcpClients.flatMap((c) => [`### ${c.name}`, "", c.where, "", fence(c.kind === "json" ? "json" : "sh", c.code), ""]),
    "## Size and speed",
    "",
    `About ${numbers.startMs} ms to start over an empty Rust program, ${numbers.millionText} s to convert a million BS dates to AD, a ${numbers.binaryMb} MB Windows binary, and no network access.`,
    "",
    `More: the NepDate libraries ${url("/")}, MitiBar for the desktop ${url("/mitibar/")}, and the online patro https://patro.nepdate.com/.`,
    "",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
