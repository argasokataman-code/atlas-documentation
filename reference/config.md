# Configuration reference

`docguard.config.json` at the repo root. `.docguard.json` and `docs/documentation.config.json`
also work. `node scripts/docguard.mjs --init` writes a starter.

## Full example

```json
{
  "language": "id",
  "documents": [],
  "standardDoc": "docs/STANDAR-DOKUMENTASI.md",
  "ruleDocs": ["docs/STANDAR-DOKUMENTASI.md", "docs/RANTAI-DOKUMEN.md"],
  "generated": ["INDEX.md", "CHANGELOG.md", "RELEASES.md", "README.md"],
  "exclude": ["docs/arsip/**", "docs/archive/**", "vendor/**"],
  "header": {
    "keys": {
      "date": "Tanggal",
      "status": "Status",
      "owner": "Penulis",
      "author": "Penulis",
      "classification": "Klasifikasi"
    },
    "required": ["date", "status", "author"],
    "author": "Van Via King Ali",
    "classification": "RAHASIA"
  },
  "sentences": {
    "guard": "dll|dsb|dst|etc|vs|hlm|vol|th|No|PT|CV|mis|dgn|sbg|e\\.g|i\\.e"
  },
  "release": { "dir": "docs/arsip/releases", "manifest": null },
  "changes": {
    "register": "docs/changes/CHANGES.md",
    "cutoff": "2026-12-31",
    "grandfathered": { "docs/guidebook/CHANGELOG.md": "1.6" },
    "lifecycle": ["Permintaan", "Analisis", "Draft Dokumen", "Review", "Disetujui", "Implementasi", "Verifikasi", "Rilis"],
    "statusLabel": "Status",
    "statusValues": ["Review", "Disetujui", "Ditolak"]
  },
  "index": { "maxLevel": { "docs/changes/**": 2 } },
  "mermaid": { "required": ["**/*BISNIS-FLOW*.md", "**/*SRS*.md"] },
  "roadmapHeading": "(roadmap|rencana|peta jalan)",
  "decimalSeparator": "dot",
  "links": { "dead": true }
}
```

## Keys

### `language`

`"en"` or `"id"`. Selects the preset that supplies forbidden pronouns, filler phrases, hedge
words, openers, closers, status values, month names, and the abbreviation glossary.

Adding a preset: append to `PRESETS` in `scripts/lib/config.mjs`. Each preset needs `months`,
`statusValues`, `firstPerson`, `slop`, `hedge`, `opener`, `closer`, `contrast`, `fragmentStart`,
`flowWords`, `stepMarkers`, `abbrev`, `vagueLink`. A preset without any of those throws at load,
so a half-written preset cannot silently skip a gate.

### `documents`

`[]` means discover: every `docs/*.md` plus every `docs/<topic>/*.md`, minus `generated` and
`exclude`. An explicit list is resolved relative to the repo root.

One supported layout only: `docs/<topic>/<FILE>.md`. Deeper nesting is not discovered, because a
document three folders down cannot have its own index without ambiguity.

### `standardDoc`

The document `rules-check` compares against. It must contain a gate table whose rows look like:

```markdown
| `sentence-long` | FAIL | sentence over the hard limit |
```

The regex is `^\|\s*\`([a-z][a-z0-9-]*)\`\s*\|\s*(FAIL|WARN)\s*\|`. A backticked filename or
config key never matches, so no exclude list is needed.

### `ruleDocs`

Documents exempt from style gates because they quote forbidden patterns as examples (the standard
itself, a chain-of-documents doc). They still obey structural gates: tables, headings, fences.

### `header`

`keys` maps a logical name to the project's own label. `required` lists logical names. Setting
`classification` turns on both `classification` and `secret-banner`; the banner text defaults to
the classification value.

Allowed status values come from the preset unless `statusValues` is set here. The gate reads the
first word, so `Draft. Awaiting review.` and `Draft for review` both pass as `Draft`.

`owner-role` applies only when `keys.owner` differs from `keys.author`. A project with one field
for both wants a person's name there, and the gate does not fight that. The role word list is
shared across languages and can be extended:

```json
{ "header": { "roleNouns": "pengurus|koordinator" } }
```

### `release`

`dir` is the frozen release root. `null` disables every release gate, which is correct for a repo
that does not version documents. When enabled, the layout is:

```
docs/releases/<document-slug>/<document>@v<version>-<YYYY-MM-DD>.md
```

The version comes from the H1 (`# TITLE v2.9`), the date from `| Date | 7 December 2026 |` or
`Date: 2026-12-07`. Both forms parse.

`manifest` is optional; when set, the gate requires the file to exist.

### `index.maxLevel`

Map of path glob to the deepest heading level `docindex` lists in that folder index. Default
`{"docs/changes/**": 2}` keeps a CR register readable: every CR is one `##` row and its `###`
subsections stay in the document. A deeper value increases rows; the root `docs/INDEX.md` still
counts all sections.

### `changes`

Change request tracking. `cutoff: null` disables `change-request`, so a project opts in by
setting an ISO date. The register is a governed document at `register`, with its own changelog
and frozen release; `node scripts/docguard.mjs --init` copies the template there if missing.

| Key | Meaning |
|---|---|
| `register` | path of the CR register, default `docs/changes/CHANGES.md` |
| `cutoff` | `YYYY-MM-DD`; latest changelog entries dated on or after it that cite a CR must use a registered `CR-NNN` (no CR is allowed for ordinary changes) |
| `grandfathered` | map of changelog path to one version skipped for pre-register history |
| `lifecycle` | stage names every CR detail lifecycle table must list with a non-empty status |
| `statusLabel` | header label of the register status column, default `Status` |
| `statusValues` | allowed register status values; `null` skips the value check |

`change-request` fails only when a cited CR is unregistered; entries without a CR are allowed. `change-lifecycle` checks registered CR lifecycle rows and status values when configured, not whether approval is genuine.
`change-lifecycle` fails when the register has no Mermaid lifecycle diagram, a registered CR has
no detail heading, a lifecycle stage row is missing or empty, or a register status is outside
`statusValues`. The gate checks traceability and structure; it does not judge whether the approval
itself is sound.

### `mermaid.required`

Globs of documents that must contain at least one Mermaid block. Use `**/*SRS*.md` rather than a
full path: the document may be renamed, and a hardcoded path silently stops matching.

### `mermaid.sectionMaxLines`

How long a section may run without its own diagram before `diagram-section` fails. Default `250`;
`null` disables the rule.

"At least one diagram" is satisfied by a 5,000-line specification with two pictures at the top and
bottom. A reader who jumps to section 10, or an agent that edits only that section, still has no
picture of the flow and invents the order. The rule measures the section, not the document.

The number is not arbitrary: the healthiest large document in the project this gate came from has
43 diagrams with the longest run without one at 120 lines. 250 leaves room for a long table or an
enumerated rule list before demanding a picture.

### `decimalSeparator`

`"dot"` flags `2,5`; `"comma"` flags `2.5`; `null` skips the check. Real thousands groups are
unaffected: the pattern accepts only one or two digits after the separator.

## Baseline

`docs/.docguard-baseline.json` holds the maximum allowed violations per file. Files absent from it
must be at zero.

```bash
node scripts/docguard.mjs --write-baseline   # record current state, once
```

The mechanism enforces its own rule:

| Situation | Behaviour |
|---|---|
| Baseline does not exist yet | `--write-baseline` records the current state (first adoption) |
| Baseline exists, a count would rise | refuses, exit 1; `--force` is required and should be justified in the commit |
| Baseline exists, a count fell | writes the lower number |
| Finding is global (`links`, `release`) | never baselined; a dead link is fixed, not grandfathered |

Rules for using it honestly:

1. Write it only when adopting a rule onto documents you cannot fix in the same change.
2. Lower the number in the change that fixes files. The tool refuses a raise.
3. Delete an entry when the count reaches zero, so the file cannot silently drift back up.
4. A file not in the baseline is held at zero, which is what makes new documents clean by default.

## Exit codes

| Code | Meaning |
|---|---|
| 0 | pass (warnings allowed unless the caller requires zero) |
| 1 | violation above baseline, or a gate id not declared in `GATES` |
| 2 | no config found, or config invalid |

An undeclared gate id is itself a failure. A gate that runs without appearing in the standard
cannot be reviewed, and the author has no way to know the rule exists.
