#!/usr/bin/env node
// mdlink — check Markdown docs for broken links, anchors, and (optionally)
// README completeness.
//
//   mdlink [paths...] [--readme] [--external] [--json]
//
// With no paths it finds every *.md / *.markdown file under the current
// directory (skipping node_modules, .git, dist, build, vendor). Checks:
//   - relative file links point to files that exist
//   - in-document #anchors resolve to a heading
//   - cross-file links with an #anchor resolve to a heading in that file
//   - reference-style [text][id] links have a definition
// Exits 1 when anything is broken.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { resolve, dirname, join, relative } from "node:path";
import { parseMarkdown } from "../lib/parse.js";
import { checkLinks } from "../lib/check.js";
import { checkReadme } from "../lib/readme.js";

// --exit-zero: print the same report but always exit 0. The slash command
// passes it, because Claude Code throws away the output of a command that
// exits non-zero, and a report of problems is exactly what Claude should see.
const EXIT_ZERO = process.argv.includes("--exit-zero");
if (EXIT_ZERO) {
  process.argv = process.argv.filter((arg) => arg !== "--exit-zero");
  // Keep the whole report, error messages included, on stdout.
  process.stderr.write = process.stdout.write.bind(process.stdout);
}
const exit = (code) => process.exit(EXIT_ZERO ? 0 : code);

const SKIP_DIRS = new Set([
  "node_modules", ".git", "dist", "build", "out", "vendor",
  ".next", ".cache", "coverage", ".svn",
]);
const MD = /\.(md|markdown|mdx)$/i;

function parseArgs(argv) {
  const opts = { paths: [], readme: false, external: false, json: false, help: false };
  for (const a of argv) {
    if (a === "--readme") opts.readme = true;
    else if (a === "--external") opts.external = true;
    else if (a === "--json") opts.json = true;
    else if (a === "-h" || a === "--help") opts.help = true;
    else opts.paths.push(a);
  }
  return opts;
}

function walk(dir, out) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    if (e.name.startsWith(".") && e.name !== ".") {
      if (e.isDirectory() && SKIP_DIRS.has(e.name)) continue;
    }
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      walk(full, out);
    } else if (MD.test(e.name)) {
      out.push(full);
    }
  }
  return out;
}

// Parse-and-cache a markdown file's headings (for cross-file anchor checks).
const headingCache = new Map();
function slugsForFile(absPath) {
  if (headingCache.has(absPath)) return headingCache.get(absPath);
  let slugs = null;
  if (MD.test(absPath)) {
    try {
      const parsed = parseMarkdown(readFileSync(absPath, "utf8"));
      slugs = parsed.headings.map((h) => h.slug);
    } catch {
      slugs = null;
    }
  }
  headingCache.set(absPath, slugs);
  return slugs;
}

const HELP = `mdlink — check Markdown docs for broken links & gaps

Usage:
  mdlink [paths...] [options]

Options:
  --readme     also check README completeness (title/install/usage/license)
  --external   list http(s)/mailto links as "skipped" (not checked offline)
  --json       machine-readable output
  --exit-zero  report broken links but always exit 0
  -h, --help   show this help

With no paths, scans every .md under the current directory.
Exits 1 when any link is broken (or a required README section is missing).`;

function collectFiles(paths) {
  if (paths.length === 0) return walk(process.cwd(), []).sort();
  const files = [];
  for (const p of paths) {
    const abs = resolve(p);
    if (!existsSync(abs)) {
      console.error(`mdlink: not found: ${p}`);
      continue;
    }
    if (statSync(abs).isDirectory()) walk(abs, files);
    else files.push(abs);
  }
  return [...new Set(files)].sort();
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(HELP);
    return 0;
  }

  const files = collectFiles(opts.paths);
  if (files.length === 0) {
    console.log("No Markdown files found.");
    return 0;
  }

  const report = [];
  let totalBroken = 0;

  for (const file of files) {
    let text;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const parsed = parseMarkdown(text);
    const docDir = dirname(file);

    const { findings, summary } = checkLinks(parsed, {
      checkExternal: opts.external,
      fileExists: (rel) => {
        const abs = resolve(docDir, rel);
        return existsSync(abs);
      },
      headingSlugsFor: (rel) => slugsForFile(resolve(docDir, rel)),
    });

    const broken = findings.filter((f) => f.status === "broken");
    totalBroken += broken.length;
    report.push({ file: relative(process.cwd(), file) || file, summary, broken, findings });
  }

  let readmeReport = null;
  if (opts.readme) {
    const readmePath = files.find((f) => /(^|\/)readme\.(md|markdown)$/i.test(f)) ||
      (existsSync(resolve("README.md")) ? resolve("README.md") : null);
    if (readmePath) {
      const parsed = parseMarkdown(readFileSync(readmePath, "utf8"));
      readmeReport = { file: relative(process.cwd(), readmePath), ...checkReadme(parsed) };
    }
  }

  if (opts.json) {
    console.log(JSON.stringify({ files: report, readme: readmeReport, totalBroken }, null, 2));
    return totalBroken > 0 || (readmeReport && readmeReport.summary.shouldFail) ? 1 : 0;
  }

  for (const r of report) {
    if (r.broken.length === 0) continue;
    console.log(`${r.file}`);
    for (const b of r.broken) {
      console.log(`  ✖ line ${b.line}: ${b.reason}`);
      if (b.text) console.log(`      [${truncate(b.text)}] → ${b.target ?? "(none)"}`);
    }
    console.log("");
  }

  const checkedLinks = report.reduce((n, r) => n + r.summary.total, 0);
  console.log(`${files.length} file(s), ${checkedLinks} link(s) — ${totalBroken} broken`);

  if (readmeReport) {
    console.log("");
    console.log(`README completeness: ${readmeReport.summary.score}% (${readmeReport.file})`);
    for (const f of readmeReport.findings) {
      const mark = f.present ? "✓" : f.status === "missing" ? "✖" : "·";
      console.log(`  ${mark} ${f.section}${f.present ? "" : `  (${f.status})`}`);
    }
  }

  if (totalBroken === 0) console.log("All links resolve.");
  else console.log("Fix the broken links above before publishing these docs.");

  const fail = totalBroken > 0 || (readmeReport && readmeReport.summary.shouldFail);
  return fail ? 1 : 0;
}

function truncate(s, n = 50) {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

exit(main());
