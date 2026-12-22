# CSV Validator & Auto-Report Template

Template Python ringan untuk **memvalidasi file CSV yang berantakan** berdasarkan aturan sederhana di `rules.yaml`, lalu otomatis menghasilkan:
- `clean.csv` (hanya baris data yang valid)
- `errors.csv` (daftar error lengkap dengan nomor baris, kolom, nilai, dan alasan)
- `summary.json` (ringkasan terstruktur siap integrasi)
- `report.html` (laporan visual dengan grafik ringkasan & tabel error interaktif yang bisa dicari)

Dibangun dengan prinsip **SOLID** dan tanpa dependensi berat (`PyYAML` + standard library Python).

## Roadmap Pengerjaan

- [x] **Tahap 1:** Kerangka proyek Python, `pyproject.toml`, lisensi & struktur SOLID
- [x] **Tahap 2:** Model data (`dataclasses`) & YAML config loader
- [x] **Tahap 3:** Engine aturan validasi modular (`ValidationRule`, built-in rules & `RuleRegistry`)
- [x] **Tahap 4:** CSV reader aman (UTF-8/BOM), validation engine & dataset analyzer
- [ ] **Tahap 5:** Exporter CSV/JSON/HTML + CLI `main.py`
- [ ] **Tahap 6:** Contoh dataset siap pakai, unit/integration test (`pytest`), GitHub Actions CI & README final
