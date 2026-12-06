import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown } from "../lib/parse.js";

test("extracts inline links with line numbers", () => {
  const { links } = parseMarkdown("See [the docs](./docs/guide.md) for more.\n");
  assert.equal(links.length, 1);
  assert.equal(links[0].target, "./docs/guide.md");
  assert.equal(links[0].text, "the docs");
  assert.equal(links[0].line, 1);
  assert.equal(links[0].kind, "inline");
});

test("ignores a link title", () => {
  const { links } = parseMarkdown('[x](http://e.com "a title")');
  assert.equal(links[0].target, "http://e.com");
});

test("distinguishes images", () => {
  const { links } = parseMarkdown("![alt](./img.png)");
  assert.equal(links[0].kind, "image");
  assert.equal(links[0].target, "./img.png");
});

test("parses reference links and definitions", () => {
  const md = "Use [the tool][tool] today.\n\n[tool]: https://example.com/tool\n";
  const { links, definitions } = parseMarkdown(md);
  assert.equal(links[0].kind, "reference");
  assert.equal(links[0].refId, "tool");
  assert.equal(definitions.get("tool").target, "https://example.com/tool");
});

test("collapsed reference uses the text as id", () => {
  const { links } = parseMarkdown("[Tool][]\n\n[tool]: http://e.com");
  assert.equal(links[0].refId, "tool");
});

test("autolinks", () => {
  const { links } = parseMarkdown("Mail <mailto:a@b.com> or <https://x.y>.");
  const targets = links.map((l) => l.target);
  assert.ok(targets.includes("mailto:a@b.com"));
  assert.ok(targets.includes("https://x.y"));
});

test("ignores links inside fenced code blocks", () => {
  const md = "Real [a](x.md)\n\n```\nnot [b](y.md) a link\n```\n\nReal [c](z.md)\n";
  const { links } = parseMarkdown(md);
  assert.deepEqual(links.map((l) => l.target), ["x.md", "z.md"]);
});

test("ignores links inside inline code spans", () => {
  const { links } = parseMarkdown("Use `[notalink](x.md)` but [real](y.md).");
  assert.deepEqual(links.map((l) => l.target), ["y.md"]);
});

test("parses headings with slugs", () => {
  const { headings } = parseMarkdown("# Title\n\n## Getting Started\n\n## Getting Started\n");
  assert.equal(headings.length, 3);
  assert.equal(headings[0].level, 1);
  assert.deepEqual(headings.map((h) => h.slug), ["title", "getting-started", "getting-started-1"]);
});

test("does not treat a heading inside a fence as a heading", () => {
  const { headings } = parseMarkdown("# Real\n\n```\n# Fake\n```\n");
  assert.equal(headings.length, 1);
  assert.equal(headings[0].text, "Real");
});

test("normalizes CRLF", () => {
  const { links } = parseMarkdown("[a](x.md)\r\n[b](y.md)\r\n");
  assert.deepEqual(links.map((l) => l.line), [1, 2]);
});
