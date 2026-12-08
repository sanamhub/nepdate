# ADR-0014: The nepdate command-line tool, an app outside the SDK line

- **Status:** proposed
- **Date:** 2026-12-08
- **Approved by:** (pending)

## Context

NepDate has 13 SDKs, two websites and two apps (MitiBar, the mobile app). Nothing serves a person
in a terminal, a shell script, or an AI agent that can run commands but cannot add a library.
Agents already find NepDate through the sites (ADR-0010); the next question they ask is a date,
and today they guess month lengths. The owner decided on 2026-12-08 to build a command-line tool
on the Rust crates, with JSON output and an MCP server for agents.

ADR-0007 decision 6 already puts apps outside the SDK version line. The tool needs the same
treatment written down for it, a place on nepdate.com, and an answer to whether it counts as a
port in `spec/packages.json` and `spec/versions.json`.

## Decision

1. **`sanamhub/nepdate-cli` is an app, like MitiBar**: its own repository, its own SemVer line
   starting at 1.0.0, outside `spec/versions.json`. Its changelog names the `nepdate` crate
   version of each release. It is not a port and is not listed in `spec/packages.json`.
2. **It holds no calendar logic or data.** Every answer comes from `nepdate` and `nepdate-patro`.
   A data update in the hub reaches the tool as a patch release after the Rust crates release.
3. **The binary is `nepdate`.** The Cargo package is `nepalidate-cli` and is not published to
   crates.io, where `nepdate-cli` belongs to another author. Releases are GitHub archives for six
   targets with SHA256SUMS and attestations, plus install scripts for Linux, macOS and Windows.
4. **nepdate.com gets a `/cli` page**, built from `site/` like `/mitibar`: install commands per
   system, the command table, the JSON and MCP section for agents, with a Markdown form for the
   agent Worker (ADR-0010 decision 2). The home page and the agent `llms.txt` link it.
5. **Its JSON schema and MCP tool list are the tool's own public interface** (`docs/json.md` in its
   repository). They follow the hub spec's names (`bs`, `ad`, tithi, events in `en` and `ne`) but
   the hub spec does not define them.

## Consequences

- Release day for an SDK minor does not include the tool; a tool release follows when it moves to
  the new crates.
- The site has one more page to keep in step with the tool's README.
- Agents get a fixed JSON shape and an MCP server for BS questions, which the readiness checks
  behind ADR-0010 can point at.

## Alternatives considered

- **Join the SDK lockstep:** every SDK minor would force an empty tool release, and the tool's
  interface (commands, JSON) is not the SDK API that ADR-0009 promises.
- **A binary inside `nepdate-rust`:** couples the tool's releases to the crates' and puts clap in
  the library workspace.
- **No site page, README only:** people and agents find NepDate through nepdate.com first.
