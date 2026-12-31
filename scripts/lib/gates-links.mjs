// gates-links.mjs — references must be clickable and must not rot.
//
// Two kinds of reference break silently:
//   1. a document path written as plain text (`docs/srs/SRS.md`) instead of a markdown link.
//      It looks like a reference but cannot be clicked, and it goes stale when the file moves.
//   2. a markdown link whose target does not exist, or whose `#anchor` names a heading that is
//      not in the target. Both render as a link that leads nowhere.
//
// The check runs on the same resolved file list as the shape gates, so a link between two
// governed documents is verified against the file that will actually be published.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, basename } from "node:path";
import { anchorsOfText } from "./anchor.mjs";

const PATHLIKE = /(?:^|[\s(])`?(docs\/[\w./@-]+\.md)`?/g;

/**
 * Markdown link target, optionally wrapped in angle brackets.
 *
 * Two forms are valid and both occur: `[x](docs/a.md)` and `[x](<docs/a b.md>)`. The second
 * exists so a path with spaces survives. A pattern that does not strip the angle brackets
 * captures `<docs/a.md>` as the target, `existsSync` then fails, and every correct link is
 * reported as dead. The clean fixture never used that form, so the selftest could not see it.
 */
const LINK_RE = /!?\[([^\]]*)\]\(\s*<?([^)>\s]+)>?\s*(?:"[^"]*")?\s*\)/g;

/**
 * Heading anchors come from anchor.mjs so this gate and the index generator agree. A second
 * copy of the slug rule is how a working link gets reported as dead.
 */
const headingsOf = (text) => anchorsOfText(text);

export function lintLinks(root, files, { checkDeadLinks = true } = {}) {
  const fails = [];
  const fileSet = new Set(files);
  const anchorCache = new Map();
  const anchors = (abs) => {
    if (!anchorCache.has(abs)) anchorCache.set(abs, headingsOf(readFileSync(abs, "utf8")));
    return anchorCache.get(abs);
  };

  for (const rel of files) {
    const abs = join(root, rel);
    if (!existsSync(abs)) continue;
    const text = readFileSync(abs, "utf8");
    const lines = text.split("\n");
    let inFence = false;

    lines.forEach((line, i) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;

      // A governed path written as plain text is a reference the reader cannot follow.
      for (const m of line.matchAll(PATHLIKE)) {
        const target = m[1];
        if (!fileSet.has(target)) continue;
        // Ignore the path when it already sits inside a markdown link target.
        const idx = m.index + m[0].indexOf(target);
        const before = line.slice(Math.max(0, idx - 3), idx);
        if (before.includes("](")) continue;
        fails.push({
          rule: "links", line: i + 1,
          msg: `${target} written as plain text; use [name](../${relative(dirname(rel), target)})`,
        });
      }

      if (!checkDeadLinks) return;

      // Markdown links and images with a relative target.
      for (const m of line.matchAll(LINK_RE)) {
        const rawTarget = m[2];
        if (/^(?:https?:|mailto:|tel:|#)/.test(rawTarget)) {
          // a bare "#anchor" points inside this document
          if (rawTarget.startsWith("#")) {
            const want = rawTarget.slice(1).toLowerCase();
            if (want && !anchors(abs).has(want)) {
              fails.push({ rule: "anchor", line: i + 1, msg: `#${want} is not a heading in this document` });
            }
          }
          continue;
        }
        const [pathPart, anchorPart] = rawTarget.split("#");
        const targetAbs = resolve(dirname(abs), decodeURI(pathPart));
        if (!existsSync(targetAbs)) {
          fails.push({ rule: "dead-link", line: i + 1, msg: `${rawTarget} does not exist (resolved to ${relative(root, targetAbs)})` });
          continue;
        }
        if (anchorPart && targetAbs.endsWith(".md")) {
          const want = anchorPart.toLowerCase();
          if (!anchors(targetAbs).has(want)) {
            fails.push({
              rule: "anchor", line: i + 1,
              msg: `${basename(targetAbs)}#${want} is not a heading in the target document`,
            });
          }
        }
      }
    });
  }

  return { fails };
}
