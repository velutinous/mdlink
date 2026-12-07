# Changelog

## [1.0.1] - 2026-12-07

### Fixed

- `/mdlink:mdlink` now runs outside auto mode. The command pre-approves the plugin's own script with `allowed-tools`; without that, Claude Code refuses to run a command embedded in a slash command and the whole invocation stops.
- `/mdlink:mdlink` now shows its report when there is something to report. The script exits 1 in that case, and Claude Code discards the output of an embedded command that exits non-zero, so Claude never saw the result. The command now passes `--exit-zero`. The CLI's exit codes are unchanged for scripts and CI.
- The skill told Claude to run `scripts/mdlink.mjs` relative to your project, where that file does not exist. It now points at the script inside the plugin.
- README: `npx @velutinous/mdlink` named an npm package that was never published. The instructions now use `npx -y github:velutinous/mdlink` and `npm install github:velutinous/mdlink`, which work.

### Changed

- Install from the shared marketplace: `/plugin marketplace add velutinous/claude-plugins`, then `/plugin install mdlink@velutinous`. The marketplace file in this repository is gone. Several of my plugins each declared a marketplace with the same name, Claude Code keeps one marketplace per name, and installing a second plugin could stop the first from loading.
- The README names the slash command by its full name, `/mdlink:mdlink`, and shows how to run the CLI without installing it (`npx -y github:velutinous/mdlink`).
- The skill pre-approves the plugin's own read-only script, so Claude can run it without a permission prompt.

### Added

- `--exit-zero` on the CLI: print the same report, error messages included, on stdout and always exit 0.

- `test/wiring.test.js`: checks that each command is pre-approved for exactly the script it runs, passes `--exit-zero`, and points at a script that exists in the plugin.

### How this was checked

Unit tests (including new CLI tests for `--exit-zero`), `claude plugin validate`, and an install through the shared marketplace with Claude Code 2.1.337. The slash-command fixes follow the Claude Code documentation for embedded commands; they have not yet been exercised in a live Claude session.

## [1.0.0] - 2026-12-06

First release.
