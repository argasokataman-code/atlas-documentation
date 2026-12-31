# atlas-documentation

Versi: 1.2.0 (lihat `CHANGELOG.md`).

Skill OpenCode: documentation standard yang enforceable. Filosofi satu baris: **a rule without a
gate is decoration.** Tiap aturan di `docs/STANDARD.md` wajib menunjuk gate yang bisa gagal, dan
`rules-check.mjs` memaksa dua daftar itu sinkron dua arah. Limit angka di standar juga dibaca dari
kode, jadi "40 kata" yang tertulis =40 kata yang dijalankan.

## Standar yang diikuti

Bukan salinan1 style guide. Gate-nya diambil dari konsensus yang sama antara standar besar,
dipilih yang bisa diukur mesin:

| Sumber | Yang diambil | Gate |
|---|---|---|
| Google Developer Documentation Style Guide | sentence case heading, heading gak boleh generik sendirian, paragraf pendek, aktif voice | `heading-numbered`, `heading-order`, `paragraph-long` |
| Microsoft Writing Style Guide | numbered = langkah urut, bullet = selain itu, list ≤7 item, kalimat maksimal jelas | `list-marker`, `bullet-long`, `sentence-long` |
| GitLab Documentation Style Guide | struktur topik, konsistensi markdown | `heading-level`, `heading-dup`, `table-cols` |
| Vale (industry standard linting prosa) | sentence length (`SentenceLength.yml`), passive/hedge/opening rules | `sentence-target`, `hedge-stack`, `delayed-opener`, `summary-closer` |
| markdownlint / dprint (format layer) | ATX heading,1 H1, fence bahasa, konsistensi marker list, trailing whitespace | `h1`, `fence-lang`, `fence-balance`, `list-marker` |
| IBM/Red Hat style (via gate `status-value`, `abbrev`) | status value yang gak ambigu, akronim diperluas saat pertama | `status-value`, `abbrev-undefined` |
| Praktik anti-slop GitHub 2026 (Hallmark, avoid-ai-design, deslop) | deteksi tulisan AI: hedge bertumpuk, opener telat, penutup merangkum ulang, kontras berulang | `hedge-stack`, `delayed-opener`, `summary-closer`, `contrast-repeat`, `slop` |
| Praktik spec engineering (kalimat per baris) | `coder/coder/docs/.style`: bullet/numbered/blockquote = paragraf sendiri,1 kalimat/baris biar diff kebaca | `sentence-split` |

Yang TIDAK diambil (keputusan sadar):

- Title-case heading (Microsoft lama) — Google/MS/GitLab semua pindah ke sentence case.
- Word-count global per dokumen — gak ada standar yang setuju angkanya, gak diukur.
- Penilaian kebenaran diagram/argumen — tetap manusia, `reference/README.md` bilang terus terang.

## Humanize: gate mana yang nangkep tulisan AI

"Humanize" di sini bukan gaya bahasa, tapi pola tulisan AI yang bikin pembaca pusing. Semua punya
gate, semua bisa gagal:

| Pola tulisan AI | Terlihat sebagai | Gate |
|---|---|---|
| Hedge bertumpuk | "mungkin berpotensi bisa jadi" dalam1 kalimat | `hedge-stack` |
| Opener yang menunda inti | "Perlu diketahui bahwa pada dasarnya..." | `delayed-opener` |
| Penutup yang mengulang paragraf | "Sebagai kesimpulan, ..." + isi diulang | `summary-closer` |
| Kontras "bukan X, tapi Y" jadi ritme | dipakai >1x per dokumen | `contrast-repeat` |
| Filler frase | "seiring dengan perkembangan", "di era digital" | `slop` |
| Orang pertama di dokumen referensi | "kita memutuskan", "kami menyarankan" | `first-person` |
| Em/en dash sebagai jeda | "angka — bukan orang" | `dash` |
| Bold berlebihan sebagai hiasan | >10% karakter prosa di-bold | `bold-ratio` |
| Kalimat raksasa | >40 kata (FAIL), >26 (WARN) | `sentence-long`, `sentence-target` |
| Paragraf tembok | >5 kalimat tanpa putus | `paragraph-long` |
| Prosa1 baris sepanjang layar | >400 karakter | `prose-long` |
| Daftar terkubur dalam kalimat | ≥5 item pendek dipisah koma | `prose-list` |
| Kalimat yang mulai di tengah pikiran | "...disimpan manual. bukan tabel pelacakan..." | `sentence-fragment` |
| Referensi menggantung | "lihat catatan sebelumnya", link tanpa teks | `vague-link`, `links`, `doc-line-ref` |

Bahasa: gate baca kosakata dari preset (`scripts/lib/config.mjs`), `language: "id"` atau `"en"`.
Preset id dan en punya daftar kata sendiri (hedge, opener, fragment, flow), jadi engine-nya netral
bukan cuma terjemahan.

## Isi

```
SKILL.md                 workflow 5 langkah (survey -> init -> triage -> selftest -> pre-commit)
VERSION                  versi skill
CHANGELOG.md             riwayat versi skill
selftest.mjs             mutasi per gate: gate yang gak pernah fire dianggap rusak (81 mutasi)
scripts/
  docguard.mjs           CLI utama: check / --init / --rules / --verbose / --json / --strict
                         / --cut / --write-baseline / --force
  rules-check.mjs        standar <-> gate list sinkron + limit angka sama dengan kode
  lib/config.mjs         preset bahasa (en/id), LIMITS, discovery dokumen
  lib/anchor.mjs         slug heading GitHub-compatible, satu sumber untuk link + index
  lib/gates-shape.mjs    kalimat, paragraf, heading, tabel, fragment, list, AI-tells
  lib/gates-diagram.mjs  diagram wajib render (Mermaid only) + diagram-flow per section
  lib/gates-links.mjs    link mati, anchor, referensi polos
  lib/gates-idref.mjs    rule id wajib link ke definisi yang valid
  lib/gates-release.mjs  versi H1, changelog bertanggal, file beku
  lib/gates-changes.mjs  CR register + lifecycle CR dan changelog
  templates/STANDARD.md  template standar berisi gate table
  templates/CHANGES.md   template change request log dengan lifecycle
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

Set `language: "id"` di `docguard.config.json` buat dokumen Indonesia.

Nyalakan change request: isi `changes.cutoff` (tanggal ISO) dan salin pola
`scripts/templates/CHANGES.md` ke `changes.register`. Changelog yang bertanggal mulai cutoff wajib
menyebut `CR-NNN` terdaftar, dan tiap CR wajib punya diagram lifecycle, detail, dan baris tiap
tahap lifecycle. Index `docs/changes/INDEX.md` memakai `index.maxLevel` default `2`, jadi tiap CR
cukup satu baris walau subheading detailnya banyak.

## Gate (65)

Shape: `sentence-split`, `sentence-fragment`, `sentence-long`, `sentence-target`,
`paragraph-long`, `prose-long`, `prose-list`, `list-marker`, `bullet-long`,
`heading-numbered`, `heading-order`, `heading-level`, `heading-dup`, `heading-arrow`,
`quote-broken`, `table-blank`, `table-cols`, `cell-long`, `row-long`, `empty-cell`,
`fence-balance`, `fence-lang`, `bold-ratio`, `dash`, `first-person`, `hedge-stack`,
`delayed-opener`, `summary-closer`, `contrast-repeat`, `slop`, `status-value`,
`abbrev-undefined`, `decimal-comma`, `dup-paragraph`, `todo-marker`, `secret-banner`,
`classification`, `owner-role`, `author`, `header-required`, `id-ref`, `id-ref-unused`.

Diagram: `diagram-required` (dokumen flow wajib punya Mermaid), `diagram-flow` (section yang
dinamai/dinarasikan flow wajib digambar), `diagram-section` (section >250 baris wajib punya
diagram), `diagram-ascii` (gak boleh box-drawing), `mermaid-valid` (struktur parse subset).

Links: `dead-link`, `anchor`, `links`, `vague-link`, `doc-line-ref`.

Release: `release-version`, `release-date`, `release-drift`, `release-missing`, `release-name`,
`release-manifest`, `changelog-missing`, `changelog-entry`, `revision-log`, `roadmap-code`.

Change request: `change-request` (changelog terbaru sejak cutoff wajib cite CR terdaftar),
`change-lifecycle` (register punya diagram lifecycle, tiap CR punya detail dan baris semua tahap,
status register valid).

Daftar + severitas lengkap: `node scripts/docguard.mjs --rules` dan gate table di
`docs/STANDARD.md`.

## Bukti

```
node selftest.mjs               → clean fixture: PASS,81 mutation(s), every gate fired
node scripts/rules-check.mjs    → PASS (65 gate(s), all declared)
node scripts/docguard.mjs       → exit1 saat ada FAIL,0 saat bersih
```

## Known limits

- `mermaid-valid` = subset struktural parser Mermaid; real parser sekali per migrasi
  (`reference/migration.md`).
- Gak ada gate yang menilai kebenaran diagram atau kekuatan argumen. Tetap manusia.
- `sentence-split` per baris; paragraf sengaja multi-baris satu-kalimat-per-baris lolos.
- `diagram-flow` baca kosakata preset; judul di luar list perlu `flowWords` di config.
- `prose-list` heuristik: kalimat mengalir dari5 klausa pendek bisa kena WARN; fix yang
  diminta (jadi list) biasanya memang benar. Severity WARN untuk itu.
- Baseline (`--write-baseline`) hanya boleh turun; naik butuh `--force` + justifikasi commit.
- Gate change request cuma aktif kalau `changes.cutoff` diisi; versi lama sebelum register ada
  dilewati lewat `changes.grandfathered` per file changelog dan versi.
