# ai-docs-kit

Panduan AI agent (`AGENTS.md` + `docs/ai`) yang seragam untuk setiap project, dipasang lewat CLI.

Kit ini menyiapkan **aturan main dan wadahnya**. Pengetahuan tentang project (arsitektur, domain, runbook) diisi oleh AI agent seiring pekerjaan, mengikuti aturan tersebut.

## Kebutuhan

- Node.js 18.17 atau lebih baru (tanpa dependensi lain)

## Pemakaian

Jalankan dari root project yang ingin dipasangi panduan:

```bash
# dari repo internal (tanpa publish ke npm)
npx github:bagasriatmaputera/ai-docs-kit#v0.3.1 init

# atau dari salinan lokal
node D:/Dev/ai-docs-kit/bin/ai-docs.js init
```

| Perintah | Fungsi |
| --- | --- |
| `ai-docs init` | Tanya-jawab singkat (stack, perintah lint/test, area berisiko, UI, scope commit, format laporan), lalu memasang semua file |
| `ai-docs init --yes --preset laravel` | Tanpa pertanyaan, memakai default preset |
| `ai-docs init --dry-run` | Menampilkan rencana file tanpa menulis |
| `ai-docs onboard` | Mencetak prompt agar AI agent mengisi bagian "Pending" (01, 02, 06, snapshot di 00) |
| `ai-docs prompt study-domain --domain orders` | Prompt untuk membuat domain guide `docs/ai/domains/orders.md` |
| `ai-docs new-domain orders --title "Orders" --route /orders` | Membuat domain guide dari `_template.md` dan menambahkan baris routing di `00-start-here.md` |
| `ai-docs prompt prune` | Prompt pemangkasan berkala (duplikat, usang, file kebesaran) |
| `ai-docs change <slug> "Judul"` | Membuat fragment changelog di `docs/ai/changes/` |
| `ai-docs check` | Validasi panduan; gagal (exit 1) jika ada error. `--strict` juga gagal pada warning, `--json` untuk tooling |
| `ai-docs update` | Memperbarui file managed ke versi kit ini dan menampilkan catatan rilisnya (`--dry-run` untuk melihat dulu) |
| `ai-docs collect` | Preview fragment yang akan dikoleksi; `--write` memasukkannya ke `changelog.md` (khusus maintainer) |

Alur pertama kali di project baru:

1. `npx github:bagasriatmaputera/ai-docs-kit#v0.3.1 init`, lalu jawab pertanyaannya.
2. Review `AGENTS.md` dan `docs/ai/project-config.md`.
3. `npx github:bagasriatmaputera/ai-docs-kit#v0.3.1 onboard`, lalu tempel prompt-nya ke Claude Code / Codex.
4. Review hasil isian AI, jalankan `check`, lalu commit `AGENTS.md`, `CLAUDE.md`, `docs/ai`, dan `.ai-docs.json`.
5. Pasang `check` di CI (lihat bagian berikut).
6. Kerja seperti biasa. Untuk modul penting: `prompt study-domain --domain <nama>`.

## `update`

Jalankan dari root project dengan versi kit yang lebih baru, misalnya `npx github:bagasriatmaputera/ai-docs-kit#<tag-terbaru> update --dry-run`, lalu ulangi tanpa `--dry-run`.

| Kondisi file | Hasil |
| --- | --- |
| Managed, belum diedit sejak ditulis kit | Diganti versi baru (`update`) |
| Managed, sudah diedit lokal | Dibiarkan (`kept`) dan dilaporkan; `--force` mengambil versi kit |
| Managed, sudah tidak dikirim kit | Dilaporkan `obsolete`, tidak dihapus |
| Blok managed di `AGENTS.md` | Diganti; bagian "Project-Specific Rules" tetap |
| Owned | Tidak pernah diubah. Template owned yang baru di versi ini dibuat jika belum ada; file owned yang sengaja dihapus tidak dibuat ulang |
| `project-config.md` | Tidak diubah. Field config baru dilaporkan dan memakai default |

Kit menolak meng-update project yang tercatat memakai versi kit lebih baru. Untuk kenaikan versi major, kit meminta `--major` setelah Anda membaca catatan migrasi.

## `collect`

Dijalankan oleh satu maintainer di branch integrasi saat rilis atau mingguan. Jangan dijalankan dari feature branch.

1. `ai-docs collect`: preview entri baru, tidak mengubah apa pun.
2. `ai-docs collect --write`: menyisipkan entri (terbaru di atas) di bawah judul `changelog.md`, lalu menghapus fragment yang sudah tercatat.
3. Commit `changelog.md` bersama penghapusan fragment.

Riwayat lama dipertahankan byte per byte. Setiap entri diberi marker ID + digest, sehingga menjalankan ulang setelah proses terputus tidak membuat entri ganda. Fragment yang sudah dikoleksi lalu isinya diubah akan ditolak. Selama berjalan, `collect` memegang lock `docs/ai/.changelog-collect.lock`.

## `check`

| Aturan | Level | Yang diperiksa |
| --- | --- | --- |
| `path` | error | Path repo di dalam backtick (folder `check.pathRoots`, ekstensi `check.extensions`) harus ada. Path berisi `*`, `?`, `<>`, `{}` dan isi code block dilewati |
| `link` | error | Link Markdown relatif harus menunjuk file yang ada |
| `size` | error | `00` ≤ `routerMaxKB`, file bernomor ≤ `maxFileKB`, domain guide ≤ `domainMaxKB` |
| `fragment` | error | Nama `YYYY-MM-DD-<slug>-<8hex>.md`, format heading, tidak ada `TODO` |
| `last-verified` / `stale` | warning | Domain guide punya `Last verified:` yang tidak lebih tua dari `staleDays` |
| `heading` | warning | Domain guide memuat `check.domainRequiredHeadings` |
| `managed` | warning | Isi file managed (dan blok managed di `AGENTS.md`) tidak diedit lokal |

Yang diperiksa: `AGENTS.md`, `CLAUDE.md`, dan semua `docs/ai/**/*.md` kecuali `local/`. `changelog.md` tidak dicek path-nya karena berisi riwayat. Bagian `> Pending:` dilaporkan sebagai info, bukan error.

Nilai batas dibaca dari blok YAML di `docs/ai/project-config.md`. Jika file itu tidak ada atau tidak terbaca, `check` memakai default preset dan menampilkan catatannya. Karena itu `check` juga bisa dijalankan pada project lama yang belum di-`init`.

### CI

- GitHub Actions: salin [examples/github-actions.yml](examples/github-actions.yml) ke `.github/workflows/ai-docs.yml`.
- GitLab: tambahkan job dari [examples/gitlab-ci.yml](examples/gitlab-ci.yml).
- Lokal (opsional): [examples/pre-commit.sh](examples/pre-commit.sh) sebagai git hook.

Contoh-contoh tersebut sudah menunjuk ke `bagasriatmaputera/ai-docs-kit#v0.3.1`. Naikkan tag hanya setelah versi barunya diuji. Jika repo kit privat, contoh-contoh tersebut memakai token read-only (`AI_DOCS_KIT_TOKEN`).

Untuk project lama dengan dokumentasi besar, mulai tanpa `--strict`. Turunkan error `size` bertahap lewat pemangkasan (`prompt prune`), atau longgarkan sementara batasnya di `project-config.md`.

## Konsep: managed vs owned

| Jenis | File | Saat kit diperbarui |
| --- | --- | --- |
| **managed** | `docs/ai/07`, `08`, `09`, `11`, `12`, `13`, `docs/ai/local/*`, blok di antara penanda di `AGENTS.md` | Boleh diganti dengan versi kit terbaru |
| **owned** | `docs/ai/00`–`06`, `10`, `project-config.md`, `changelog.md`, `domains/`, `changes/`, `CLAUDE.md`, bagian "Project-Specific Rules" di `AGENTS.md` | Dibuat sekali, tidak pernah ditimpa |

File managed tidak memuat nilai khusus project. Nilai seperti perintah test, area berisiko, invariant yang dilindungi, strategi scope commit, dan format laporan dibaca dari `docs/ai/project-config.md`. Karena itu file managed tetap aman diperbarui.

`init` pada project yang sudah punya file:

- File owned yang sudah ada selalu dipertahankan.
- File managed yang sudah ada dipertahankan, kecuali memakai `--force`.
- `AGENTS.md` lama tanpa penanda tetap utuh; blok managed ditambahkan di atasnya.

Di dalam panduan, perintah kit ditulis sebagai `<kit>`, misalnya `<kit> check`. Nilainya diambil dari `kit.command` di `project-config.md`, yang diisi `init` dengan perintah yang di-pin ke versinya (`npx --yes github:bagasriatmaputera/ai-docs-kit#v0.3.1`). Jangan memakai `npx ai-docs` begitu saja: di project yang tidak memasang kit, npx akan mencari paket bernama `ai-docs` di registry npm publik, yang bukan kit ini. `update` menaikkan tag di `kit.command` secara otomatis.

`.ai-docs.json` mencatat versi kit, preset, jawaban init, dan jenis setiap file. Catatan ini menjadi dasar perintah `update`.

## Struktur repo

```text
bin/ai-docs.js          entry point CLI
src/                    kode CLI (tanpa dependensi)
templates/
  managed/              disalin apa adanya ke project
  owned/                dirender sekali dengan nilai {{...}}
  agents/               blok managed + bagian project untuk AGENTS.md
  prompts/              onboard, study-domain, prune
presets/                default per stack (perintah, aturan arsitektur, scope commit)
examples/               contoh CI dan pre-commit hook untuk `check`
test/                   node --test
```

## Mengubah kit

- Aturan yang berlaku untuk **semua** project: ubah template di `templates/managed`, lalu naikkan versi di `package.json` dan `CHANGELOG.md` (lihat aturan semver di sana).
- Stack baru: tambahkan `presets/<id>.json` dengan field yang sama seperti preset lain.
- Template managed tidak boleh memuat `{{...}}`; test akan gagal jika ada.
- Jalankan `npm test` sebelum merilis.

## Roadmap

| Fase | Isi |
| --- | --- |
| 1 (0.1.0) | `init`, `onboard`, `prompt`, `change`, 6 preset |
| 2 (0.2.0) | `check` dan contoh CI (GitHub Actions, GitLab, pre-commit) |
| 3 (0.3.0, versi ini) | `update`, `collect`, `new-domain` |
| 4 | Modul opsional `maintenance` dan `sop`, single binary |
