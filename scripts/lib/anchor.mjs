// anchor.mjs — the one place a heading becomes a URL fragment.
//
// Three copies of this rule existed (gates-links, config, docindex) and they disagreed:
// "## 8.15 Gerbang — verifikasi" produced `815-gerbang--verifikasi` in one and
// `-815-gerbang--verifikasi` in another. A document was then reported as having a dead anchor
// by one gate and a working one by another, and neither answer could be trusted.
//
// GitHub (github-slugger) does all of this:
//   - lowercase
//   - drop every character that is not a letter, digit, space, `-`, or `_`
//   - collapse nothing: "a - b" becomes `a---b`, because the spaces survive as hyphens
//   - turn each remaining space into one hyphen
//   - append `-1`, `-2` to a repeated heading
//
// The "collapse nothing" part is the one a hand-written slug gets wrong. Collapsing runs
// reports a working link as dead on any heading that contains " - ".

/** GitHub-compatible slug for one heading line or heading title. */
export function slugifyHeading(heading) {
  return heading
    .replace(/^#+\s+/, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/ /g, "-");
}

/**
 * Every anchor a document exposes, including the `-1`, `-2` suffixes GitHub adds when two
 * headings share a title. Returns a Set of anchors, lowercased, without the leading `#`.
 */
export function anchorsOfText(text) {
  const out = new Set();
  const seen = new Map();
  let fence = false;
  for (const line of text.split("\n")) {
    if (/^\s*```/.test(line)) {
      fence = !fence;
      continue;
    }
    if (fence || !/^#{1,6}\s+/.test(line)) continue;
    const base = slugifyHeading(line);
    const n = seen.get(base) || 0;
    seen.set(base, n + 1);
    out.add(n === 0 ? base : `${base}-${n}`);
  }
  return out;
}
