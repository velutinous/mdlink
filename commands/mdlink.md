---
description: Check this project's Markdown docs for broken links and anchors
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/mdlink.mjs" *)
---

Check the project's Markdown documents for broken links.

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/mdlink.mjs" --exit-zero $ARGUMENTS`

Based on the output above:

- Group the broken links by file and give each one's line, the link text, and
  the reason (missing file, no such heading, undefined reference).
- Suggest the fix for each — usually the target file moved (update the path) or
  a heading was renamed (update the `#anchor`).
- If `--readme` was passed, report the completeness score and which sections are
  missing, treating missing sections as advice rather than a hard failure.

mdlink makes no network calls, so external `http(s)` links are reported but not
fetched.
