# CHANGELOG atlas-documentation

Format mengikuti [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) dan Semantic Versioning.

## [1.4.0] - 2027-01-01

### Changed

- `change-request` no longer requires every post-cutoff changelog entry to cite a CR; ordinary
  fixes and document syncs may omit CR, while any cited CR must be registered.
- Document that a CR in `Review` may carry a full execution plan and file details while waiting
  for the owner command; implementation still starts only after approval.
- Update selftest and reference docs for the new change-request behavior.

## [1.3.0] - 2026-12-31

### Changed

- Lengkapi standar CR di `scripts/templates/STANDARD.md` §6.3: identitas `CR-NNN`, satu H2 per CR,
  status dan tahap sinkron, urutan 11 bagian CR, keputusan approval, verifikasi, dan rollback.
- Lengkapi `scripts/templates/CHANGES.md` dengan Impact Analysis, Risks and Mitigations,
  Alternatives Considered, Implementation Plan and Acceptance Criteria, dan Rollback.

## [1.2.0] - 2026-12-31

### Added

- Config `index.maxLevel` untuk membatasi level heading di index per folder; default
  `{"docs/changes/**": 2}` membuat daftar CR tetap satu baris per CR walau tiap CR punya banyak
  subheading detail.

## [1.1.0] - 2026-12-31

### Added

- Change request register `scripts/templates/CHANGES.md` beserta lifecycle CR: permintaan, analisis,
  draft, review, persetujuan atau penolakan, implementasi, verifikasi, rilis.
- Gate `change-request`: changelog yang tanggalnya mulai `changes.cutoff` wajib menyebut `CR-NNN`
  yang terdaftar di `changes.register`; pengecualian versi lama lewat `changes.grandfathered`.
- Gate `change-lifecycle`: register wajib punya diagram lifecycle Mermaid, tiap CR punya detail
  section dan baris untuk semua tahap `changes.lifecycle`, status register dicek terhadap
  `changes.statusValues` bila diisi.
- `docguard --init` menulis template `CHANGES.md` bila belum ada.

### Changed

- Sinkronkan fitur skill global yang lebih baru: `lib/anchor.mjs`, gate `id-ref`, `id-ref-unused`,
  `heading-arrow`, `quote-broken`, dukungan link sudut `(<...>)`, dan `id-ref` di daftar gate.
- `rules-check` mencocokkan 65 gate dan template `STANDARD.md` memuat §6.3 Change Request.

## [1.0.0] - 2026-12-06

### Added

- Versi awal: docguard, docindex, rules-check, selftest, preset bahasa `en`/`id`, 59 gate.
