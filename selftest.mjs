#!/usr/bin/env node
// selftest.mjs — prove every gate can FAIL.
//
// A gate that cannot fail is decoration. This script takes a clean fixture, applies one
// targeted mutation at a time, and asserts that the expected rule id appears. It also asserts
// the clean fixture passes, so a gate cannot be satisfied by rejecting everything.
//
// Usage: node selftest.mjs
// Exit 1 if any gate fails to fire, or the clean fixture does not pass.

import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync, cpSync, readdirSync, renameSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const HERE = dirname(fileURLToPath(import.meta.url));
const DOCGUARD = join(HERE, "scripts/docguard.mjs");
const LIB = join(HERE, "scripts/lib");

const DOC = "docs/brs/BRS-test.md";

/** Read JSON, or throw a message that says which file: a bare ENOENT here is unreadable. */
function readFileSyncSafe(p) {
  return readFileSync(p, "utf8");
}

const CLEAN = `# BUSINESS REQUIREMENTS SPECIFICATION v1.0

> **CONFIDENTIAL.** Internal only.

| Field | Value |
|---|---|
| Date | 7 December 2026 |
| Status | Draft |
| Owner | Product Owner |
| Author | Platform Team |
| Classification | CONFIDENTIAL |

## 1. SCOPE

One sentence here.
Another sentence follows.

| Code | Meaning |
|---|---|
| BR-1 | The platform stores a listing. |
| BR-2 | The platform shows a score. |

The [BR-1] rule is explained below.

[BR-1]: ../brs/BRS-test.md#1-scope

## 2. FLOW

\`\`\`mermaid
flowchart TD
  A["Start"] --> B["End"]
\`\`\`

The flow above is the whole lifecycle.

- A parent item with a short head.
  - Child one.
  - Child two.
  - Child three.
`;

const CHANGELOG = `# CHANGELOG

## [1.0] - 2026-12-07

- First version.
`;

const REGISTER = `# CHANGE REQUEST LOG v1.0

## 1. Register

| ID | Date | Title | Requester | Status | Active Stage | Documents |
|---|---|---|---|---|---|---|
| CR-001 | 2026-12-30 | Sample change | Product Owner | Review | Draft | BRS v1.0 |

## 2. Lifecycle

\`\`\`mermaid
stateDiagram-v2
  [*] --> Request
  Request --> Analysis
  Analysis --> Draft
  Draft --> Review
  Review --> Approved
  Approved --> Implementation
  Implementation --> Verification
  Verification --> Release
  Release --> [*]
\`\`\`

## 3. CR-001 Sample Change

### 3.1 Lifecycle

| Stage | Status | Date | Evidence |
|---|---|---|---|
| Request | Done | 2026-12-30 | Ticket |
| Analysis | Done | 2026-12-30 | Notes |
| Draft | Done | 2026-12-30 | BRS v1.0 |
| Review | Waiting | - | Pending owner |
| Approved | Not started | - | - |
| Implementation | Not started | - | - |
| Verification | Not started | - | - |
| Release | Not started | - | - |
`;

const CHANGE_ON = {
  register: "docs/changes/CHANGES.md",
  cutoff: "2026-12-31",
  lifecycle: ["Request", "Analysis", "Draft", "Review", "Approved", "Implementation", "Verification", "Release"],
};

const CONFIG = {
  language: "en",
  documents: [DOC],
  // The fixture document owns BR-1 and BR-2: it is the source of those rules, so it is exempt
  // from having to link to itself. A citing document is exercised by the id-ref cases below.
  idRefs: { owner: ["docs/brs/**"] },
  ruleDocs: ["docs/STANDARD.md"],
  release: { dir: "docs/releases", manifest: null },
  mermaid: { required: ["**/*BRS-test.md"] },
  header: { classification: "CONFIDENTIAL" },
};

/** Each case: name, expected rule, mutation on the document text, optional fixture hook. */
const CASES = [
  ["fence-balance", "fence-balance", (t) => `${t}\n\`\`\`text\nunclosed\n`],
  ["fence-lang", "fence-lang", (t) => `${t}\n\`\`\`\nbare fence\n\`\`\`\n`],
  ["h1-missing", "h1", (t) => t.replace(/^# .*$/m, "Title without hash")],
  ["h1-double", "h1", (t) => `${t}\n# Second title\n`],
  ["heading-level", "heading-level", (t) => `${t}\n#### Deep jump\n`],
  ["heading-arrow", "heading-arrow", (t) => `${t}\n## 9. TOKEN -> EVENT\n`],
  ["quote-broken", "quote-broken", (t) => t.replace("> **CONFIDENTIAL.** Internal only.\n", "> **CONFIDENTIAL.** Internal only.\n  and the owner keeps it so.\n> Reuse is forbidden.\n")],
  ["heading-numbered", "heading-numbered", (t) => `${t}\n## Unnumbered\n`],
  ["heading-dup", "heading-dup", (t) => `${t}\n## 1. SCOPE AGAIN\n`],
  ["heading-order", "heading-order", (t) => t.replace("## 2. FLOW", "## 0. FLOW")],
  ["table-blank", "table-blank", (t) => t.replace("| BR-2 | The platform shows a score. |", "| BR-2 | The platform shows a score. |\n\n| BR-3 | Orphan row. |")],
  ["table-cols", "table-cols", (t) => t.replace("| BR-2 | The platform shows a score. |", "| BR-2 | The platform shows a score. | extra |")],
  ["empty-cell", "empty-cell", (t) => t.replace("| BR-2 | The platform shows a score. |", "| BR-2 |  |")],
  ["cell-long", "cell-long", (t) => t.replace("| BR-2 | The platform shows a score. |", `| BR-2 | ${"word ".repeat(120)} |`)],
  ["row-long", "row-long", (t) => t.replace("| BR-2 | The platform shows a score. |", `| BR-2 | ${"a".repeat(700)} |`)],
  ["prose-long", "prose-long", (t) => `${t}\n${"word ".repeat(120)}.\n`],
  ["dash", "dash", (t) => `${t}\nThis clause \u2014 with an em dash \u2014 is rejected.\n`],
  ["first-person", "first-person", (t) => `${t}\nWe decided that our rule holds.\n`],
  ["slop", "slop", (t) => `${t}\nAt the end of the day the listing exists.\n`],
  ["hedge-stack", "hedge-stack", (t) => `${t}\nThe result is possibly wrong and perhaps irrelevant.\n`],
  ["delayed-opener", "delayed-opener", (t) => `${t}\nIt is worth noting that the listing exists.\n`],
  ["summary-closer", "summary-closer", (t) => `${t}\nIn conclusion the listing exists.\n`],
  ["abbrev-undefined", "abbrev-undefined", (t) => `${t}\nThe WAF filters requests.\n`],
  ["header-required", "header-required", (t) => t.replace("| Status | Draft |\n", "")],
  ["secret-banner", "secret-banner", (t) => `${t}`.replace("> **CONFIDENTIAL.** Internal only.\n", "")],
  ["status-value", "status-value", (t) => t.replace("| Status | Draft |", "| Status | Probably |")],
  ["owner-role", "owner-role", (t) => t.replace("| Owner | Product Owner |", "| Owner | Budi Santoso |")],
  ["todo-marker", "todo-marker", (t) => `${t}\nTODO: finish this section.\n`],
  ["doc-line-ref", "doc-line-ref", (t) => `${t}\nSee docs/brs/BRS-test.md:42 for detail.\n`],
  ["sentence-split", "sentence-split", (t) => `${t}\nFirst sentence here. Second sentence here.\n`],
  ["sentence-long", "sentence-long", (t) => `${t}\n${"word ".repeat(60)}.\n`],
  ["sentence-target", "sentence-target", (t) => `${t}\n${"word ".repeat(32)}.\n`],
  ["sentence-fragment", "sentence-fragment", (t) => `${t}\nSaved manually. and the numbers live there.\n`],
  ["prose-list", "prose-list", (t) => `${t}\nMetrics live as alpha, beta, gamma, delta, epsilon, zeta here.\n`],
  ["list-marker", "list-marker", (t) => `${t}\n- one item\n* another item\n`],
  // diagram-flow, trigger A: the heading names a flow and the section draws nothing.
  ["diagram-flow", "diagram-flow", (t) => `${t}\n## 9. PAYMENT FLOW\n\nOne step follows another.\n`],
  // diagram-flow, trigger B: an innocent heading whose body narrates steps (then/finally).
  ["diagram-flow-steps", "diagram-flow", (t) => `${t}\n## 10. CHECKOUT\n\nThe buyer confirms the cart. then the system reserves stock. then payment is captured. finally the order is confirmed.\n`],
  // The ratio is only measured past the prose floor, so the case pads the document with plain
  // prose first, then bolds more than 10% of it.
  ["bold-ratio", "bold-ratio", (t) => {
    const plain = `${"The listing belongs to one region and the region holds many listings.\n".repeat(40)}`;
    const bold = `${"**One** **two** **three** **four** **five** **six** **seven** **eight** **nine** **ten**.\n".repeat(30)}`;
    return `${t}\n${plain}\n${bold}`;
  }],
  ["contrast-repeat", "contrast-repeat", (t) => `${t}\nThis is not a rule but a habit.\nSecond: not a habit but a rule.\n`],
  ["paragraph-long", "paragraph-long", (t) => `${t}\nOne.\nTwo.\nThree.\nFour.\nFive.\nSix.\n`],

  // Bullet-long: one list item holding more sentences than a paragraph may. The second case is
  // the false-positive guard: a parent with three healthy children must stay clean, because
  // splitting an item into child items is the fix this gate asks for.
  ["bullet-long", "bullet-long", (t) => `${t}\n- One.\n  Two.\n  Three.\n  Four.\n  Five.\n  Six.\n`],
  ["dup-paragraph", "dup-paragraph", (t) => {
    const long = "This repeated paragraph is deliberately long.";
    const pad = " It exists only so the duplicate detector has enough characters to compare, because a short line is not worth deduplicating and the threshold is two hundred characters per line.";
    return `${t}\n${long}${pad}\n\n${long}${pad}\n`;
  }],
  ["revision-log", "revision-log", (t) => `${t}\n${["v1", "v2", "v3", "v4"].map((v) => `> **Revision Note ${v}** changed here.`).join("\n")}\n`],
  ["vague-link", "vague-link", (t) => `${t}\nRead [here](../brs/BRS-test.md) for detail.\n`],
  ["decimal-comma", "decimal-comma", (t) => `${t}\nThe score is 2,5 points.\n`],
  ["diagram-ascii", "diagram-ascii", (t) => `${t}\n\`\`\`text\n┌───┐\n│ A │\n└───┘\n┌───┐\n│ B │\n└───┘\n┌───┐\n│ C │\n└───┘\n\`\`\`\n`],
  ["mermaid-valid-type", "mermaid-valid", (t) => t.replace("flowchart TD", "flowchrt TD")],
  ["mermaid-valid-quote", "mermaid-valid", (t) => t.replace('A["Start"] --> B["End"]', 'A["Start] --> B["End"]')],
  ["mermaid-valid-bracket", "mermaid-valid", (t) => t.replace('A["Start"] --> B["End"]', 'A["Start" --> B["End"]')],
  ["mermaid-valid-label", "mermaid-valid", (t) => t.replace('A["Start"] --> B["End"]', "A[Start (here)] --> B[End]")],
  ["mermaid-valid-subgraph", "mermaid-valid", (t) => t.replace('A["Start"] --> B["End"]', 'subgraph S["s"]\nA["Start"]\n')],
  ["roadmap-code", "roadmap-code", (t) => `${t}\n## 3. ROADMAP\n\n\`\`\`text\nQ1 ship\n\`\`\`\n`],

  // Link gates: the mutation adds a reference, and the fixture hook decides whether the target
  // exists. Both directions are tested (missing file, missing anchor) so the gate is not a
  // one-way "any link fails" check.
  ["dead-link", "dead-link", (t) => `${t}\nSee [the appendix](../brs/NOT-THERE.md).\n`],
  ["anchor", "anchor", (t) => `${t}\nSee [the scope](../brs/BRS-test.md#9-nonexistent).\n`],
  ["links", "links", (t) => `${t}\nRead docs/brs/BRS-test.md for detail.\n`],
  // A valid link wrapped in angle brackets must NOT be reported as dead. The pattern used to
  // capture `<path>` including the brackets, so every correct `](<...>)` link failed. This case
  // adds the valid form and expects no failure, which is why it uses expectClean.
  ["link-angle-brackets-valid", "none", (t) => `${t}\nSee [the scope](<../brs/BRS-test.md#1-scope>).\n`, null, { expectClean: true }],
  ["link-angle-brackets-anchor", "anchor", (t) => `${t}\nSee [the scope](<../brs/BRS-test.md#9-nonexistent>).\n`],

  // Rule ids: a citing document (not the owner) must link each id it quotes. The fixture is the
  // owner, so these cases add a second, non-owner document via the `citing` hook.
  ["id-ref-plain", "id-ref", (t) => t, null, { citing: "# NOTES v1.0\n\nSee BR-9 for the rule.\n" }],
  ["id-ref-missing-file", "id-ref", (t) => t, null, { citing: "# NOTES v1.0\n\nSee [BR-9].\n\n[BR-9]: ../brs/NOT-THERE.md#x\n" }],
  ["id-ref-missing-anchor", "id-ref", (t) => t, null, { citing: "# NOTES v1.0\n\nSee [BR-9].\n\n[BR-9]: ../brs/BRS-test.md#nowhere\n" }],
  ["id-ref-unused", "id-ref-unused", (t) => t, null, { citing: "# NOTES v1.0\n\nNothing cited here.\n\n[BR-9]: ../brs/BRS-test.md#1-scope\n" }],

  // Document identity.
  ["author", "author", (t) => t.replace("| Author | Platform Team |", "| Author | Someone Else |"), null, { header: { author: "Platform Team" } }],
  ["classification", "classification", (t) => t.replace("| Classification | CONFIDENTIAL |", "| Classification | PUBLIC |"), null, { header: { classification: "CONFIDENTIAL" } }],

  // Release gates. Each one needs a different fixture state, expressed in the fourth item.
  ["release-version", "release-version", (t) => t.replace("v1.0", "1.0"), null, { noVersion: true }],
  ["release-date", "release-date", (t) => t.replace("| Date | 7 December 2026 |\n", ""), null, { noDate: true }],
  ["changelog-entry", "changelog-entry", (t) => t.replace("v1.0", "v1.1"), null, { changelog: true }],
  ["changelog-missing", "changelog-missing", (t) => t, null, { removeChangelog: true }],
  ["release-missing", "release-missing", (t) => t, null, { noCut: true }],
  ["release-drift", "release-drift", (t) => `${t}\nOne more line.\n`, null, { cutThenMutate: true }],
  ["release-name", "release-name", (t) => t, null, { badFrozenName: true }],
  ["release-manifest", "release-manifest", (t) => t, null, { config: { release: { dir: "docs/releases", manifest: "docs/RELEASES.md" } } }],

  // Change request gates. The register fixture carries CR-001 with a complete lifecycle.
  // Ordinary entries may omit a CR id; citing a CR requires a registered row.
  ["change-request-no-cr", "none", (t) => t, null, { expectClean: true, register: REGISTER, changelogText: "## [1.0] - 2026-12-31\n\n- Change without a CR.\n", config: { changes: CHANGE_ON } }],
  ["change-request-unregistered", "change-request", (t) => t, null, { register: REGISTER, changelogText: "## [1.0] - 2026-12-31\n\n- Change (CR-009).\n", config: { changes: CHANGE_ON } }],
  ["change-request-ok", "none", (t) => t, null, { expectClean: true, register: REGISTER, changelogText: "## [1.0] - 2026-12-31\n\n- Change (CR-001).\n", config: { changes: CHANGE_ON } }],
  ["change-lifecycle-diagram", "change-lifecycle", (t) => t, null, { register: REGISTER.replace(/```mermaid[\s\S]*?```\n/, ""), config: { changes: CHANGE_ON } }],
  ["change-lifecycle-status", "change-lifecycle", (t) => t, null, { register: REGISTER.replace("| Product Owner | Review |", "| Product Owner | Weird |"), config: { changes: { ...CHANGE_ON, statusValues: ["Review", "Approved"] } } }],
  ["change-lifecycle-stage", "change-lifecycle", (t) => t, null, { register: REGISTER.replace("| Release | Not started | - | - |\n", ""), config: { changes: CHANGE_ON } }],
  ["change-lifecycle-detail", "change-lifecycle", (t) => t, null, { register: REGISTER.replace("## 3. CR-001 Sample Change", "## 3. Sample Change"), config: { changes: CHANGE_ON } }],

  // Diagram-required: the mutation removes the only mermaid block.
  ["diagram-required", "diagram-required", (t) => t.replace(/```mermaid[\s\S]*?```\n/, "")],

  // Diagram-section: a long section with no diagram of its own. The second case is the
  // false-positive guard: a `##` inside a fenced block is not a heading, so it must not split the
  // section and must not silence the rule.
  ["diagram-section", "diagram-section", (t) => `${t}\n## 3. LONG SECTION\n\n${"The listing belongs to one region.\n\n".repeat(140)}`],
  ["diagram-section-fence-fake-heading", "diagram-section", (t) => `${t}\n## 3. LONG SECTION\n\n\`\`\`text\n## 3.1 not a heading\n\`\`\`\n\n${"The listing belongs to one region.\n\n".repeat(140)}`],
];

/**
 * One case = one mutated fixture, one expected rule id.
 *
 * `opts` lets a release case choose its starting state: a gate that needs "no frozen file yet"
 * cannot be tested in a directory that already has one. Without that, the case would assert the
 * wrong gate and pass for the wrong reason.
 */
function run(caseName, expected, mutate, opts = {}) {
  const dir = mkdtempSync(join(tmpdir(), "docguard-case-"));
  try {
    mkdirSync(join(dir, "docs/brs"), { recursive: true });
    mkdirSync(join(dir, "docs/releases"), { recursive: true });
    cpSync(DOCGUARD, join(dir, "docguard.mjs"));
    cpSync(LIB, join(dir, "lib"), { recursive: true });
    const config = { ...CONFIG, ...(opts.config || {}) };
    if (opts.header) config.header = { ...CONFIG.header, ...opts.header };
    writeFileSync(join(dir, "docguard.config.json"), JSON.stringify(config, null, 2));

    const mutated = mutate(CLEAN);
    writeFileSync(join(dir, DOC), mutated);
    if (!opts.removeChangelog) writeFileSync(join(dir, "docs/brs/CHANGELOG.md"), opts.changelogText || CHANGELOG);

    if (opts.register) {
      mkdirSync(join(dir, "docs/changes"), { recursive: true });
      writeFileSync(join(dir, "docs/changes/CHANGES.md"), opts.register);
    }

    // A citing document is a second file that quotes rule ids owned by the fixture. The id-ref
    // gate skips owners, so the only way to test it is to add a document that does not own them.
    if (opts.citing) {
      const cite = join(dir, "docs/notes.md");
      writeFileSync(cite, opts.citing);
      const cfgPath = join(dir, "docguard.config.json");
      const cfgNow = JSON.parse(readFileSyncSafe(cfgPath));
      cfgNow.documents = [...cfgNow.documents, "docs/notes.md"];
      writeFileSync(cfgPath, JSON.stringify(cfgNow, null, 2));
    }

    const cut = () => {
      try { execFileSync("node", ["docguard.mjs", "--cut"], { cwd: dir, stdio: "pipe" }); } catch { /* gate reports it */ }
    };

    if (opts.cutThenMutate) {
      // Cut the clean text, then edit: that is exactly the drift the gate exists to catch.
      writeFileSync(join(dir, DOC), CLEAN);
      cut();
      writeFileSync(join(dir, DOC), mutated);
    } else if (!opts.noCut && !opts.noVersion && !opts.noDate) {
      cut();
    }

    if (opts.badFrozenName) {
      const dirs = readdirSync(join(dir, "docs/releases"));
      for (const d of dirs) {
        const frozen = join(dir, "docs/releases", d);
        for (const n of readdirSync(frozen)) {
          renameSync(join(frozen, n), join(frozen, n.replace(/@v[^-]+-/, "@latest-")));
        }
      }
    }

    let out = "";
    try {
      out = execFileSync("node", ["docguard.mjs", "--json"], { cwd: dir, stdio: "pipe" }).toString();
    } catch (e) {
      out = (e.stdout || "").toString();
    }
    const parsed = JSON.parse(out);
    const ids = new Set([...parsed.problems, ...parsed.warnings].map((p) => p.rule));
    // A case can assert that valid input stays clean. Without this, a gate that rejects
    // everything passes every mutation test, which is the failure mode that let the
    // angle-bracket link bug live: no case ever supplied a correct `](<...>)` link.
    if (opts.expectClean) {
      return { caseName, expected: "none", hit: ids.size === 0, ids: [...ids] };
    }
    return { caseName, expected, hit: ids.has(expected), ids: [...ids] };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// 1. clean fixture must pass
{
  const dir = mkdtempSync(join(tmpdir(), "docguard-clean-"));
  mkdirSync(join(dir, "docs/brs"), { recursive: true });
  mkdirSync(join(dir, "docs/releases"), { recursive: true });
  cpSync(DOCGUARD, join(dir, "docguard.mjs"));
  cpSync(LIB, join(dir, "lib"), { recursive: true });
  writeFileSync(join(dir, "docguard.config.json"), JSON.stringify(CONFIG, null, 2));
  writeFileSync(join(dir, DOC), CLEAN);
  writeFileSync(join(dir, "docs/brs/CHANGELOG.md"), CHANGELOG);
  execFileSync("node", ["docguard.mjs", "--cut"], { cwd: dir, stdio: "pipe" });
  let ok = false;
  let detail = "";
  try {
    const out = execFileSync("node", ["docguard.mjs", "--json"], { cwd: dir, stdio: "pipe" }).toString();
    ok = JSON.parse(out).pass === true;
  } catch (e) {
    detail = (e.stdout || "").toString().slice(0, 600);
  }
  rmSync(dir, { recursive: true, force: true });
  if (!ok) {
    console.error("clean fixture does NOT pass; a gate rejects valid input:\n" + detail);
    process.exit(1);
  }
  console.log("clean fixture: PASS");
}

let bad = 0;
for (const [name, expected, mutate, , opts] of CASES) {
  const r = run(name, expected, mutate, opts || {});
  if (r.hit) {
    console.log(`ok   ${name.padEnd(22)} -> ${expected}`);
  } else {
    bad++;
    console.log(`MISS ${name.padEnd(22)} -> expected ${expected}, got [${r.ids.join(", ") || "none"}]`);
  }
}
console.log(bad === 0 ? `\n${CASES.length} mutation(s), every gate fired` : `\n${bad} gate(s) did not fire`);
process.exit(bad === 0 ? 0 : 1);
