---
name: atlas-documentation
description: Machine-enforced documentation standard for any repo. Turns a prose writing standard into gates that can actually fail, then fixes documents until they pass. Use when a project has a documentation standard, BRS/SRS/PRD/spec docs, or when the user says "documentation standard", "docs lint", "docgate", "atlas-documentation", "make the standard enforceable", "rules without a gate", "diagram is ASCII", or asks to set up docs checks for a new repo.
---

# Atlas Documentation

Version: 1.4.0 (see `CHANGELOG.md`).

A standard is only real if something breaks when you violate it. This skill installs that
something: a config-driven gate runner plus a written standard whose every rule names the gate
that enforces it.

The engine is language-neutral. Words that identify bad writing (hedges, pronouns, filler, decimal
separator, status values, header labels) live in the project's config, so the same code polices an
English SRS and an Indonesian BRS.

## The one rule that matters

**A rule without a gate is decoration.**

If the standard says "sentences must be short" and nothing measures sentence length, the sentence
is gone from every document within a month. So every rule gets a gate, and `rules-check` fails when
the standard's gate table and the implemented gate list differ. Both directions.

Do not soften this with a baseline that never shrinks. A baseline is allowed only as the record of
a debt you are actively paying down, and it may only go down.

## Workflow

### Step 1: survey before writing anything

Answer these from the repo, not from assumption:

| Question | How to answer |
|---|---|
| Which documents are governed? | `docs/*/` layout, or an explicit list |
| Which language is the prose? | read three paragraphs, not one |
| What header fields exist today? | read the top 20 lines of each document |
| Is versioning already in use? | H1 containing `v1.2`, a `CHANGELOG.md` next to the doc |
| Are diagrams ASCII or Mermaid? | `grep -c '```mermaid'` and `grep -c '│┌└'` |
| Is there an existing rule document? | `docs/STANDARD*.md`, `CONTRIBUTING.md`, `docs/RULES.md` |

Never invent a required header field the documents do not have. First write down what exists,
then decide what to add and why.

### Step 2: install the engine

```bash
cp -R <skill>/scripts ./scripts
cp <skill>/selftest.mjs ./selftest.mjs
node scripts/docguard.mjs --init
```

`--init` writes `docguard.config.json`, `docs/STANDARD.md`, and `docs/changes/CHANGES.md`
(never overwrites any of them). Then edit the config:

| Key | Purpose |
|---|---|
| `language` | `en` or `id` preset; forbidden words and status values come from it |
| `documents` | explicit list, or leave `[]` to discover `docs/<topic>/*.md` |
| `standardDoc` | the rule document `rules-check` compares against |
| `ruleDocs` | documents that quote forbidden patterns, exempt from style gates |
| `exclude` | globs skipped by every gate (archives, vendored docs) |
| `header.keys` | the project's own labels for date, status, owner, author, classification |
| `header.required` | which of those must be present |
| `header.classification` | value plus banner text; set once, both gates follow |
| `release.dir` | frozen release directory; `null` disables release gates |
| `index.maxLevel` | map of path glob to deepest heading level listed in the folder index; default `{"docs/changes/**": 2}` keeps one row per CR |
| `changes.register` | change request register path; template at `templates/CHANGES.md` |
| `changes.cutoff` | ISO date; latest changelog entries on or after it that cite a CR must use a registered id (entries without CR are allowed); `null` disables the gate |
| `changes.lifecycle` | stage names every CR detail table must contain |
| `changes.statusValues` | allowed register status values; `null` skips the value check |
| `changes.grandfathered` | changelog path to version map skipped for pre-register releases |
| `mermaid.required` | globs of documents that must contain a diagram |
| `decimalSeparator` | `dot`, `comma`, or `null` |

### Step 3: run, then triage honestly

```bash
node scripts/docguard.mjs --verbose
```

Sort the findings into three buckets and do not mix them:

1. **Real defect** - fix the document. Almost everything lands here.
2. **Wrong rule for this project** - delete the rule from the standard. Do not add an exemption.
3. **Rule exists but the project is mid-migration** - write a baseline with `--write-baseline`,
   then lower it in the same change that fixes the files.

A rule you keep but cannot satisfy is worse than no rule: it teaches the reader to ignore output.

### Step 4: prove each gate can fail

```bash
node selftest.mjs
```

This applies one mutation per gate and asserts the expected rule id appears, and that the clean
fixture passes. If you add a gate, add its mutation. A gate that never fires in the selftest is
untested, which means it is probably broken.

### Step 5: wire it into the pipeline

```json
{
  "scripts": {
    "check:docs": "node scripts/docguard.mjs",
    "check:index": "node scripts/docindex.mjs --check",
    "check:rules": "node scripts/rules-check.mjs",
    "fix:docs": "node scripts/docguard.mjs --cut && node scripts/docindex.mjs"
  }
}
```

Put `check:docs`, `check:index`, and `check:rules` in the pre-commit hook. A gate that only runs
when someone remembers is not a gate.

## What each script does

| Script | Job | Fails when |
|---|---|---|
| `docguard.mjs` | runs every shape, diagram, link, and release gate | any violation above baseline |
| `docindex.mjs` | writes `docs/INDEX.md` and per-folder section maps | `--check` and an index is stale |
| `rules-check.mjs` | compares the standard's gate table with `--rules` | either direction differs, or a limit drifted |
| `selftest.mjs` | mutation test per gate | a gate does not fire, or the clean fixture fails |

Flags: `--verbose` (every finding), `--json`, `--strict` (warnings count as failure), `--rules`, `--init`, `--cut`,
`--write-baseline`, `--force` (permit a baseline raise, justify it in the commit).

The baseline refuses to rise once it exists. That is deliberate: a baseline you can re-record at
will is not a debt record, it is a permanent exemption with extra steps.

## The rules, and why each exists

Read `scripts/templates/STANDARD.md` for the full table. The short version:

| Area | Rules | Reason |
|---|---|---|
| Prose shape | one sentence per line, 40-word hard limit, 5-sentence paragraph | a paragraph wrapped at 100 chars hides a 70-word sentence from review |
| AI tells | stacked hedges, delayed openers, summary closers, contrast as rhythm | each one is a sentence shape that survives a plain filler wordlist |
| Structure | numbered ascending headings, no skipped level, table column parity | broken numbering makes every citation in the project wrong |
| Diagrams | Mermaid only, parseable, one per flow document | GitHub renders Mermaid; an ASCII box cannot be edited without realigning |
| References | markdown links only, no line numbers, no vague link text | a line number is wrong within one commit |
| Versioning | version in H1, dated changelog entry, frozen release file | a version without a date cannot be reconstructed |
| Change request | registered CR cites in changelog, lifecycle diagram, stage rows per CR | a new version with no tracked request, decision, and lifecycle leaves no audit trail |
| Identity | banner, classification, named author, role owner when separate | a document that leaves the repo loses its context |

## Diagram gate detail

The Mermaid check is a structural subset of mermaid's parser. It catches what actually breaks:

| Failure | Symptom on GitHub |
|---|---|
| unknown diagram type | raw text instead of a picture |
| unquoted label holding `(` `)` `:` | parse error, blank diagram |
| odd number of quotes on a line | label swallows the following lines |
| unbalanced `[` `{` outside quotes | parser stops mid-diagram |
| `subgraph` without matching `end` | everything after nests wrongly |
| `00:00` inside `timeline` | `:` splits the label into two columns |

It does not judge layout or meaning. Preview the diagram before publishing.

## Two rules worth arguing about

**One sentence per line.** It looks odd in raw markdown. The alternative is worse: with
paragraph-wrapped prose, a 70-word sentence occupies four normal-looking lines and no reviewer
catches it. The gate cannot see it either.

**Owner must be a role, when owner and author are different fields.** A person leaves and the
document then has no owner, and nobody notices. `owner-role` detects a person by shape (two or
three capitalized words with no role noun), so `Product Owner` and `Engineering Lead` pass while
`Budi Santoso` fails. A project that uses one field for both keeps a person's name there, which is
the point of that field, and the gate stays out of the way.

## Refactoring an existing standard

If the project already has a prose standard, do not start fresh and do not keep both:

1. Extract every rule that can be measured into the gate table, with a gate id.
2. Delete every rule that cannot be measured. If it matters, find a measurable proxy first.
3. Run the gates, fix the documents, and only then delete the old prose standard.
4. If the old standard had a rule the gates do not cover, that is a decision to make explicitly:
   build the gate, or drop the rule. Never leave it as prose only.

## Reference

| File | Contents |
|---|---|
| `reference/README.md` | which gate catches which mistake, and the script order |
| `reference/config.md` | every config key, with defaults |
| `reference/migration.md` | converting prose rules, ASCII diagrams, and undated changelogs |
| `scripts/templates/STANDARD.md` | the standard document to copy into a project |
| `scripts/templates/CHANGES.md` | change request register template with lifecycle stages |

## Known limits

State these to the user instead of claiming more than the gates do:

- `diagram-section` caps how long a section may run without a diagram (`mermaid.sectionMaxLines`,
  default 250). A document-long rule is too weak to be worth having: one diagram at the top
  satisfies it and tells a reader of section 10 nothing.
- `diagram-flow` matches preset words (`flowWords` for the heading, `stepMarkers` for the body).
  A flow section titled with a word outside the preset, narrated without step words, slips
  through; extend `flowWords` per project rather than assuming the list is complete.
- `mermaid-valid` is a structural subset of Mermaid's parser. It catches the failures that
  actually happen, not every parse error. Parse with real Mermaid once per migration (see
  `reference/migration.md`), then rely on the gate.
- No gate judges whether a diagram is correct or whether an argument is sound. Those stay human.
- `sentence-split` works per line. A paragraph intentionally wrapped across several lines with one
  sentence per line passes; a single line holding two sentences fails.
- `sentence-fragment` only fires on a lowercase closed-class start word (preset `fragmentStart`,
  overridable per project). A fragment that starts with a content word slips through.
- `prose-list` is a heuristic: it counts comma-separated segments of at most six words on one
  line. A flowing sentence built from five short clauses can warn; the fix it asks for (a list)
  is usually right anyway. Severity is WARN for that reason.
- Release gates assume one version per document in the H1. A project versioning a whole set of
  documents together needs `release.dir: null` and a different mechanism.
- Change request gates are off until `changes.cutoff` is set. `change-request` checks only the
  latest dated changelog entry per topic; older entries are history, and an entry without CR is
  valid for an ordinary fix or document sync. `change-lifecycle` checks the configured stage
  names and optionally configured status values, not whether a decision is sound or an approval
  is genuine. `changes.grandfathered` skips exactly one pre-register version per changelog path.
- A CR in `Review` may carry a complete execution plan, affected files, acceptance criteria, and
  verification commands while waiting for the owner's command. Drafting details is not approval;
  implementation starts only after the owner records the approval stage.
