---
name: mdlink
description: Use when writing, reviewing, or publishing Markdown docs (READMEs, docs/ folders, wikis) to catch broken links before they ship — missing relative files, dead #anchors, cross-file anchors that don't resolve, and undefined reference links. Can also audit README completeness.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/mdlink.mjs" *)
---

# mdlink

Check Markdown documents for broken links and gaps, with **no network calls** —
it resolves relative paths and heading anchors against the files on disk, so
it's fast and deterministic and safe to run in CI.

## When to use this

- Before committing or publishing docs, a README, or a `docs/` folder.
- After renaming or moving a file (links pointing at its old path break silently).
- When reviewing a PR that touches Markdown.
- To audit whether a README has the sections readers expect.

## How to run it

From the repo root:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/mdlink.mjs"
```

That scans every `.md` under the current directory. Or pass specific paths:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/mdlink.mjs" README.md docs/
```

Options:

- `--readme` — also score README completeness (title / install / usage / license).
- `--external` — list `http(s)`/`mailto` links as *skipped* (they aren't fetched;
  mdlink never makes network requests).
- `--json` — machine-readable output.

Exits `1` when any link is broken, so it drops straight into a CI step.

## What it checks

- **Relative file links** resolve to a file that exists (relative to the doc).
- **In-document `#anchors`** match a heading in the same file (GitHub slug rules,
  including duplicate-heading `-1`/`-2` suffixes).
- **Cross-file anchors** (`other.md#section`) resolve to a heading in that file.
- **Reference links** `[text][id]` have a matching `[id]: …` definition.
- Links inside fenced code blocks and inline code are **ignored** (not false positives).

## What to tell the user

Group broken links by file and give each one's line, the link text, and why it's
broken (missing file, no such heading, undefined reference). Suggest the fix —
usually the file moved (update the path) or a heading was renamed (update the
anchor). For `--readme`, report the completeness score and which sections are
missing, but treat missing sections as advice, not a hard failure, since a short
README can be fine.
