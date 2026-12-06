// Classify and check the links parsed from a Markdown document. Pure given
// injected resolvers, so it's fully testable without a filesystem.
//
//   checkLinks(parsed, {
//     fileExists,         // (relTarget) -> boolean   (does the linked file exist?)
//     headingSlugsFor,    // (relTarget) -> string[] | null  (slugs in a linked .md file; null if not markdown/unreadable)
//     checkExternal,      // default false — report http(s)/mailto links as skipped
//   }) -> { findings, summary }
//
// A finding: { line, text, target, category, status, reason }
//   category: external | anchor | file | file-anchor | reference
//   status:   ok | broken | skipped

const PROTOCOL = /^(?:https?|ftp|mailto|tel):/i;

export function checkLinks(parsed, opts = {}) {
  const {
    fileExists = () => false,
    headingSlugsFor = () => null,
    checkExternal = false,
  } = opts;

  const localSlugs = new Set((parsed.headings || []).map((h) => h.slug));
  const findings = [];

  for (const link of parsed.links || []) {
    let target = link.target;
    let category = link.kind === "reference" ? "reference" : "link";

    // Resolve reference-style links through their definitions.
    if (link.kind === "reference") {
      const def = parsed.definitions && parsed.definitions.get(link.refId);
      if (!def) {
        findings.push(mk(link, link.refId, "reference", "broken",
          `no definition for reference [${link.refId}]`));
        continue;
      }
      target = def.target;
    }

    if (target == null || target.trim() === "") {
      findings.push(mk(link, target, "file", "broken", "empty link target"));
      continue;
    }
    target = target.trim();

    // External protocols — not resolvable offline.
    if (PROTOCOL.test(target)) {
      findings.push(mk(link, target, "external",
        checkExternal ? "skipped" : "ok",
        checkExternal ? "external link not checked offline" : "external link"));
      continue;
    }

    // Pure in-document anchor.
    if (target.startsWith("#")) {
      const anchor = decodeAnchor(target.slice(1));
      const ok = localSlugs.has(anchor);
      findings.push(mk(link, target, "anchor", ok ? "ok" : "broken",
        ok ? "anchor resolves" : `no heading matches "#${anchor}" in this file`));
      continue;
    }

    // Relative file link, optionally with an #anchor.
    const hash = target.indexOf("#");
    const filePart = hash === -1 ? target : target.slice(0, hash);
    const anchorPart = hash === -1 ? null : decodeAnchor(target.slice(hash + 1));

    if (filePart === "") {
      findings.push(mk(link, target, "file", "broken", "empty file path"));
      continue;
    }

    if (!fileExists(filePart)) {
      findings.push(mk(link, target, "file", "broken", `file not found: ${filePart}`));
      continue;
    }

    if (anchorPart) {
      const slugs = headingSlugsFor(filePart);
      if (Array.isArray(slugs) && !slugs.includes(anchorPart)) {
        findings.push(mk(link, target, "file-anchor", "broken",
          `no heading "#${anchorPart}" in ${filePart}`));
        continue;
      }
    }

    findings.push(mk(link, target, anchorPart ? "file-anchor" : "file", "ok", "resolves"));
  }

  const broken = findings.filter((f) => f.status === "broken");
  const summary = {
    total: findings.length,
    broken: broken.length,
    skipped: findings.filter((f) => f.status === "skipped").length,
    ok: findings.filter((f) => f.status === "ok").length,
    shouldFail: broken.length > 0,
  };
  return { findings, summary };
}

function mk(link, target, category, status, reason) {
  return { line: link.line, text: link.text, target, category, status, reason };
}

// Anchors in links are URL-encoded and case-insensitive; our slugs are lowercase.
function decodeAnchor(a) {
  let s = a;
  try {
    s = decodeURIComponent(a);
  } catch {
    /* leave as-is on malformed escapes */
  }
  return s.toLowerCase();
}
