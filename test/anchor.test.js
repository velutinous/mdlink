import { test } from "node:test";
import assert from "node:assert/strict";
import { slugify, headingSlugs } from "../lib/anchor.js";

test("slugify lowercases and hyphenates", () => {
  assert.equal(slugify("Getting Started"), "getting-started");
  assert.equal(slugify("API Reference"), "api-reference");
});

test("slugify drops punctuation and emphasis markers", () => {
  assert.equal(slugify("What's new?"), "whats-new");
  assert.equal(slugify("`code` and *bold*"), "code-and-bold");
  assert.equal(slugify("Section 1.2: Setup!"), "section-12-setup");
});

test("slugify keeps hyphens and numbers", () => {
  assert.equal(slugify("zero-dependencies v2"), "zero-dependencies-v2");
});

test("headingSlugs de-dupes like GitHub", () => {
  assert.deepEqual(
    headingSlugs(["Install", "Usage", "Install", "Install"]),
    ["install", "usage", "install-1", "install-2"],
  );
});

test("headingSlugs handles unicode letters", () => {
  assert.equal(slugify("Café Menu"), "café-menu");
});
