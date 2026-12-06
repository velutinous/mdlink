import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown } from "../lib/parse.js";
import { checkLinks } from "../lib/check.js";

const check = (md, opts) => checkLinks(parseMarkdown(md), opts);

test("existing relative file is ok", () => {
  const { summary } = check("[x](./a.md)", { fileExists: () => true });
  assert.equal(summary.broken, 0);
  assert.equal(summary.ok, 1);
});

test("missing relative file is broken", () => {
  const { findings, summary } = check("[x](./missing.md)", { fileExists: () => false });
  assert.equal(summary.broken, 1);
  assert.match(findings[0].reason, /file not found/);
});

test("in-document anchor resolves against headings", () => {
  const md = "# Setup\n\nGo to [setup](#setup).\n";
  const { summary } = check(md);
  assert.equal(summary.broken, 0);
});

test("in-document anchor to a missing heading is broken", () => {
  const md = "# Setup\n\nGo to [install](#installation).\n";
  const { findings, summary } = check(md);
  assert.equal(summary.broken, 1);
  assert.match(findings[0].reason, /no heading/);
});

test("cross-file anchor checked against that file's headings", () => {
  const md = "[there](./other.md#usage)";
  const ok = check(md, { fileExists: () => true, headingSlugsFor: () => ["usage", "install"] });
  assert.equal(ok.summary.broken, 0);
  const bad = check(md, { fileExists: () => true, headingSlugsFor: () => ["install"] });
  assert.equal(bad.summary.broken, 1);
  assert.match(bad.findings[0].reason, /no heading "#usage"/);
});

test("cross-file anchor skipped when target has no heading list", () => {
  const { summary } = check("[x](./data.json#frag)", {
    fileExists: () => true,
    headingSlugsFor: () => null,
  });
  assert.equal(summary.broken, 0);
});

test("external links are ok by default, skipped with --external", () => {
  const md = "[site](https://example.com) and [mail](mailto:a@b.com)";
  const def = check(md);
  assert.equal(def.summary.broken, 0);
  assert.equal(def.summary.ok, 2);
  const ext = check(md, { checkExternal: true });
  assert.equal(ext.summary.skipped, 2);
});

test("undefined reference link is broken", () => {
  const { findings, summary } = check("[x][nope]");
  assert.equal(summary.broken, 1);
  assert.match(findings[0].reason, /no definition/);
});

test("defined reference link resolves to its target", () => {
  const md = "[x][id]\n\n[id]: ./real.md";
  const { summary } = check(md, { fileExists: () => true });
  assert.equal(summary.broken, 0);
});

test("empty link target is broken", () => {
  const { summary } = check("[x]()", { fileExists: () => true });
  assert.equal(summary.broken, 1);
});

test("anchor comparison is case-insensitive and url-decoded", () => {
  const md = "# Café Menu\n\n[m](#Caf%C3%A9-Menu)\n";
  const { summary } = check(md);
  assert.equal(summary.broken, 0);
});

test("shouldFail reflects broken count", () => {
  assert.equal(check("[x](#no)").summary.shouldFail, true);
  assert.equal(check("# yes\n[x](#yes)").summary.shouldFail, false);
});
