"""Standalone HTML report exporter with visual charts and searchable errors."""

from __future__ import annotations

import html
from pathlib import Path

from csv_validator.exporters.base import ReportExporter
from csv_validator.models import ColumnSummary, ValidationResult


def _render_column_card(summary: ColumnSummary, total_rows: int) -> str:
    col = html.escape(summary.column)
    completeness = round((summary.non_empty_count / total_rows) * 100, 1) if total_rows else 100.0

    details_html = ""
    if summary.numeric is not None:
        details_html = (
            '<div class="stats-grid">'
            f'<div><span>Min</span><strong>{summary.numeric.minimum:g}</strong></div>'
            f'<div><span>Max</span><strong>{summary.numeric.maximum:g}</strong></div>'
            f'<div><span>Rata-rata</span><strong>{summary.numeric.average:.2f}</strong></div>'
            "</div>"
        )
    elif summary.top_values:
        max_count = max(cnt for _, cnt in summary.top_values) or 1
        bars = []
        for value, count in summary.top_values:
            width = round((count / max_count) * 100, 1)
            safe_val = html.escape(value)
            bars.append(
                '<div class="bar-row">'
                f'<span class="bar-label" title="{safe_val}">{safe_val}</span>'
                f'<div class="bar-track"><div class="bar-fill" style="width:{width}%"></div></div>'
                f'<span class="bar-count">{count}</span>'
                "</div>"
            )
        details_html = f'<div class="bars">{"".join(bars)}</div>'

    return (
        '<article class="col-card">'
        f'<div class="col-head"><h3>{col}</h3>'
        f'<span class="chip">{summary.unique_count} unik</span></div>'
        '<div class="progress-meta">'
        f'<span>Terisi: {summary.non_empty_count}/{total_rows} ({completeness}%)</span>'
        f'<span>Kosong: {summary.empty_count}</span></div>'
        f'<div class="progress-track">'
        f'<div class="progress-fill" style="width:{completeness}%"></div></div>'
        f"{details_html}"
        "</article>"
    )


def _render_issue_rows(result: ValidationResult) -> str:
    if not result.issues:
        return (
            '<tr><td colspan="5" class="empty-state">'
            "Semua data valid — tidak ditemukan error!</td></tr>"
        )

    rows = []
    for issue in result.issues:
        search_blob = html.escape(
            f"{issue.row_number} {issue.column} {issue.rule} {issue.value} {issue.message}".lower()
        )
        val_display = html.escape(issue.value) if issue.value != "" else "<em>(kosong)</em>"
        rows.append(
            f'<tr data-search="{search_blob}">'
            f'<td class="mono">{issue.row_number}</td>'
            f"<td><strong>{html.escape(issue.column)}</strong></td>"
            f'<td><span class="rule-badge">{html.escape(issue.rule)}</span></td>'
            f'<td class="mono">{val_display}</td>'
            f"<td>{html.escape(issue.message)}</td>"
            "</tr>"
        )
    return "".join(rows)


class HtmlReportExporter(ReportExporter):
    """Exports a self-contained HTML dashboard with inline SVG/CSS charts and JS filter."""

    filename = "report.html"

    def export(self, result: ValidationResult, output_dir: Path) -> Path:
        output_dir.mkdir(parents=True, exist_ok=True)
        destination = output_dir / self.filename

        title = html.escape(result.title)
        source_file = html.escape(result.source_file)
        generated_at = html.escape(result.generated_at)
        column_cards = "".join(
            _render_column_card(summary, result.total_rows)
            for summary in result.column_summaries
        )
        issue_rows = _render_issue_rows(result)
        rate = result.valid_rate

        html_doc = f"""<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
:root {{
  --bg: #0b1120; --surface: #111827; --border: #1f2937;
  --text: #f1f5f9; --muted: #94a3b8;
  --ok: #10b981; --bad: #f43f5e; --warn: #f59e0b; --accent: #38bdf8;
}}
* {{ box-sizing: border-box; }}
body {{
  margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
  background: var(--bg); color: var(--text); line-height: 1.5; padding: 2rem 1rem;
}}
.container {{ max-width: 1120px; margin: 0 auto; }}
header {{ margin-bottom: 1.75rem; }}
h1 {{ margin: 0 0 .35rem; font-size: clamp(1.5rem, 3vw, 2.2rem); letter-spacing: -.02em; }}
.subtitle {{ color: var(--muted); font-size: .92rem; margin: 0; }}
.kpi-grid {{
  display: grid; gap: 1rem; margin-bottom: 1.5rem;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
}}
.kpi {{
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 14px; padding: 1.1rem 1.25rem;
}}
.kpi span {{
  display: block; font-size: .78rem; text-transform: uppercase;
  color: var(--muted); letter-spacing: .05em;
}}
.kpi strong {{ font-size: 1.9rem; display: block; margin-top: .25rem; }}
.kpi.ok strong {{ color: var(--ok); }}
.kpi.bad strong {{ color: var(--bad); }}
.kpi.warn strong {{ color: var(--warn); }}
.quality-bar {{
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 14px; padding: 1rem 1.25rem; margin-bottom: 2rem;
}}
.quality-track {{
  height: 12px; background: #334155; border-radius: 99px;
  overflow: hidden; margin-top: .6rem;
}}
.quality-fill {{ height: 100%; background: linear-gradient(90deg, var(--ok), var(--accent)); }}
section h2 {{ font-size: 1.1rem; margin: 0 0 1rem; }}
.col-grid {{
  display: grid; gap: 1rem; margin-bottom: 2.25rem;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
}}
.col-card {{
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 14px; padding: 1rem 1.1rem;
}}
.col-head {{ display: flex; justify-content: space-between; align-items: center; gap: .5rem; }}
.col-head h3 {{ margin: 0; font-size: 1rem; }}
.chip {{
  font-size: .72rem; padding: .15rem .55rem; border-radius: 99px;
  background: #1e293b; color: var(--accent); font-weight: 600;
}}
.progress-meta {{
  display: flex; justify-content: space-between; font-size: .78rem;
  color: var(--muted); margin: .7rem 0 .3rem;
}}
.progress-track {{ height: 6px; background: #1e293b; border-radius: 99px; overflow: hidden; }}
.progress-fill {{ height: 100%; background: var(--ok); }}
.stats-grid {{
  display: grid; grid-template-columns: repeat(3, 1fr); gap: .5rem;
  margin-top: .85rem; text-align: center;
}}
.stats-grid div {{ background: #0f172a; border-radius: 8px; padding: .45rem; }}
.stats-grid span {{ display: block; font-size: .7rem; color: var(--muted); }}
.stats-grid strong {{ font-size: .95rem; }}
.bars {{ margin-top: .85rem; display: flex; flex-direction: column; gap: .4rem; }}
.bar-row {{
  display: grid; grid-template-columns: 95px 1fr 30px;
  align-items: center; gap: .45rem; font-size: .76rem;
}}
.bar-label {{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #cbd5e1; }}
.bar-track {{ height: 7px; background: #1e293b; border-radius: 99px; overflow: hidden; }}
.bar-fill {{ height: 100%; background: var(--accent); }}
.bar-count {{ text-align: right; color: var(--muted); font-variant-numeric: tabular-nums; }}
.table-panel {{
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 14px; overflow: hidden;
}}
.table-toolbar {{
  padding: 1rem 1.25rem; border-bottom: 1px solid var(--border);
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: .75rem; align-items: center;
}}
#error-search {{
  background: #0b1120; border: 1px solid #334155; color: var(--text);
  border-radius: 8px; padding: .45rem .75rem; font-size: .88rem; min-width: 240px;
}}
.table-wrap {{ overflow-x: auto; }}
table {{ width: 100%; border-collapse: collapse; font-size: .86rem; }}
th, td {{ text-align: left; padding: .7rem 1rem; border-bottom: 1px solid var(--border); }}
th {{
  font-size: .75rem; text-transform: uppercase; letter-spacing: .04em;
  color: var(--muted); background: #0f172a;
}}
.mono {{ font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: .82rem; }}
.rule-badge {{
  display: inline-block; padding: .12rem .5rem; border-radius: 6px;
  background: rgba(244, 63, 94, .14); color: #fda4af; font-weight: 600; font-size: .75rem;
}}
.empty-state {{ text-align: center; padding: 2rem; color: var(--ok); font-weight: 600; }}
footer {{ margin-top: 2rem; text-align: center; color: var(--muted); font-size: .78rem; }}
</style>
</head>
<body>
<div class="container">
  <header>
    <h1>{title}</h1>
    <p class="subtitle">Sumber: <strong>{source_file}</strong> &middot; Dibuat: {generated_at}</p>
  </header>

  <div class="kpi-grid">
    <div class="kpi"><span>Total Baris</span><strong>{result.total_rows}</strong></div>
    <div class="kpi ok"><span>Baris Valid</span><strong>{result.valid_count}</strong></div>
    <div class="kpi bad"><span>Baris Bermasalah</span><strong>{result.invalid_count}</strong></div>
    <div class="kpi warn"><span>Total Error Sel</span><strong>{result.error_count}</strong></div>
  </div>

  <div class="quality-bar">
    <div style="display:flex;justify-content:space-between;font-size:.9rem;">
      <span>Tingkat Kelolosan Validasi</span>
      <strong>{rate}%</strong>
    </div>
    <div class="quality-track"><div class="quality-fill" style="width:{rate}%"></div></div>
  </div>

  <section>
    <h2>Ringkasan per Kolom</h2>
    <div class="col-grid">{column_cards}</div>
  </section>

  <section class="table-panel">
    <div class="table-toolbar">
      <h2 style="margin:0;">Daftar Error ({result.error_count})</h2>
      <input id="error-search" type="search" placeholder="Cari baris, kolom, aturan, atau pesan...">
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr><th>Baris</th><th>Kolom</th><th>Aturan</th><th>Nilai</th><th>Keterangan</th></tr>
        </thead>
        <tbody id="error-tbody">{issue_rows}</tbody>
      </table>
    </div>
  </section>

  <footer>Generated by CSV Validator &amp; Auto-Report Template (Python + SOLID)</footer>
</div>
<script>
const searchInput = document.getElementById('error-search');
const rows = Array.from(document.querySelectorAll('#error-tbody tr[data-search]'));
searchInput?.addEventListener('input', () => {{
  const q = searchInput.value.trim().toLowerCase();
  rows.forEach((row) => {{
    row.style.display = !q || row.dataset.search.includes(q) ? '' : 'none';
  }});
}});
</script>
</body>
</html>
"""
        destination.write_text(html_doc, encoding="utf-8")
        return destination
