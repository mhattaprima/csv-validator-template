# CSV Validator & Auto-Report Template

![CI](https://github.com/mhattaprima/csv-validator-template/actions/workflows/ci.yml/badge.svg)
![Pages](https://github.com/mhattaprima/csv-validator-template/actions/workflows/pages.yml/badge.svg)
![Python](https://img.shields.io/badge/Python-3.10%2B-blue)
![License](https://img.shields.io/badge/License-MIT-green)

**Demo Live Web UI:** https://mhattaprima.github.io/csv-validator-template/

Template Python ringan yang dirancang sebagai **GitHub Template Repository** untuk **memeriksa kualitas file CSV secara otomatis** hanya lewat 1 file konfigurasi (`rules.yaml`), lalu menghasilkan **data bersih** dan **laporan visual HTML** tanpa perlu menulis ulang kode validasi dari nol.

---

## Apa itu CSV Validator?

Saat bekerja dengan data tabel dari **Google Forms, Excel, Google Sheets, atau ekspor aplikasi lain** (format `.csv`), data mentah hampir selalu mengandung kesalahan input manusia (*human error*), seperti:
- kolom wajib yang **kosong** (misalnya nama tidak diisi),
- **format salah** (email tanpa `@`, tanggal ditulis `21/12/2026` padahal harus `2026-12-21`, nomor HP berisi huruf),
- **data ganda / duplikat** (satu email atau kode transaksi terdaftar dua kali),
- **angka tidak masuk akal** (umur `99` untuk peserta pelajar atau harga `-5000`),
- **salah ketik kategori** (menulis `Fustal` padahal seharusnya `Futsal`).

**CSV Validator** adalah program yang bertugas **menyaring dan memverifikasi setiap baris dan kolom** file CSV terhadap aturan yang sudah ditentukan sebelum data tersebut dipakai lebih lanjut (misalnya diimpor ke database, dianalisis, atau dijadikan laporan).

### Kenapa pakai template ini?
- **Tanpa ngoding ulang:** untuk dataset baru, kamu cukup mengubah file `rules.yaml` (tidak perlu menyentuh kode Python).
- **Cepat & ringan:** hanya membutuhkan `PyYAML` + standard library Python (tanpa `pandas` atau `matplotlib` yang berat).
- **Siap pakai & ramah pemula:** tersedia 2 dataset contoh lengkap, laporan HTML yang bisa langsung dibuka di browser, dan error berbahasa Indonesia yang menunjuk langsung nomor baris sesuai tampilan Excel/Spreadsheet (baris `1` adalah header, baris data pertama adalah baris `2`).
- **Siap dipakai di pipeline otomatis / CI:** mendukung flag `--strict` dengan *exit code* terstandar.

### Contoh Penggunaan Nyata
- Mengecek **daftar peserta turnamen / lomba / event sekolah** sebelum bikin jadwal.
- Memvalidasi **catatan penjualan bazar kelas / UMKM** (jumlah, harga positif, kode transaksi unik, metode bayar).
- Membersihkan **hasil survei Google Forms** atau **data siswa/anggota organisasi** sebelum masuk ke database.

---

## Output yang Dihasilkan Otomatis

Setiap kali validator dijalankan (baik lewat CLI Python maupun **Web UI** di folder `web/`), 4 file otomatis dibuat:

| File Output | Isi & Kegunaan |
| :--- | :--- |
| **`clean.csv`** | Berisi **hanya baris data yang lolos semua aturan validasi** — siap diimpor ke database atau Excel. |
| **`errors.csv`** | Daftar lengkap seluruh kesalahan per sel dengan kolom `row_number`, `column`, `rule`, `value`, dan `message`. |
| **`summary.json`** | Ringkasan statistik dan seluruh daftar error dalam format JSON — mudah dipakai ulang oleh script, bot, atau API lain. |
| **`report.html`** | Dashboard laporan visual **standalone** (tanpa internet/server) berisi kartu KPI, *progress bar* kelolosan, statistik kolom (`min`/`max`/`avg` untuk angka, grafik bar untuk kategori), dan **tabel error dengan pencarian langsung (JavaScript)**. |

---

## Versi Website (Web UI — JavaScript)

Tidak ingin mengetik YAML manual? Buka versi **Web UI** yang berjalan 100% di browser (tanpa server dan tanpa mengunggah file CSV ke internet):

- **Demo online (GitHub Pages):** https://mhattaprima.github.io/csv-validator-template/
- **Cara lokal paling cepat:** buka langsung file **`web/index.html`** di browser (Chrome/Edge/Firefox).
- **Atau lewat server lokal:**
  ```bash
  python -m http.server 8000 --directory web
  ```
  lalu buka `http://localhost:8000`.
- **Fitur Web UI:**
  1. Drag & drop atau pilih file CSV (mendukung auto-detect `,`, `;`, tab, `|`, plus pilihan encoding `UTF-8` & `Windows-1252`).
  2. Tersedia tombol **`Contoh Turnamen`** & **`Contoh Bazar`** untuk langsung mencoba tanpa menyiapkan file.
  3. **Form aturan interaktif per kolom** (`Wajib`, `Unik`, `Tipe`, `Format`, `Min/Max`, `Min/Max Panjang`, `Daftar Diizinkan`, `Regex`) lengkap dengan tombol **Deteksi Otomatis**.
  4. **Tombol unduh langsung** untuk **`clean.csv`**, **`errors.csv`**, **`summary.json`**, **`report.html`**, dan **`rules.yaml`** (bisa langsung dipakai di Python CLI!).
  5. Tab inspeksi: **Daftar Error** (dengan pencarian & filter aturan), **Data Bersih**, **Ringkasan Kolom**, dan **Preview `rules.yaml`**.

---

## Panduan Lengkap Cara Menggunakan

### 1. Prasyarat
- **Python 3.10 atau lebih baru** (cek dengan `python --version` atau `python3 --version`).
- *(Opsional)* **Git** bila ingin meng-clone repository lewat terminal.

### 2. Ambil Repository (Pilih Salah Satu Cara)

**Opsi A — Lewat tombol Template di GitHub *(Direkomendasikan)***
1. Klik tombol hijau **`Use this template`** → **`Create a new repository`** di bagian atas halaman repo ini.
2. Beri nama repo baru milikmu, lalu clone repo tersebut ke komputermu:
   ```bash
   git clone https://github.com/<username-kamu>/<nama-repo-baru>.git
   cd <nama-repo-baru>
   ```

**Opsi B — Clone langsung**
```bash
git clone https://github.com/mhattaprima/csv-validator-template.git
cd csv-validator-template
```

### 3. Siapkan Virtual Environment & Install Dependency

Disarankan memakai virtual environment (`.venv`) agar paket tidak bercampur dengan instalasi Python global.

**Windows (PowerShell):**
```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```
*(Jika PowerShell menolak menjalankan `Activate.ps1`, bisa langsung pakai `.venv\Scripts\activate.bat` di Command Prompt, atau jalankan Python langsung via `.venv\Scripts\python.exe`.)*

**Linux / macOS:**
```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 4. Coba Jalankan Dataset Contoh Bawaan

Repository ini sudah menyertakan 2 contoh kasus lengkap:

```bash
# Contoh 1: Pendaftaran peserta turnamen (8 baris)
python main.py --config examples/peserta_turnamen/rules.yaml

# Contoh 2: Penjualan bazar kelas (7 baris)
python main.py --config examples/penjualan_bazar/rules.yaml
```

Contoh output di terminal:
```text
=== Laporan Validasi Pendaftaran Turnamen ===
Total baris   : 8
Valid         : 3 (37.5%)
Bermasalah    : 5 (7 error sel)
File output   :
  - .../output/peserta_turnamen/clean.csv
  - .../output/peserta_turnamen/errors.csv
  - .../output/peserta_turnamen/summary.json
  - .../output/peserta_turnamen/report.html
```

Setelah selesai, **buka file `output/peserta_turnamen/report.html` di browser** (klik dua kali file-nya) untuk melihat dashboard laporan dan mencoba kotak pencarian error!

### 5. Memvalidasi File CSV Milikmu Sendiri

1. **Siapkan file CSV kamu** — misalnya simpan di folder baru `data/mahasiswa.csv`:
   ```csv
   nim,nama,email,semester,jurusan
   24001,Alya Putri,alya@kampus.id,2,Informatika
   24002,Bima Sakti,bima-salah,9,Sistem Informasi
   ```
2. **Buat file aturan YAML** — misalnya `data/rules.yaml`:
   ```yaml
   title: Validasi Data Anggota
   file: mahasiswa.csv
   output_dir: ../output/anggota
   delimiter: ","
   encoding: utf-8-sig
   strict_columns: false

   rules:
     nim:
       required: true
       unique: true
       regex: "^\\d{5}$"
     nama:
       required: true
       min_length: 2
       max_length: 80
     email:
       required: true
       format: email
       unique: true
     semester:
       required: true
       type: integer
       min: 1
       max: 8
     jurusan:
       required: true
       allowed:
         - Informatika
         - Sistem Informasi
         - Desain Komunikasi Visual
   ```
   > **Tips Excel Indonesia:** Jika file CSV diekspor dari Microsoft Excel regional Indonesia, pemisah kolomnya sering berupa titik koma (`;`) bukan koma (`,`). Cukup ubah baris `delimiter: ";"` di file YAML kamu.

3. **Jalankan validator:**
   ```bash
   python main.py --config data/rules.yaml
   ```
4. **Cek hasilnya** di folder `output/anggota/` (`clean.csv`, `errors.csv`, `summary.json`, dan `report.html`).

---

## Opsi CLI & Exit Codes

```bash
python main.py --config <path_yaml> [--input <path_csv>] [--output-dir <path_folder>] [--strict]
```

| Flag | Wajib? | Fungsi |
| :--- | :---: | :--- |
| `--config` | Ya | Path menuju file konfigurasi YAML (`rules.yaml`). |
| `--input` | Tidak | Mengganti path file CSV dari konfigurasi tanpa harus mengedit YAML (cocok untuk validasi file harian). |
| `--output-dir` | Tidak | Mengganti folder tujuan hasil laporan (`clean.csv`, `errors.csv`, `summary.json`, `report.html`). |
| `--strict` | Tidak | Mengembalikan *exit code* **`2`** apabila ditemukan minimal 1 error validasi (berguna untuk GitHub Actions / CI / script otomatis). |

| Exit Code | Arti |
| :---: | :--- |
| `0` | Sukses (atau pada mode `--strict`, berarti **0 error** ditemukan). |
| `1` | Terjadi error konfigurasi YAML, file tidak ditemukan, encoding gagal dibaca, atau header CSV kosong. |
| `2` | Hanya muncul saat `--strict` aktif dan ditemukan minimal 1 error validasi di file CSV. |

---

## Referensi Konfigurasi YAML (`rules.yaml`)

### Field Tingkat Atas

| Key | Wajib? | Default | Penjelasan |
| :--- | :---: | :--- | :--- |
| `file` | Ya | — | Path ke file CSV. Path relatif dihitung dari **folder lokasi file YAML**. |
| `rules` | Ya | — | Daftar kolom beserta aturan validasinya (minimal 1 kolom). |
| `title` | Tidak | `Laporan Validasi — <nama_file>` | Judul laporan yang tampil di terminal, `summary.json`, dan `report.html`. |
| `output_dir` | Tidak | `output` | Folder tempat menyimpan 4 file output (path relatif dihitung dari folder file YAML). |
| `delimiter` | Tidak | `,` | Tepat 1 karakter pemisah kolom (contoh `","` atau `";"`). |
| `encoding` | Tidak | `utf-8-sig` | Encoding file CSV (`utf-8-sig` aman untuk file ekspor Excel dengan BOM). |
| `strict_columns` | Tidak | `false` | Jika `true`, kolom tambahan di CSV yang tidak terdaftar di `rules` akan dilaporkan sebagai error. |

### Daftar Aturan Validasi Bawaan

> **Catatan:** Sel kosong (`""`) otomatis dilewati oleh semua aturan kecuali `required: true`. Jadi kolom opsional cukup diberi `required: false` atau tanpa `required`, dan tetap bisa dipasangi validasi `format`, `min`, dll. ketika diisi.

| Rule Key | Contoh Nilai | Penjelasan |
| :--- | :--- | :--- |
| `required` | `true` | Nilai kolom wajib diisi (tidak boleh kosong atau hanya spasi). |
| `type` | `integer` / `float` / `boolean` / `string` | Memastikan tipe data sesuai (alias: `int`, `number`, `bool`, `str`). Nilai `boolean` menerima `true`/`false`/`1`/`0`/`ya`/`tidak`/`yes`/`no`. |
| `min` | `12` | Batas nilai angka minimum (inklusif). |
| `max` | `25` | Batas nilai angka maksimum (inklusif). |
| `min_length` | `2` | Jumlah karakter minimum. |
| `max_length` | `80` | Jumlah karakter maksimum. |
| `format` | `email` / `date` / `url` / `phone` | Cek format umum (`date` wajib `YYYY-MM-DD`, `url` harus `http://` atau `https://`, `phone` mendukung prefix `+` dan digit). |
| `allowed` | `[MLBB, Valorant, Futsal]` | Daftar nilai exact yang diizinkan (case-sensitive). |
| `regex` | `"^BZ-\\d{3}$"` | Nilai harus cocok penuh (`fullmatch`) dengan pola ekspresi reguler. |
| `unique` | `true` | Mendeteksi nilai duplikat di kolom yang sama (tidak membedakan huruf besar/kecil). |

---

## Struktur Proyek

```text
csv-validator-template/
├── .github/workflows/ci.yml        # GitHub Actions CI (Python 3.11, 3.12, 3.13)
├── examples/
│   ├── peserta_turnamen/           # Contoh pendaftaran turnamen + rules.yaml
│   └── penjualan_bazar/            # Contoh penjualan bazar kelas + rules.yaml
├── src/csv_validator/
│   ├── models.py                   # Dataclasses domain & ringkasan laporan
│   ├── config.py                   # Loader & validator file YAML
│   ├── io/csv_reader.py            # Pembaca CSV aman (UTF-8/BOM & trimming)
│   ├── rules/
│   │   ├── base.py                 # Kontrak ValidationRule & RuleContext
│   │   ├── builtin.py              # 10 aturan validasi bawaan
│   │   └── registry.py             # RuleRegistry (extensible)
│   ├── engine.py                   # Orkestrator validasi baris & skema kolom
│   ├── analyzer.py                 # Statistik kosong, unik, numerik & kategori
│   ├── exporters/
│   │   ├── base.py                 # Kontrak ReportExporter
│   │   ├── csv_exporter.py         # Export clean.csv & errors.csv
│   │   ├── json_exporter.py        # Export summary.json
│   │   └── html_exporter.py        # Export report.html (XSS-safe + JS filter)
│   └── cli.py                      # Entrypoint CLI (argparse)
├── tests/                          # Unit & integration tests (pytest)
├── web/                            # Web UI client-side (HTML, CSS & Vanilla JS)
│   ├── index.html                  # Halaman utama workbench
│   ├── styles.css                  # Styling responsif
│   └── js/                         # Modul parser, rules, analyzer, engine, exporters, samples, app
├── main.py                         # Launcher script praktis
├── pyproject.toml                  # Konfigurasi paket, pytest & Ruff
├── requirements.txt                # Dependency runtime (PyYAML)
└── requirements-dev.txt            # Dependency dev (pytest & Ruff)
```

---

## Menambah Aturan Custom Sendiri (`OCP`)

Karena menggunakan arsitektur plugin (`RuleRegistry`), kamu bisa menambahkan aturan baru tanpa mengubah `ValidationEngine`:

```python
from csv_validator.engine import ValidationEngine
from csv_validator.rules.base import RuleContext, ValidationRule
from csv_validator.rules.registry import create_default_registry


class EvenNumberRule(ValidationRule):
    name = "even"

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value != "" and int(value) % 2 != 0:
            return "Angka harus genap."
        return None


registry = create_default_registry()
registry.register("even", lambda _: EvenNumberRule())
engine = ValidationEngine(registry=registry)
```

---

## Penerapan Prinsip SOLID

| Prinsip | Penerapan | File |
| :--- | :--- | :--- |
| **S — Single Responsibility** | Config loader, CSV reader, validation engine, analyzer, setiap rule, setiap exporter, dan CLI masing-masing punya satu tanggung jawab jelas. | `config.py`, `io/csv_reader.py`, `engine.py`, `analyzer.py`, `cli.py` |
| **O — Open/Closed** | Menambah rule baru cukup lewat `RuleRegistry`, dan menambah format laporan baru (misal Markdown/Excel) cukup lewat subclass `ReportExporter` tanpa menyentuh engine/CLI. | `rules/registry.py`, `exporters/base.py` |
| **L — Liskov Substitution** | Semua rule patuh pada kontrak `ValidationRule.check()` dan semua exporter patuh pada `ReportExporter.export()`. | `rules/base.py`, `exporters/base.py` |
| **I — Interface Segregation** | Kontrak kecil dan spesifik: rule hanya mengecek 1 sel, exporter hanya menulis 1 file hasil. | `rules/base.py`, `exporters/base.py` |
| **D — Dependency Inversion** | `ValidationEngine` menerima `RuleRegistry` dan `DatasetAnalyzer` lewat constructor injection sehingga mudah diganti/di-mock saat unit testing. | `engine.py` |

---

## Pemecahan Masalah Umum (FAQ)

- **`File CSV tidak ditemukan`:** cek apakah nilai `file:` di `rules.yaml` sudah benar relatif terhadap **folder tempat file `rules.yaml` berada** (atau pakai flag `--input path/ke/file.csv`).
- **Semua kolom menyatu dalam 1 kolom:** file CSV kemungkinan memakai pemisah `;` (umum dari ekspor Excel Indonesia) — set `delimiter: ";"` di `rules.yaml`.
- **`Gagal membaca encoding 'utf-8-sig'`:** file CSV tersimpan dengan encoding lama (misal `cp1252` / `latin-1`). Ubah `encoding: cp1252` di `rules.yaml` atau simpan ulang file di Excel sebagai *CSV UTF-8*.
- **Muncul error `schema` pada seluruh baris:** pastikan penulisan nama kolom di `rules:` sama persis dengan header baris pertama di file CSV.

---

## Testing & Linting

```bash
pip install -r requirements-dev.txt
ruff check src tests main.py
pytest -v
```

---

## Roadmap Pengerjaan

- [x] **Tahap 1:** Kerangka proyek Python, `pyproject.toml`, lisensi & struktur SOLID
- [x] **Tahap 2:** Model data (`dataclasses`) & YAML config loader
- [x] **Tahap 3:** Engine aturan validasi modular (`ValidationRule`, built-in rules & `RuleRegistry`)
- [x] **Tahap 4:** CSV reader aman (UTF-8/BOM), validation engine & dataset analyzer
- [x] **Tahap 5:** Exporter CSV/JSON/HTML + CLI `main.py`
- [x] **Tahap 6:** Contoh dataset siap pakai, unit/integration test (`pytest`), GitHub Actions CI & README final
- [x] **Tahap 7:** Web UI client-side (HTML, CSS & Vanilla JS) dengan form aturan interaktif & download semua hasil

## Lisensi

Proyek ini menggunakan lisensi [MIT](LICENSE).
