// gates-idref.mjs — a rule id quoted in prose must lead somewhere.
//
// A document says "BR-71 forbids selling sponsor slots before 20,000 visitors". The reader
// wants to check that rule: which document owns it, which section. Written as plain `BR-71`
// the answer is nowhere. Written as `[BR-71]` plus a reference definition in the same file,
// it is one click.
//
// This gate is the mechanism the skill was missing. Without it, a document could cite 66 rule
// ids as dead text and pass every other gate, because no gate looked at ids at all.
//
// The contract, deliberately simple:
//   1. every cited id has a definition line somewhere in the document
//        [BR-71]: ../brs/BRS.md#12-business-rules
//   2. that definition points at a file that exists
//   3. and at an anchor that exists in that file
//   4. a definition that no line cites is reported as stale, because it outlives the citation
//
// Ids inside fenced code blocks are skipped: markdown does not render links there.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { anchorsOfText } from "./anchor.mjs";
import { matchesAny } from "./config.mjs";

/** Rule ids this gate understands. `REQ-2` and `DEC-10` are atlas nodes, not document ids. */
const ID_RE = /\b(?:BR|FR|NFR|AC)-\d+[a-z]?\b/g;

/** `[BR-71]: ../brs/BRS.md#anchor` — a markdown reference definition. */
const DEF_RE = /^\[((?:BR|FR|NFR|AC)-\d+[a-z]?)\]:\s*(\S+)\s*$/;

/** Remove fenced blocks: a link inside one is not rendered. */
const stripFences = (text) => text.replace(/^\s*```[\s\S]*?^\s*```/gm, "");

export function lintIdRefs(root, files, cfg = {}) {
  const fails = [];
  const anchorCache = new Map();

  // A document that OWNS the rules defines them; it does not cite them. The BRS is the obvious
  // case: its tables are where BR-1 is written down, so demanding a link to itself is circular.
  // Ownership is declared in config (`idRefs.owner: ["docs/brs/**"]`) instead of guessed from a
  // folder name, because a project may keep its rules somewhere else.
  const owners = cfg.owner || [];
  const isOwner = (rel) => owners.length > 0 && matchesAny(rel, owners);

  for (const rel of files) {
    if (isOwner(rel)) continue;
    const abs = join(root, rel);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, "utf8");
    const prose = stripFences(text);

    // --- 1. collect definitions ------------------------------------------------------------
    const defined = new Map();
    for (const line of text.split("\n")) {
      const m = DEF_RE.exec(line.trim());
      if (m) defined.set(m[1], m[2]);
    }

    // --- 2. every cited id must be defined --------------------------------------------------
    // The definition lines are removed first. Otherwise `[BR-9]: ...` counts as a citation of
    // BR-9 and a document whose only mention of an id is its own definition looks correct.
    const citedText = prose
      .split("\n")
      .filter((l) => !DEF_RE.test(l.trim()))
      .join("\n");
    const cited = new Set(citedText.match(ID_RE) || []);
    const missing = [...cited].filter((id) => !defined.has(id)).sort();
    if (missing.length) {
      fails.push({
        rule: "id-ref",
        line: 0,
        msg:
          `${missing.length} rule id(s) cited as plain text: ${missing.slice(0, 6).join(", ")}` +
          `${missing.length > 6 ? ", ..." : ""}; define "${missing[0]}: <file>#<anchor>" and cite [${missing[0]}]`,
      });
    }

    // --- 3. a definition must resolve --------------------------------------------------------
    const base = dirname(abs);
    for (const [id, target] of defined) {
      const [rawPath, rawAnchor] = target.split("#");
      if (!rawPath) {
        fails.push({ rule: "id-ref", line: 0, msg: `${id} has no file in its definition: ${target}` });
        continue;
      }
      const dest = resolve(base, decodeURI(rawPath));
      if (!existsSync(dest)) {
        fails.push({ rule: "id-ref", line: 0, msg: `${id} points at a file that does not exist: ${target}` });
        continue;
      }
      if (rawAnchor && dest.endsWith(".md")) {
        if (!anchorCache.has(dest)) anchorCache.set(dest, anchorsOfText(readFileSync(dest, "utf8")));
        const want = decodeURI(rawAnchor).toLowerCase();
        if (!anchorCache.get(dest).has(want)) {
          fails.push({
            rule: "id-ref",
            line: 0,
            msg: `${id} points at an anchor that is not in ${rawPath}: #${want}`,
          });
        }
      }
    }

    // --- 4. a definition nobody cites --------------------------------------------------------
    // A definition that no line uses is a leftover from a rewrite: it makes the block look
    // complete while the id it guards has already left the prose.
    const unused = [...defined.keys()].filter((id) => !cited.has(id)).sort();
    if (unused.length && !cfg.allowUnusedIds) {
      fails.push({
        rule: "id-ref-unused",
        line: 0,
        msg: `${unused.length} definition(s) never cited: ${unused.slice(0, 6).join(", ")}; delete them or cite them`,
      });
    }
  }

  return { fails };
}
