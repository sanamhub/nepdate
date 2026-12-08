// Records the terminal on the /cli page from a real nepdate binary, so the page shows the tool's
// own output, colours included. Run it when a CLI release changes what these commands print:
//
//   bun scripts/cli-transcripts.ts <path-to-nepdate>
//
// "Today" is fixed with NEPDATE_TODAY, so the transcripts do not go stale; the page says which
// day they show. Writes src/data/cli-transcripts.json.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const TODAY = "2081-04-15";

const commands: { id: string; args: string[] }[] = [
  { id: "today", args: [] },
  { id: "cal", args: ["cal"] },
  { id: "next", args: ["next", "-c", "3"] },
  { id: "json", args: ["to-bs", "2024-07-30", "--json"] },
];

const binary = process.argv[2];
if (!binary) {
  console.error("Usage: bun scripts/cli-transcripts.ts <path-to-nepdate>");
  process.exit(2);
}

// English output whatever the shell's settings, with colour.
const { NO_COLOR: _, NEPDATE_LANG: __, ...env } = process.env;

const version = spawnSync(binary, ["--version"], { encoding: "utf8" }).stdout.trim();
const transcripts = commands.map(({ id, args }) => {
  const run = spawnSync(binary, [...args, "--color", "always"], { encoding: "utf8", env: { ...env, NEPDATE_TODAY: TODAY } });
  if (run.status !== 0) throw new Error(`nepdate ${args.join(" ")} exited with ${run.status}`);
  return { id, command: ["nepdate", ...args].join(" "), output: run.stdout.trimEnd() };
});

const out = new URL("../src/data/cli-transcripts.json", import.meta.url);
writeFileSync(out, `${JSON.stringify({ version, today: TODAY, transcripts }, null, 2)}\n`);
console.log(`Wrote ${transcripts.length} transcripts from ${version}.`);
