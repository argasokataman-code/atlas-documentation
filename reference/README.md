# Reference index

| File | Contents |
|---|---|
| `scripts/docguard.mjs` | gate runner: shape, diagram, link, release, and change request gates in one exit code |
| `scripts/docindex.mjs` | generates `docs/INDEX.md` and per-folder section maps; `--check` fails when stale |
| `scripts/rules-check.mjs` | compares the standard's gate table with the implemented gate list, both directions |
| `selftest.mjs` | one mutation per gate; asserts each gate fires and the clean fixture passes |
| `scripts/templates/STANDARD.md` | the standard document to copy into a project |
| `scripts/templates/CHANGES.md` | change request register template with lifecycle diagram and stage table |
| `reference/config.md` | every config key, with defaults |
| `reference/migration.md` | converting prose rules, ASCII diagrams, and undated changelogs |

## Which gate catches which mistake

| Mistake | Gate | Severity |
|---|---|---|
| Two sentences on one line | `sentence-split` | FAIL |
| Sentence that starts mid-thought ("...manual. bukan tabel ...") | `sentence-fragment` | FAIL |
| Six metric names padded into one paragraph | `prose-list` | WARN |
| `- item` then `* item` in one document | `list-marker` | FAIL |
| 70-word sentence | `sentence-long` | FAIL |
| 30-word sentence | `sentence-target` | WARN |
| 8-sentence paragraph | `paragraph-long` | FAIL |
| Em dash in prose | `dash` | FAIL |
| "We decided" in a reference document | `first-person` | FAIL |
| "At the end of the day" | `slop` | FAIL |
| "possibly wrong and perhaps irrelevant" | `hedge-stack` | FAIL |
| "In conclusion, the listing exists" | `summary-closer` | FAIL |
| "This is not a rule but a habit" twice | `contrast-repeat` | FAIL |
| `2,5` in a dot-decimal project | `decimal-comma` | FAIL |
| ASCII box diagram | `diagram-ascii` | FAIL |
| Mermaid label without quotes holding `(` | `mermaid-valid` | FAIL |
| Flow document with no diagram | `diagram-required` | FAIL |
| Table row with a different column count | `table-cols` | FAIL |
| Blank line inside a table | `table-blank` | FAIL |
| Empty table cell | `empty-cell` | FAIL |
| `## 7.5` after `## 7.8` | `heading-order` | FAIL |
| Two `## 7.` sections | `heading-dup` | FAIL |
| `####` directly under `##` | `heading-level` | FAIL |
| Unnumbered `##` heading | `heading-numbered` | FAIL |
| Reference written as `docs/srs/SRS.md` | `links` | FAIL |
| Link to a file that was renamed | `dead-link` | FAIL |
| Link to a heading that was renamed | `anchor` | FAIL |
| `SRS.md:412` | `doc-line-ref` | FAIL |
| "click here" as link text | `vague-link` | FAIL |
| `## [2.9]` with no date | `changelog-entry` | FAIL |
| Document edited after `--cut` | `release-drift` | FAIL |
| Changelog entry cites an unregistered CR (ordinary entries may omit CR) | `change-request` | FAIL |
| CR lifecycle diagram, detail, stage row, or status invalid | `change-lifecycle` | FAIL |
| Rule id quoted as plain text | `id-ref` | FAIL |
| Rule id definition never cited | `id-ref-unused` | FAIL |
| Blockquote continuation loses its `>` marker | `quote-broken` | FAIL |
| Heading contains an arrow | `heading-arrow` | FAIL |
| Version in the filename | checked by the file naming rule, not a gate | - |
| Owner named as a person | `owner-role` | FAIL |
| Status outside the allowed set | `status-value` | FAIL |
| Missing classification banner | `secret-banner` | FAIL |
| TODO left in the document | `todo-marker` | FAIL |
| Roadmap inside a code block | `roadmap-code` | FAIL |

## The four scripts in order

```bash
node scripts/docguard.mjs --verbose    # what is wrong
# fix the documents
node scripts/docguard.mjs --cut        # freeze the new version
node scripts/docindex.mjs              # regenerate the maps
node scripts/docguard.mjs              # confirm green
node scripts/docindex.mjs --check
node scripts/rules-check.mjs
node selftest.mjs                      # only after changing a gate
```
