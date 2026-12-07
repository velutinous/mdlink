import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "mdlink.mjs");
const run = (args, cwd) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", cwd });

function brokenDocs() {
  const dir = mkdtempSync(path.join(tmpdir(), "mdlink-exit-"));
  writeFileSync(path.join(dir, "README.md"), "# Title\n\nSee [the guide](docs/missing.md).\n");
  return dir;
}

test("a broken link exits 1, for scripts and CI", () => {
  const r = run([], brokenDocs());
  assert.equal(r.status, 1);
  assert.match(r.stdout, /docs\/missing\.md/);
});

test("--exit-zero reports the same link and exits 0, for the slash command", () => {
  const r = run(["--exit-zero"], brokenDocs());
  assert.equal(r.status, 0);
  assert.match(r.stdout, /docs\/missing\.md/);
});
