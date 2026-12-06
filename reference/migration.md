# Migration: from a prose standard to enforced gates

This is the sequence that worked on a 4,600-line SRS, a 3,500-line BRS, and 41 ASCII diagrams.
Follow the order; skipping a step produces a gate table nobody trusts.

## Phase 0: measure what you have

```bash
wc -l docs/*/*.md
grep -c '```mermaid' docs/*/*.md
grep -c '[│┌└├┤┬┴┼]' docs/*/*.md
grep -c '^## \[' docs/*/CHANGELOG.md
```

Those four numbers tell you which problems are structural (no diagrams), which are formatting
(ASCII boxes), and which are historical (undated changelogs). Fix them in that order.

## Phase 1: convert diagrams first

ASCII diagrams must go before the shape gates matter, because converting them touches more lines
than any other change and would otherwise bury every other diff.

### What each shape becomes

| ASCII shape | Mermaid |
|---|---|
| Boxes with arrows between them | `flowchart TD` or `flowchart LR` |
| A horizontal chain of stages | `flowchart LR` with one node per stage |
| Swimlanes with role columns | `flowchart TD` with `subgraph` per role |
| A sequence of calls between actors | `sequenceDiagram` |
| States with transitions and guards | `stateDiagram-v2` |
| A calendar of recurring events | `timeline` |
| A one-line formula | leave it as ```text; it is not a diagram |
| A prose summary wrapped in a fence | turn it into prose, not a diagram |

### Rules that prevent parser failures

Every one of these came from a real failure during conversion:

1. **Quote every node label.** `A["text"]`, not `A[text]`. An unquoted label holding `(`, `)`,
   `{`, `}`, `[`, `]`, or `:` is read as syntax.
2. **One line per edge.** `A --> B --> C` chains, but three separate edges across three lines are
   easier to review and diff.
3. **`subgraph` needs a matching `end`.** Count them.
4. **No colon inside a `timeline` label.** `00:00` splits the label into `00` and `00`. Write
   `00.00`.
5. **No HTML entities that mermaid parses.** `<br/>` is fine; `<` followed by a letter is not.
6. **Keep labels short.** A 200-character label renders as an unreadable box even when it parses.

### Verification without a browser

```bash
mkdir -p /tmp/mmcheck && cd /tmp/mmcheck
npm init -y >/dev/null && npm i mermaid@11 jsdom --silent
```

```javascript
// /tmp/mmcheck/check.mjs
import fs from "node:fs";
import { JSDOM } from "jsdom";
const dom = new JSDOM("<!DOCTYPE html><body></body>");
global.window = dom.window;
global.document = dom.window.document;
global.Element = dom.window.Element;
global.SVGElement = dom.window.SVGElement;
const mermaid = (await import("mermaid")).default;
mermaid.initialize({ startOnLoad: false });

for (const f of process.argv.slice(2)) {
  const L = fs.readFileSync(f, "utf8").split("\n");
  let inB = false, buf = [];
  L.forEach((l, i) => {
    if (l.startsWith("```")) {
      if (!inB) { inB = l.trim() === "```mermaid"; buf = []; }
      else {
        if (inB) {
          try { await mermaid.parse(buf.join("\n")); console.log(`OK   ${f}:${i + 1}`); }
          catch (e) { console.log(`FAIL ${f}:${i + 1} ${String(e.message).split("\n")[0]}`); }
        }
        inB = false;
      }
      return;
    }
    if (inB) buf.push(l);
  });
}
```

Run it once on every document. Fix until zero FAIL, then delete the scratch directory: the shape
gate covers the common failures, but only a real parser catches the rest. Run the real parser at
least once per migration.

## Phase 2: date the changelogs

A version without a date cannot be reconstructed. Recover dates from git rather than guessing:

```bash
# for each changelog heading without a date
git log -S "## [2.86]" --format=%ad --date=short -- docs/brs/CHANGELOG.md | tail -1
```

`-S` finds the commit that introduced the string; `tail -1` gives the first one. Write
`## [2.86] - 2026-12-07`. Entries whose version predates the repo have no commit; use the earliest
commit date and note it, rather than inventing a date.

## Phase 3: split long sentences mechanically

Do not rewrite by hand. Two passes, both scriptable:

**Pass 1: one sentence per line.** Split on `(?<=[.!?])\s+` but not after an abbreviation, a
requirement id (`FR-149.`), or a version (`v2.86.`). The guard list lives in
`cfg.sentences.guard`; extend it instead of hand-editing exceptions.

**Pass 2: split over-long sentences.** Sentences above 40 words need a real edit; there is no
mechanical fix. Read each one and split at a semicolon, an "and", or a colon that introduces a
list. A 60-word sentence almost always holds two ideas with a conjunction between them.

Never let a script split inside a fenced block, a table row, or a nested list item.

## Phase 4: adopt the gates incrementally, in this order

1. `fence-balance`, `h1`, `heading-numbered`, `table-cols`: pure structure, fast to fix.
2. `dead-link`, `anchor`: mechanical, and they find real rot.
3. `sentence-split`, `sentence-long`: the bulk of the work.
4. `dash`, `first-person`, `slop`: mechanical replacement.
5. `paragraph-long`, `abbrev-undefined`: requires reading.
6. `release-*`: last, because it requires bumping every version once.

After each step: run the gate, fix everything, then move on. Do not adopt five gates and write a
baseline covering all five; that is how a baseline becomes permanent.

## Phase 5: retire the prose standard

When the gate table covers every rule, the prose standard becomes the gate table plus the reasons.
Delete any rule that:

- cannot be measured, and has no measurable proxy;
- describes a preference the project does not actually follow;
- duplicates another rule with different words.

Write the reason for each surviving rule in one line. A rule nobody can explain gets deleted the
next time someone is tempted to violate it.

## Common traps

| Trap | Consequence | Fix |
|---|---|---|
| Baseline written for everything at adoption | baseline never shrinks | baseline only for files you cannot fix in this change; lower it in the same PR |
| Rule in the standard with no gate | rule is ignored | `rules-check` fails both directions; delete the rule or build the gate |
| Exemption added for one document | the exemption spreads | fix the document, or change the rule for every document |
| Gate counts lines instead of sentences | rewriting makes it worse | count sentences; one sentence per line makes length visible |
| `## [2.9]` with no date | history unreconstructable | `changelog-entry` fails; recover the date from git |
| Mermaid checked only by first token | broken diagram ships | parse with a real mermaid once per migration, then keep the structural gate |
| ASCII kept in a ```text fence | gate passes, reader gets no diagram | `diagram-ascii` checks every non-mermaid fence, not just bare ones |
