# Anti-Slop Audit 001 Follow-up — CSV Validator Web UI

- **Tanggal:** 2026-12-22
- **Acuan:** `anti-slop/audit-001-2026-12-22.md`
- **Keputusan pengguna:** Perbaiki **semua** (1-13) + hapus logo website.

## Status Perbaikan per Temuan

1. **[FIXED] `R-02` (em dash):** Seluruh karakter em dash dihapus dari `web/index.html`, `web/js/app.js`, `web/js/engine.js`, dan `web/js/exporters.js` (terverifikasi 0 match via `Select-String`).
2. **[FIXED] `R-03` (tap target):** Seluruh tombol, input, select, tab, dan link footer memiliki `min-height: 44px`; checkbox dibungkus `<label>` dengan area klik minimal `44px`. Pada `<=640px`, header tidak lagi sticky (`position: static`) agar tidak memakan layar ponsel, dan horizontal overflow di `390x844` diperbaiki (`min-width: 0`, `white-space: normal`).
3. **[FIXED] `R-25` (kontras WCAG):** Palet diperbarui ke **Cool Mineral Ledger** (`#eef1f3` / `#e0e6ea` / `#ffffff` / `#16191d` / `#0d5c4b`) dan seluruh pasangan teks, status gelap, serta border kontrol (`#5f666d`) lolos WCAG AA via `contrast-check.py` (nilai terendah `4.62:1` pada `#5f666d` di atas `#e0e6ea`).
4. **[FIXED] `R-27` (loading & inline error):** Ditambahkan status loading teks (`Memuat dan membaca isi file CSV...`) selama `FileReader` aktif, dan input `Regex` melakukan validasi langsung saat diketik (`aria-invalid="true"` + `aria-describedby` menunjuk pesan error inline).
5. **[FIXED] `R-37` (`DESIGN.md`):** Dibuat `DESIGN.md` di root repository berisi Design Read, dials (`ENERGY 2 / RHYTHM 2 / MOTION 1`), token palet terverifikasi, tipografi, radius, dan alasan keputusan (`R-31`).
6. **[FIXED] `R-39` & `R-32` (aksesibilitas & semantik):** Dropzone diubah menjadi `<label for="csv-file-input">` native (bukan `<div role="button">`), ditambahkan `skip-link` ke `#main-content`, `<label>` eksplisit pada `#error-search` dan `#error-rule-filter`, `cursor: pointer` terpusat di base layer, state `:active`, `@media (prefers-reduced-motion: reduce)`, dan navigasi keyboard `ArrowLeft`/`ArrowRight`/`Home`/`End` pada `tablist`.
7. **[FIXED] `R-04` (ikon & logo):** Logo ikon website dihapus total sesuai permintaan pengguna (header hanya menampilkan wordmark teks `CSV Validator`). Ikon starburst generik dan pengulangan ikon download dihapus; hanya tersisa 1 ikon upload geometris di dropzone.
8. **[FIXED] `R-06` (tipografi):** Dipakai `IBM Plex Sans` dan `IBM Plex Mono` (dengan fallback sistem dan `tabular-nums`) sesuai karakter inspeksi tabel/ledger teknis.
9. **[FIXED] `R-10` (glassmorphism):** `backdrop-filter: blur` dihapus dari `.topbar`; diganti latar solid `--paper` dengan border tinta bawah tegas.
10. **[FIXED] `R-12` & `R-14` (nested boxes & shadow):** Rule builder diubah menjadi ledger terbuka dengan garis horizontal tunggal (menghapus 3 lapis kotak bersarang dan shadow kartu default).
11. **[FIXED] `R-20` & `R-31` (identitas visual):** Ditambahkan motif huruf kolom spreadsheet (`A`, `B`, `C`, ...) serta masthead hasil validasi berwarna tinta gelap `#16191d` dengan penekanan kuat pada angka kelolosan (%).
12. **[FIXED] `R-11` (border radius):** Token radius disederhanakan menjadi 3 nilai (`--radius-sm: 4px`, `--radius-md: 8px`, `--radius-pill: 999px` khusus progress bar).
13. **[FIXED] `R-05` (ritme layout):** Komposisi dibuat bervariasi: topbar solid tipis, intake asimetris 2 kolom di desktop (collapse bertahap di `<=1024px` dan `<=640px`), ledger aturan terbuka, masthead hasil gelap kontras tinggi, lalu sheet tab putih penuh.
