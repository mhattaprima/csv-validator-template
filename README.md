# CSV Validator & Auto-Report Template

Template Python ringan untuk **memvalidasi file CSV yang berantakan** cukup dengan mengubah 1 file `rules.yaml`, lalu otomatis menghasilkan data bersih dan laporan visual siap pakai.

Dirancang sebagai **GitHub Template Repository** (klik tombol hijau **Use this template**) dengan arsitektur **SOLID** dan dependensi minimal (`PyYAML` + Python standard library).

![CI](https://github.com/mhattaprima/csv-validator-template/actions/workflows/ci.yml/badge.svg)
![Python](https://img.shields.io/badge/Python-3.10%2B-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## Output yang Dihasilkan Otomatis

Setiap kali dijalankan, tool ini membuat 4 file di folder `output/`:
1. **`clean.csv`** — hanya baris data yang lolos semua aturan validasi.
2. **`errors.csv`** — daftar error lengkap (`row_number`, `column`, `rule`, `value`, `message`).
3. **`summary.json`** — ringkasan kualitas data terstruktur (siap dipakai script lain/API).
4. **`report.html`** — dashboard laporan standalone (KPI, progress bar kelolosan, statistik numerik min/max/avg, grafik distribusi kategori, dan **pencarian error langsung pakai JS**).

## Quickstart (2 Langkah)

```bash
# 1. Install dependency (disarankan pakai virtualenv)
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

# 2. Jalankan dengan contoh dataset bawaan
python main.py --config examples/peserta_turnamen/rules.yaml
python main.py --config examples/penjualan_bazar/rules.yaml
```

Buka `output/peserta_turnamen/report.html` di browser untuk melihat laporan visualnya!

### Opsi CLI Tambahan

```bash
# Ganti file CSV atau folder output tanpa mengedit YAML
python main.py --config examples/peserta_turnamen/rules.yaml --input data_baru.csv --output-dir hasil/

# Mode CI: keluar dengan kode 2 jika ditemukan minimal 1 error validasi
python main.py --config examples/peserta_turnamen/rules.yaml --strict
```

## Contoh `rules.yaml`

```yaml
title: Laporan Validasi Pendaftaran Turnamen
file: peserta.csv
output_dir: output/peserta_turnamen
delimiter: ","
encoding: utf-8-sig
strict_columns: false

rules:
  nama:
    required: true
    min_length: 2
  email:
    required: true
    format: email
    unique: true
  umur:
    type: integer
    min: 12
    max: 25
  kategori:
    allowed: [MLBB, Valorant, Futsal, Badminton]
  tanggal_daftar:
    format: date
```

## Daftar Aturan Bawaan

| Rule Key | Contoh Nilai | Fungsi |
| :--- | :--- | :--- |
| `required` | `true` | Kolom tidak boleh kosong |
| `type` | `integer`, `float`, `boolean`, `string` | Validasi tipe data |
| `min` / `max` | `12` / `25` | Batas nilai numerik |
| `min_length` / `max_length` | `2` / `80` | Batas panjang karakter |
| `format` | `email`, `date`, `url`, `phone` | Validasi format umum (`date` = `YYYY-MM-DD`) |
| `allowed` | `[MLBB, Valorant, Futsal]` | Daftar nilai yang diizinkan |
| `regex` | `"^BZ-\\d{3}$"` | Cocokkan pola regex (fullmatch) |
| `unique` | `true` | Deteksi nilai duplikat (case-insensitive) |

## Menambah Aturan Custom Sendiri (`OCP`)

Cukup buat subclass `ValidationRule` lalu daftarkan ke `RuleRegistry` tanpa mengubah `ValidationEngine`:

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

## Penerapan Prinsip SOLID

| Prinsip | Penerapan | File |
| :--- | :--- | :--- |
| **S — Single Responsibility** | Config loader, CSV reader, validation engine, analyzer, masing-masing rule, exporter, dan CLI dipisah jelas. | `config.py`, `io/csv_reader.py`, `engine.py`, `analyzer.py`, `cli.py` |
| **O — Open/Closed** | Tambah rule baru lewat `RuleRegistry` atau format output baru (PDF/Excel/Markdown) lewat `ReportExporter` tanpa mengubah engine/CLI. | `rules/registry.py`, `exporters/base.py` |
| **L — Liskov Substitution** | Semua rule patuh pada kontrak `ValidationRule.check()` dan semua exporter patuh pada `ReportExporter.export()`. | `rules/base.py`, `exporters/base.py` |
| **I — Interface Segregation** | Kontrak kecil dan spesifik: rule hanya menangani validasi satu sel, exporter hanya menulis satu artifact. | `rules/base.py`, `exporters/base.py` |
| **D — Dependency Inversion** | `ValidationEngine` menerima `RuleRegistry` & `DatasetAnalyzer` melalui constructor injection sehingga mudah di-mock saat testing. | `engine.py` |

## Testing & Linting

```bash
pip install -r requirements-dev.txt
ruff check src tests main.py
pytest -v
```

## Roadmap Pengerjaan

- [x] **Tahap 1:** Kerangka proyek Python, `pyproject.toml`, lisensi & struktur SOLID
- [x] **Tahap 2:** Model data (`dataclasses`) & YAML config loader
- [x] **Tahap 3:** Engine aturan validasi modular (`ValidationRule`, built-in rules & `RuleRegistry`)
- [x] **Tahap 4:** CSV reader aman (UTF-8/BOM), validation engine & dataset analyzer
- [x] **Tahap 5:** Exporter CSV/JSON/HTML + CLI `main.py`
- [x] **Tahap 6:** Contoh dataset siap pakai, unit/integration test (`pytest`), GitHub Actions CI & README final

## Lisensi

Proyek ini menggunakan lisensi [MIT](LICENSE).
