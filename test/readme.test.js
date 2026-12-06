import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown } from "../lib/parse.js";
import { checkReadme } from "../lib/readme.js";

const readme = (md) => checkReadme(parseMarkdown(md));

test("a complete README scores 100", () => {
  const md = [
    "# my-tool",
    "A short description.",
    "## Installation",
    "npm i my-tool",
    "## Usage",
    "do the thing",
    "## License",
    "MIT",
  ].join("\n\n");
  const { summary } = readme(md);
  assert.equal(summary.score, 100);
  assert.equal(summary.missing, 0);
  assert.equal(summary.shouldFail, false);
});

test("missing title is a required failure", () => {
  const { summary, findings } = readme("Just some prose with no heading.");
  assert.equal(summary.shouldFail, true);
  const title = findings.find((f) => f.section === "Title");
  assert.equal(title.present, false);
  assert.equal(title.status, "missing");
});

test("missing usage is a suggestion, not a failure", () => {
  const md = "# tool\n\n## License\n\nMIT\n";
  const { findings, summary } = readme(md);
  const usage = findings.find((f) => f.section === "Usage");
  assert.equal(usage.status, "suggested");
  assert.equal(summary.shouldFail, false); // title present → no required failure
});

test("keyword matching is fuzzy and case-insensitive", () => {
  const md = "# tool\n\n## Getting Started\n\n## Quick Start\n\n## Licence\n";
  const { findings } = readme(md);
  assert.equal(findings.find((f) => f.section === "Installation").present, true);
  assert.equal(findings.find((f) => f.section === "Usage").present, true);
  assert.equal(findings.find((f) => f.section === "License").present, true); // British spelling
});

test("score is a percentage of present sections", () => {
  const md = "# tool\n\n## Usage\n\nx\n";
  const { summary } = readme(md); // title + usage present of 4
  assert.equal(summary.score, 50);
});
