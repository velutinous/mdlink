// Parse a Markdown document into the pieces a link checker needs. Pure.
//
//   parseMarkdown(text) -> { links, headings, definitions }
//
// links:       [{ text, target, line, kind }]  kind: inline | reference | autolink | image
// headings:    [{ text, level, line }]
// definitions: Map<lowercased id, { target, line }>   (reference-style [id]: url)
//
// Fenced code blocks (``` or ~~~) and inline code spans are ignored, so a
// bracketed example inside code is never mistaken for a link.

import { headingSlugs } from "./anchor.js";

const FENCE = /^(\s*)(```+|~~~+)/;
const ATX_HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
// [text](target "title")  — target captured up to space-before-title or ).
const INLINE_LINK = /(!?)\[([^\]]*)\]\(\s*(<[^>]*>|[^\s)]*)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
// [text][id]  or  [text][]  (collapsed/shortcut handled below)
const REFERENCE_LINK = /(!?)\[([^\]]+)\]\[([^\]]*)\]/g;
// [id]: url "title"
const DEFINITION = /^\s{0,3}\[([^\]]+)\]:\s*(<[^>]*>|\S+)/;
// <https://…> or <mailto:…> autolink
const AUTOLINK = /<((?:https?|mailto|ftp):[^>\s]+)>/g;

function stripAngle(s) {
  return s.startsWith("<") && s.endsWith(">") ? s.slice(1, -1) : s;
}

// Blank out inline code spans so brackets inside them aren't parsed as links,
// while keeping column/offset positions stable.
function maskInlineCode(line) {
  return line.replace(/`+[^`]*`+/g, (m) => " ".repeat(m.length));
}

export function parseMarkdown(text) {
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
  const links = [];
  const headings = [];
  const definitions = new Map();

  let inFence = false;
  let fenceMarker = "";

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;

    // Fenced code block tracking.
    const fence = raw.match(FENCE);
    if (fence) {
      const marker = fence[2][0];
      if (!inFence) {
        inFence = true;
        fenceMarker = marker;
        continue;
      }
      if (inFence && marker === fenceMarker) {
        inFence = false;
        fenceMarker = "";
        continue;
      }
    }
    if (inFence) continue;

    const heading = raw.match(ATX_HEADING);
    if (heading) {
      headings.push({ text: heading[2], level: heading[1].length, line: lineNo });
      continue;
    }

    const def = raw.match(DEFINITION);
    if (def) {
      definitions.set(def[1].trim().toLowerCase(), {
        target: stripAngle(def[2]),
        line: lineNo,
      });
      continue;
    }

    const line = maskInlineCode(raw);

    let m;
    INLINE_LINK.lastIndex = 0;
    while ((m = INLINE_LINK.exec(line))) {
      links.push({
        text: m[2],
        target: stripAngle(m[3]),
        line: lineNo,
        kind: m[1] === "!" ? "image" : "inline",
      });
    }

    REFERENCE_LINK.lastIndex = 0;
    while ((m = REFERENCE_LINK.exec(line))) {
      const id = (m[3].trim() || m[2].trim()).toLowerCase();
      links.push({
        text: m[2],
        target: null,
        refId: id,
        line: lineNo,
        kind: m[1] === "!" ? "image" : "reference",
      });
    }

    AUTOLINK.lastIndex = 0;
    while ((m = AUTOLINK.exec(line))) {
      links.push({ text: m[1], target: m[1], line: lineNo, kind: "autolink" });
    }
  }

  // Attach slugs to headings for anchor resolution.
  const slugs = headingSlugs(headings.map((h) => h.text));
  headings.forEach((h, idx) => (h.slug = slugs[idx]));

  return { links, headings, definitions };
}
