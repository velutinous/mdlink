// GitHub-style heading slugs and slug de-duplication. Pure.
//
//   slugify(text)        -> a single GitHub-style anchor slug
//   headingSlugs(texts)  -> slugs for a list of heading texts, de-duped like GitHub

// GitHub's algorithm: lowercase, strip anything that isn't a word char,
// space or hyphen, then turn spaces into hyphens. Emoji and punctuation are
// dropped; existing hyphens are kept.
export function slugify(text) {
  return String(text)
    .trim()
    .toLowerCase()
    // drop markdown emphasis/code markers before stripping
    .replace(/[`*_~]/g, "")
    // remove anything that's not a letter, number, space or hyphen
    // (Unicode letters/numbers are kept)
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s/g, "-");
}

// When several headings slugify to the same value, GitHub appends -1, -2, …
// to the later ones. Returns slugs in the same order as the input.
export function headingSlugs(texts) {
  const counts = new Map();
  const out = [];
  for (const t of texts) {
    const base = slugify(t);
    const n = counts.get(base) ?? 0;
    counts.set(base, n + 1);
    out.push(n === 0 ? base : `${base}-${n}`);
  }
  return out;
}
