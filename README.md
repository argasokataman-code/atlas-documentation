# atlas-documentation

Skill OpenCode: documentation standard yang enforceable. Filosofi satu baris: **a rule without a
gate is decoration.** Tiap aturan di `docs/STANDARD.md` wajib menunjuk gate yang bisa gagal, dan
`rules-check.mjs` memaksa dua daftar itu sinkron dua arah.

## Isi

```
SKILL.md                 workflow5 langkah (survey -> init -> triage -> selftest -> pre-commit)
selftest.mjs             mutasi per gate: gate yang gak pernah fire dianggap rusak (66 mutasi)
scripts/
  docguard.mjs           CLI utama: check / --init / --rules / --verbose / --json / --strict
                         / --cut / --write-baseline / --force
  rules-check.mjs        standar <-> gate list sinkron + limit angka sama dengan kode
  lib/config.mjs         preset bahasa (en/id), LIMITS, discovery dokumen
  lib/gates-shape.mjs    kalimat, paragraf, heading, tabel, fragment, list, AI-tells
  lib/gates-diagram.mjs  diagram wajib render (Mermaid only) + diagram-flow per section
  lib/gates-links.mjs    link mati, anchor, referensi polos
  lib/gates-release.mjs  versi H1, changelog bertanggal, file beku
  templates/STANDARD.md  template standar berisi gate table
reference/
  README.md              peta file + tabel "mistake -> gate"
  config.md              tiap key config + default
  migration.md           migrasi dari aturan prosa yang gak punya gate
```

## Pakai

```bash
cp -R <skill>/scripts ./scripts
cp <skill>/selftest.mjs ./selftest.mjs
node scripts/docguard.mjs --init      # tulis docguard.config.json + docs/STANDARD.md
node scripts/docguard.mjs --verbose   # jalanin gate
node selftest.mjs                     # buktiin tiap gate bisa gagal
node scripts/rules-check.mjs          # standar <-> kode sinkron
```

Set `language: "id"` di `docguard.config.json` buat dokumen Indonesia. Gate yang bergaya (hedge,
opener, fragment) baca kosakata dari preset bahasa, bukan hardcode.

## Gate (59)

Shape: `sentence-split`, `sentence-fragment`, `sentence-long`, `sentence-target`,
`paragraph-long`, `prose-long`, `prose-list`, `list-marker`, `heading-numbered`,
`heading-order`, `heading-level`, `heading-dup`, `table-*`, `fence-*`, `bold-ratio`, `dash`,
`first-person`, `hedge-stack`, `delayed-opener`, `summary-closer`, `contrast-repeat`, `slop`, ...

Diagram: `diagram-required` (dokumen flow wajib punya Mermaid), `diagram-flow` (section yang
dinamai/dinarasikan flow wajib digambar), `diagram-section` (section panjang wajib punya
diagram), `diagram-ascii` (gak boleh box-drawing), `mermaid-valid` (struktur parse subset).

Release: `release-version`, `release-date`, `release-drift`, `changelog-*`, `dead-link`,
`anchor`, `header-required`, `owner-role`, `classification`, ...

Daftar lengkap: `node scripts/docguard.mjs --rules`.

## Bukti

```
node selftest.mjs               → clean fixture: PASS,66 mutation(s), every gate fired
node scripts/rules-check.mjs    → PASS (59 gate(s), all declared)
node scripts/docguard.mjs       → exit1 saat ada FAIL,0 saat bersih
```

## Known limits

- `mermaid-valid` = subset struktural parser Mermaid; real parser sekali per migrasi.
- Gak ada gate yang menilai kebenaran diagram atau argumen. Tetap manusia.
- `sentence-split` per baris; paragraf sengaja multi-baris satu-kalimat-per-baris lolos.
- `diagram-flow` baca kosakata preset; judul di luar list perlu `flowWords` di config.
