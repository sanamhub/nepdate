// The /cli page and its Markdown form read the tool's facts from here. The commands, flags, tools
// and numbers are copied from the nepdate-cli README; the terminal is recorded from the binary
// (scripts/cli-transcripts.ts). The tool has its own version line, outside spec/versions.json.
import transcriptsJson from "./cli-transcripts.json";
import { monthName } from "nepdate-core";
import { ansiToHtml } from "../scripts/ansi";

export const CLI_REPO = "https://github.com/sanamhub/nepdate-cli";
const raw = "https://raw.githubusercontent.com/sanamhub/nepdate-cli/main";

/**
 * The released version, or null before the first release. While it is null the page says the
 * install scripts are coming soon and offers the build from source, which works today.
 */
export const CLI_VERSION: string | null = "1.0.0";

export const CLI_RELEASES = `${CLI_REPO}/releases`;
export const JSON_SCHEMA_DOC = `${CLI_REPO}/blob/main/docs/json.md`;
export const AGENT_SKILL = `${CLI_REPO}/blob/main/skills/nepdate/SKILL.md`;

export const install = {
  unix: `curl -LsSf ${raw}/install.sh | sh`,
  windows: `irm ${raw}/install.ps1 | iex`,
  source: `cargo install --locked --git ${CLI_REPO}`,
};

export interface Transcript {
  id: string;
  command: string;
  /** The output as HTML, one entry per line, with the tool's colours as t-* classes. */
  lines: string[];
}

/** The day the transcripts treat as today, and the tool version that printed them. */
export const transcriptDay: string = transcriptsJson.today;
export const transcriptVersion: string = transcriptsJson.version;
export const transcripts: Transcript[] = transcriptsJson.transcripts.map((t) => ({
  id: t.id,
  command: t.command,
  // The tool resets its colours before each line break, so each line converts on its own and the
  // page can show the output a line at a time.
  lines: t.output.split("\n").map(ansiToHtml),
}));
/**
 * The agent example on /cli and the home page: a question, the tool call an agent makes for it, the
 * answer `nepdate mcp` gave (recorded with the transcripts), and a reply written from that answer.
 */
const agentDays = transcriptsJson.agent.result.days.map((d) => {
  const [, month, day] = d.bs.split("-").map(Number);
  const ad = new Date(`${d.ad}T00:00:00Z`);
  return {
    bs: d.bs,
    weekday: d.weekday.en,
    away: d.days_away,
    events: d.events.map((e) => e.en),
    // "Shrawan 20 (4 August)", for the reply.
    spoken: `${monthName(month)} ${day} (${ad.getUTCDate()} ${ad.toLocaleString("en-GB", { month: "long", timeZone: "UTC" })})`,
  };
});
const [soonest, after] = agentDays;
export const agentExample = {
  question: "Any public holidays in the next three weeks? I'm planning a trip to Kathmandu.",
  tool: transcriptsJson.agent.tool,
  args: JSON.stringify(transcriptsJson.agent.arguments),
  days: agentDays,
  reply:
    `Yes, two. ${soonest.events[0]} is on ${soonest.weekday}, ${soonest.spoken}, in ${soonest.away} days. ` +
    `${after.events[0]} follows on ${after.weekday}, ${after.spoken}, in ${after.away} days.`,
};

/** The JSON transcript without colour codes, for the agents section and the Markdown page. */
export const jsonExample = transcriptsJson.transcripts.find((t) => t.id === "json");

export const commands: { usage: string; does: string }[] = [
  { usage: "nepdate", does: "Today in BS and AD, with tithi, holiday and events" },
  { usage: "nepdate info 2081-04-15", does: "Everything about one day, including fiscal year and quarter" },
  { usage: "nepdate to-ad 2081-04-15", does: "BS to AD; many dates as arguments or one per line on stdin" },
  { usage: "nepdate to-bs 2024-07-30", does: "AD to BS, with the same input rules" },
  { usage: "nepdate format 2081-04-15 'dd MMMM yyyy'", does: "Pattern tokens, or the short and long styles" },
  { usage: "nepdate parse '15 Shrawan 2081' --lenient", does: "Text to a canonical date" },
  { usage: "nepdate validate 2081-04-33", does: "Exit 0 if every input is valid, 1 otherwise" },
  { usage: "nepdate cal 2081 --year", does: "A month or a whole year, holidays marked" },
  { usage: "nepdate holidays --year 2081", does: "Public holidays in a range" },
  { usage: "nepdate events --month 2081-06", does: "Days with events in a range" },
  { usage: "nepdate next -c 3", does: "The next public holidays and how many days away" },
  { usage: "nepdate add 2081-04-32 +2m", does: "Add days, weeks, months or years" },
  { usage: "nepdate diff 2081-01-01 2082-04-15", does: "Days, and years, months and days, between two dates" },
  { usage: "nepdate fy 2081", does: "A fiscal year's range and quarters" },
  { usage: "nepdate ics --year 2082 > holidays.ics", does: "An iCalendar file for calendar apps" },
  { usage: "nepdate completions bash", does: "Shell completions for bash, zsh, fish, PowerShell and elvish" },
  { usage: "nepdate mcp", does: "The MCP server, over stdio" },
];

export const flags: { flag: string; does: string }[] = [
  { flag: "--json", does: "One JSON value on stdout, schema 1" },
  { flag: "--ndjson", does: "One JSON object per line, for bulk input and lists" },
  { flag: "-n, --lang ne", does: "Nepali names and digits" },
  { flag: "--tz ZONE", does: "Time zone for today; Asia/Kathmandu by default" },
  { flag: "--lenient", does: "Read day-month-year, month names and गते" },
  { flag: "--color never", does: "Colour only on a terminal by default; NO_COLOR turns it off" },
];

export const exitCodes = "0 success, 1 an invalid date, 2 a usage error, 3 no patro data for the range";

export const mcpTools = [
  "today",
  "date_info",
  "bs_to_ad",
  "ad_to_bs",
  "format_date",
  "parse_date",
  "calendar_month",
  "holidays",
  "events",
  "next_holidays",
  "add_to_date",
  "date_diff",
  "fiscal_year",
];

const mcpServers = JSON.stringify({ mcpServers: { nepdate: { command: "nepdate", args: ["mcp"] } } }, null, 2);

export interface McpClient {
  id: string;
  name: string;
  /** Where the setting goes, in a sentence. */
  where: string;
  /** What to paste or run. */
  code: string;
  kind: "json" | "shell";
}

export const mcpClients: McpClient[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    where: "Run once in a terminal.",
    code: "claude mcp add nepdate -- nepdate mcp",
    kind: "shell",
  },
  {
    id: "claude-desktop",
    name: "Claude Desktop",
    where: "Settings, Developer, Edit Config opens claude_desktop_config.json. Add the server and restart the app.",
    code: mcpServers,
    kind: "json",
  },
  {
    id: "cursor",
    name: "Cursor",
    where: "In ~/.cursor/mcp.json for every project, or .cursor/mcp.json in one.",
    code: mcpServers,
    kind: "json",
  },
  {
    id: "vscode",
    name: "VS Code",
    where: "In ~/.copilot/mcp-config.json for every workspace, or .mcp.json at a workspace root.",
    code: JSON.stringify(
      { mcpServers: { nepdate: { type: "stdio", command: "nepdate", args: ["mcp"], tools: ["*"] } } },
      null,
      2,
    ),
    kind: "json",
  },
  {
    id: "windsurf",
    name: "Windsurf",
    where: "In ~/.codeium/windsurf/mcp_config.json.",
    code: mcpServers,
    kind: "json",
  },
];

export const archives: { system: string; files: string[] }[] = [
  { system: "Linux, static, any distribution", files: ["nepdate-x86_64-unknown-linux-musl.tar.gz", "nepdate-aarch64-unknown-linux-musl.tar.gz"] },
  { system: "macOS, Apple silicon and Intel", files: ["nepdate-aarch64-apple-darwin.tar.gz", "nepdate-x86_64-apple-darwin.tar.gz"] },
  { system: "Windows, x64 and ARM64", files: ["nepdate-x86_64-pc-windows-msvc.zip", "nepdate-aarch64-pc-windows-msvc.zip"] },
];

/** From the README's performance table: a Windows 11 laptop, release build, scripts/bench.sh. */
export const numbers = {
  startMs: "1",
  millionText: "0.38",
  millionNdjson: "0.79",
  binaryMb: "1.8",
};
export const BENCHMARKS = `${CLI_REPO}#performance`;
