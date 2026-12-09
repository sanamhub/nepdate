# Changelog

Changes to the shared data, spec and tools. Ports keep their own changelogs. This repository has
no releases; ports pin a commit in `shared/VERSION` (ADR-0001). Format:
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- `tools/csharp-golden` records from C# NepDate 2.1.0 instead of 2.0.7. Every vector is unchanged
  apart from the version in the `day-diff.tsv` header. C# 2.1.0 no longer throws on a range that
  touches the data end, so the D-16 rows now match C# as well as the ports, and the recorder checks
  that instead of the old C# error.

### Added

- Calendar and patro data imported from C# NepDate at `cb05cb65` and cross-validated:
  `data/calendar/bs-calendar.json` and `data/patro/2077.json` to `2084.json`.
- Specs for the algorithm, formatting, parsing, patro data and C# parity, with deviations D-01 to
  D-16.
- Conformance vectors: month boundaries, parse cases, and golden rows recorded from NepDate 2.0.7.
- A catalogue of C# NepDate's own tests (`spec/vectors/csharp-tests/catalog.tsv`, 542 rows), each
  mapped to the porting phase that covers it.
- `spec/PORT-PLAN.md` (phases and acceptance criteria for a new port) and `spec/BENCHMARK.md`
  (operations, dates and targets, with the C# baseline in `docs/benchmarks/dotnet.md`).
- An exhaustive comparison with the C# code: all 109,212 days in both directions and all 2408
  patro days match.
- Tools: the C# importer, the golden vector generator, `make_vectors.py`, `data_status.py` (how far
  patro data reaches; exits 1 under 183 days of holidays), `data_sanity.py` with
  `data/known-questions.json`, `shared_sync.py`, and unit tests. `scripts/ci.sh` runs them.
- Reusable `shared-check` and `shared-sync` workflows for the ports.
- Known data questions in `data/README.md`: BS 2087 has 367 days and 2090 has 364, the BS 2084 New
  Year event is named "New Year 2083" (U-08), and tithi names ending in `*` or " (K)" are shown
  unchanged until their meaning is known (U-09).
- Draft upstream proposals for C# NepDate (`docs/upstream/proposals.md`), with a size breakdown
  of its DLL.
- `.github/workflows/upstream-sync.yml` and `tools/upstream_sync.py`: the hub re-imports C# NepDate
  every day at 03:15 UTC and on demand, checks the result against the spec, `data_sanity.py` and
  the C# code itself, opens or updates the PR on `bot/upstream-sync`, and opens one issue per
  finding. A new NepDate release on nuget.org is checked on every run. The checks and the one-time
  setup are in `docs/runbooks/data-update.md`.
- `spec/packages.json` lists what each port publishes, in which registry, under which package
  names, with the install command a user types and the workflow that checks the published copy.
  `tools/package_status.py` reads each port's newest scheduled install check and newest scheduled
  registry check from the public GitHub API and writes the status file and a Markdown table, and
  `.github/workflows/package-status.yml` runs it after the last port's weekly check. A check with
  no scheduled run is "not checked", never passing.
- `spec/versions.json` holds the `MAJOR.MINOR` line every SDK shares and each port's released
  version. `tools/version_line.py` validates the file and checks one port's version, and
  `shared-check` runs that check when a port passes `sdk` and `version` (ADR-0007). The site reads
  the versions from the file, and `docs/runbooks/release-minor.md` is the release-day checklist.
- `spec/API.md` lists every public operation with its name in each language, and golden vectors
  cover the whole API; `tools/api_coverage.py` fails when a row has no vector, clock note or
  decision.
- Ports for C, PHP, Dart, Java, Ruby and Zig joined the version line, `spec/versions.json` and
  `spec/packages.json`.
- ADR-0008 (a port that has not released may sit on a later line) and ADR-0009 (what 1.0
  promises). The version line is `1.0`.
- ADR-0011: the performance changes merged after `1.0.0-rc.1` ship in `1.0.0`, as a one-time
  exception to ADR-0009 decision 4.
- ADR-0012: the C# importer reads month lengths from C# NepDate's `MonthTable.cs` when the
  checkout has it, and from the older `NepaliToEnglish.cs` and `EnglishToNepali.cs` otherwise.
  Both layouts give the same `data/`.
- `spec/BENCHMARK.md` has targets and usage floors for Java, Ruby, C, Dart, PHP and Zig, and
  `spec/PARITY.md` D-11 and `spec/API.md` O-07 name the serialization hooks of Java, Ruby and
  Zig.
- nepdate.com (`site/`) and patro.nepdate.com (`patro/`), with the code they share in `web/`
  (ADR-0006, ADR-0010), and a public Nepal holidays calendar feed.

### Changed

- Calendar data synced from NepDate c6fff4f: the BS 2084 New Year event is named "New Year 2084"
  (it read "New Year 2083"), so that known data question is closed.
- The second package in every port is the patro (पात्रो: tithi, holidays, events), named by each
  ecosystem's conventions (ADR-0004). `data/meta/` became `data/patro/` and `spec/META.md` became
  `spec/PATRO.md`. PARITY D-13 records that C# keeps one package.
- Port repositories use the full language name (`nepdate-rust`, `nepdate-typescript`,
  `nepdate-python`); registry packages stay `nepdate` where the name is free (ADR-0001).
- Lenient parsing accepts only ASCII and Devanagari digits and states its `NumberTooLong` and
  empty-input results; ALGORITHM §3 separates `InvalidGregorian` from `OutOfRange`.
- Deviation D-01 covers languages with a forced zero value (Go): the zero value means "no date"
  and every operation on it fails.
- `scripts/ci.sh` reports a skipped check in its last line instead of counting only passed ones.
