# DESIGN.md — Cool Mineral Ledger Workbench

Dokumen arah visual resmi untuk **CSV Validator Web UI** (`web/`) dan laporan visual standalone (`report.html`).

## Design Read

> Reading this as: client-side CSV validation workbench for Indonesian students, event organizers, and developers, in a cool mineral data-ledger language, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Three Dials

- **ENERGY 2 (Balanced):** workspace mineral tenang saat mengatur aturan, dipadukan masthead hasil validasi berwarna tinta gelap kontras tinggi (`#16191D`) agar persentase kelolosan langsung menjadi fokus utama.
- **RHYTHM 2 (Consistent with intentional breaks):**
  1. Top bar tipis solid (wordmark teks polos `CSV Validator` tanpa logo gambar/ikon sesuai permintaan pemilik produk).
  2. Area input asimetris di desktop (heading & penjelasan ringkas di kiri, dropzone file + pengaturan CSV di kanan).
  3. Ledger aturan validasi terbuka dengan pemisah garis horizontal tunggal (tanpa kotak bersarang 3 lapis).
  4. Strip hasil kontras gelap (`#16191D`) dengan fokus dominan pada angka **Kelolosan (%)** diikuti aksi unduh 5 file.
  5. Area inspeksi tab putih datar dengan tabel penuh tepi ke tepi.
- **MOTION 1 (Calm utility):** hanya transisi state singkat (`140ms-180ms`) pada hover, tab aktif, progress bar, dan drawer detail. Seluruh transisi dimatikan otomatis di bawah `prefers-reduced-motion: reduce`.

## Palette (3 Core Neutrals + 1 Accent)

Seluruh pasangan teks dan border interaktif diverifikasi dengan `antislop-human/contrast-check.py`:

| Token | Hex | Peran | Rasio Terverifikasi |
| :--- | :--- | :--- | :--- |
| `--paper` | `#eef1f3` | Latar belakang utama (mineral slate ringan) | Basis terang |
| `--sheet` | `#ffffff` | Permukaan tabel, form, dan kartu ringkasan | Basis konten |
| `--ledger` | `#e0e6ea` | Strip header tabel dan permukaan sekunder | Basis sekunder |
| `--ink` | `#16191d` | Teks utama dan masthead hasil gelap | `15.54:1` pada `--paper`, `17.63:1` pada `--sheet` |
| `--ink-secondary` | `#3f444b` | Deskripsi dan label form | `8.65:1` pada `--paper`, `9.81:1` pada `--sheet` |
| `--ink-muted` | `#525860` | Metadata kolom dan hint | `5.70:1` pada `--ledger`, `6.33:1` pada `--paper` |
| `--border-control` | `#5f666d` | Garis tepi input, tombol outline, dan checkbox | `5.13:1` pada `--paper`, `5.82:1` pada `--sheet`, `4.62:1` pada `--ledger` |
| `--accent` | `#0d5c4b` | Deep Forest Pine (aksi utama, tab aktif, focus ring, status lolos) | `7.93:1` teks putih pada `--accent` |
| `--error` | `#a61b2b` | Brick Crimson (badge & pesan error validasi) | `6.81:1` pada `#fdf2f2` |
| `--warn` | `#92400e` | Ochre (peringatan/error sel di permukaan terang) | `6.37:1` pada `#fef3c7` |

Pada masthead hasil gelap (`#16191d`): teks utama `#faf8f4` (`16.62:1`), teks sekunder `#d1cfc9` (`11.32:1`), lolos `#6ee7b7` (`11.57:1`), bermasalah `#fda4af` (`9.33:1`), error sel `#fcd34d` (`12.23:1`).

## Typography

- **Sans:** `IBM Plex Sans` (fallback `system-ui, -apple-system, 'Segoe UI', sans-serif`) — dirancang untuk keterbacaan tabel teknis, label UI padat, dan angka proporsional yang tegas tanpa karakter generik `Inter`/`Geist`.
- **Mono:** `IBM Plex Mono` (fallback `ui-monospace, SFMono-Regular, Menlo, monospace`) — dipakai khusus untuk data CSV, huruf kolom, pola regex, dan preview YAML.
- Semua angka metrik, jumlah baris, dan statistik memakai `font-variant-numeric: tabular-nums`.

## Border Radius (3 Tokens)

- `--radius-sm: 4px` — tombol, input, select, badge aturan, penanda huruf kolom (`A`, `B`, `C`).
- `--radius-md: 8px` — dropzone, masthead hasil gelap, sheet tabel, blok YAML.
- `--radius-pill: 999px` — khusus track progress bar.

## Identity Motif & Visual Restraint

- **Motif identitas:** Penanda huruf kolom spreadsheet (`A`, `B`, `C`, ...) dalam blok monospasi ringkas di sisi kiri setiap baris aturan, mengingatkan langsung pada lembar kerja CSV/Excel.
- **Tanpa logo ikon:** Header hanya menampilkan wordmark teks `CSV Validator` sesuai permintaan eksplisit pengguna.
- **Tanpa glassmorphism:** Header memakai latar solid `--paper` dengan garis pemisah tinta tajam.
- **Tanpa ikon dekoratif berulang:** Hanya satu ikon geometris upload di dropzone; seluruh tombol aksi memakai label kata kerja spesifik agar cepat dipindai.
- **Catatan `R-31` (alasan keputusan):**
  - *Mengapa mode terang mineral ringan?* Mayoritas pengguna memeriksa spreadsheet/CSV di kondisi terang layaknya Excel atau Google Sheets; nuansa mineral netral sejuk (`#eef1f3`) menghindari kesan cream/beige generik sekaligus menjaga keterbacaan jangka panjang.
  - *Mengapa strip hasil berwarna tinta gelap?* Menciptakan satu titik fokus tegas begitu validasi selesai, sehingga angka kelolosan dan jumlah error langsung terlihat dalam satu lirikan.
