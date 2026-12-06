// A light README completeness check. Pure — operates on a parsed document.
//
//   checkReadme(parsed, { sections } = {}) -> { findings, summary }
//
// It looks for the sections a good README usually carries, matching a heading
// whose text contains any of a set of keywords (case-insensitive). Missing
// sections are warnings, not errors — a README can be legitimately short.

const DEFAULT_SECTIONS = [
  { name: "Title", keywords: null, level: 1, required: true },
  { name: "Installation", keywords: ["install", "setup", "getting started"] },
  { name: "Usage", keywords: ["usage", "use it", "example", "quick start", "how it works"] },
  { name: "License", keywords: ["license", "licence"] },
];

export function checkReadme(parsed, { sections = DEFAULT_SECTIONS } = {}) {
  const headings = parsed.headings || [];
  const findings = [];

  for (const section of sections) {
    let present;
    if (section.level === 1) {
      present = headings.some((h) => h.level === 1 && h.text.trim() !== "");
    } else {
      present = headings.some((h) =>
        section.keywords.some((k) => h.text.toLowerCase().includes(k)),
      );
    }
    findings.push({
      section: section.name,
      present,
      status: present ? "ok" : section.required ? "missing" : "suggested",
    });
  }

  // Does the document have any prose at all beyond headings/links?
  const missing = findings.filter((f) => !f.present && f.status === "missing");
  const suggested = findings.filter((f) => !f.present && f.status === "suggested");
  const score = Math.round((findings.filter((f) => f.present).length / findings.length) * 100);

  return {
    findings,
    summary: {
      total: findings.length,
      present: findings.filter((f) => f.present).length,
      missing: missing.length,
      suggested: suggested.length,
      score,
      shouldFail: missing.length > 0,
    },
  };
}
