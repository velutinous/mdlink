# mdlink

Check Markdown docs for **broken links** before they ship — missing relative
files, dead `#anchors`, cross-file anchors that don't resolve, and undefined
reference links. Optionally audits README completeness.

**No network calls.** mdlink resolves paths and heading anchors against the
files on disk, so it's fast, deterministic, and safe in CI. External
`http(s)`/`mailto` links are reported but never fetched.

- Zero dependencies. Node ≥ 20.
- Works as a CLI, a Claude Code plugin (skill + `/mdlink:mdlink` command), and a
  GitHub Action step (exits non-zero on a broken link).

## Use it as a CLI

From your repo root:

```bash
npx -y github:velutinous/mdlink            # scan every .md under the current directory
npx -y github:velutinous/mdlink README.md docs/
```

```
README.md
  ✖ line 9: file not found: ./docs/nope.md
      [missing file] → ./docs/nope.md
  ✖ line 9: no heading matches "#install" in this file
      [bad anchor] → #install
  ✖ line 14: no heading "#usage" in ./docs/guide.md
      [see usage] → ./docs/guide.md#usage

2 file(s), 7 link(s) — 3 broken
Fix the broken links above before publishing these docs.
```

### Options

| Flag | Meaning |
|------|---------|
| `--readme` | Also score README completeness (title / install / usage / license). |
| `--external` | List `http(s)`/`mailto` links as *skipped* (not fetched). |
| `--json` | Machine-readable output. |
| `-h, --help` | Show help. |

Exits `1` when any link is broken.

## What it checks

- **Relative file links** resolve to a file that exists (relative to the doc).
- **In-document `#anchors`** match a heading in the same file, using GitHub's
  slug rules — lowercase, punctuation stripped, spaces to hyphens, and
  duplicate headings get `-1` / `-2` suffixes.
- **Cross-file anchors** (`other.md#section`) resolve to a heading in that file.
- **Reference links** `[text][id]` have a matching `[id]: …` definition.
- Links inside **fenced code blocks and inline code are ignored**, so examples
  aren't false positives.

## Use it in GitHub Actions

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: npx -y github:velutinous/mdlink --readme
```

The step fails the build on a broken link (or a missing required README
section with `--readme`).

## Use it in Claude Code

```
/plugin marketplace add velutinous/claude-plugins
/plugin install mdlink@velutinous
```

The first line adds [one marketplace](https://github.com/velutinous/claude-plugins) that holds all of my Claude Code plugins; you only need it once.

Then run `/mdlink:mdlink` in any project (typing `/mdlink` finds it in the menu),
or let the `mdlink` skill kick in when you write or review docs.

## As a library

The package is not on npm; install it from GitHub:

```bash
npm install github:velutinous/mdlink
```

```js
import { parseMarkdown, checkLinks, slugify } from "@velutinous/mdlink";

slugify("Getting Started"); // "getting-started"

const parsed = parseMarkdown("# Setup\n\nGo to [install](#installation).");
checkLinks(parsed).summary; // { broken: 1, ... }
```

The core is pure: `checkLinks` takes injected `fileExists` and `headingSlugsFor`
resolvers, so it runs anywhere.

## License

MIT
