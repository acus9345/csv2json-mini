# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project uses [Semantic Versioning](https://semver.org/).

## [0.2.1] - 2026-12-27

### Fixed

- A row holding only a quoted empty value (`""`) is kept. It used to be dropped as a blank line, so single-column files lost rows.
- Errors about a row or the header give the right line when blank lines or values with line breaks come before it.
- `--trim` / `trim: true` leaves spaces inside quoted values alone, as documented.

## [0.2.0] - 2026-10-18

### Added

- Published on npm: `npm install csv2json-mini`, or run it with `npx csv2json-mini`.
- `require("csv2json-mini")` works on Node 22.12 or newer.

### Changed

- The repository is public, and CI runs on Linux, Windows and macOS again.

## [0.1.1] - 2026-10-18

### Changed

- CI runs on Ubuntu only, to save paid Actions minutes in this private repo.

## [0.1.0] - 2026-10-18

### Added

- First release.
