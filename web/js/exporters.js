(function (root) {
    'use strict';

    const ns = (root.CsvValidator = root.CsvValidator || {});

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeCsvCell(value, delimiter) {
        const text = String(value ?? '');
        if (
            text.includes('"') ||
            text.includes('\n') ||
            text.includes('\r') ||
            text.includes(delimiter)
        ) {
            return `"${text.replace(/"/g, '""')}"`;
        }
        return text;
    }

    function toCleanCsv(result, delimiter = ',') {
        const lines = [result.headers.map((h) => escapeCsvCell(h, delimiter)).join(delimiter)];
        for (const row of result.valid_rows) {
            lines.push(result.headers.map((h) => escapeCsvCell(row[h] ?? '', delimiter)).join(delimiter));
        }
        return lines.join('\r\n') + '\r\n';
    }

    function toErrorsCsv(result, delimiter = ',') {
        const headers = ['row_number', 'column', 'rule', 'value', 'message'];
        const lines = [headers.join(delimiter)];
        for (const issue of result.issues) {
            lines.push(headers.map((k) => escapeCsvCell(issue[k] ?? '', delimiter)).join(delimiter));
        }
        return lines.join('\r\n') + '\r\n';
    }

    function toSummaryJson(result) {
        const payload = {
            title: result.title,
            source_file: result.source_file,
            generated_at: result.generated_at,
            total_rows: result.total_rows,
            valid_rows: result.valid_count,
            invalid_rows: result.invalid_count,
            total_issues: result.error_count,
            valid_rate_percent: result.valid_rate_percent,
            columns: result.columns,
            issues: result.issues,
        };
        return JSON.stringify(payload, null, 2) + '\n';
    }

    function yamlQuote(str) {
        const escaped = String(str).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        return `"${escaped}"`;
    }

    function toRulesYaml(config) {
        const lines = [
            `title: ${yamlQuote(config.title || 'Laporan Validasi CSV')}`,
            `file: ${config.source_file || 'data.csv'}`,
            'output_dir: output',
            `delimiter: ${yamlQuote(config.delimiter || ',')}`,
            `encoding: ${config.encoding || 'utf-8-sig'}`,
            `strict_columns: ${config.strict_columns ? 'true' : 'false'}`,
            '',
            'rules:',
        ];

        const entries = Object.entries(config.rules || {});
        if (entries.length === 0) {
            lines.push('  # Belum ada kolom beraturan');
        } else {
            for (const [col, constraints] of entries) {
                if (Object.keys(constraints).length === 0) continue;
                const safeCol = /^[a-zA-Z0-9_-]+$/.test(col) ? col : yamlQuote(col);
                lines.push(`  ${safeCol}:`);
                for (const [key, val] of Object.entries(constraints)) {
                    if (Array.isArray(val)) {
                        lines.push(`    ${key}:`);
                        for (const item of val) {
                            lines.push(`      - ${yamlQuote(item)}`);
                        }
                    } else if (key === 'regex' || (key === 'type' && typeof val === 'string')) {
                        lines.push(`    ${key}: ${key === 'regex' ? yamlQuote(val) : val}`);
                    } else if (typeof val === 'boolean') {
                        lines.push(`    ${key}: ${val ? 'true' : 'false'}`);
                    } else {
                        lines.push(`    ${key}: ${val}`);
                    }
                }
            }
        }

        return lines.join('\n') + '\n';
    }

    function toHtmlReport(result) {
        const title = escapeHtml(result.title);
        const source = escapeHtml(result.source_file);
        const generated = escapeHtml(result.generated_at);
        const total = result.total_rows;
        const rate = result.valid_rate_percent;

        const columnCards = result.columns
            .map((summary) => {
                const completeness =
                    total === 0 ? 100 : Math.round((summary.non_empty_count / total) * 1000) / 10;
                let details = '';
                if (summary.numeric) {
                    details =
                        '<div class="stats-grid">' +
                        `<div><span>Min</span><strong>${summary.numeric.min}</strong></div>` +
                        `<div><span>Max</span><strong>${summary.numeric.max}</strong></div>` +
                        `<div><span>Rata-rata</span><strong>${summary.numeric.avg.toFixed(2)}</strong></div>` +
                        '</div>';
                } else if (summary.top_values.length > 0) {
                    const maxCount = Math.max(...summary.top_values.map((t) => t.count), 1);
                    const bars = summary.top_values
                        .map((item) => {
                            const width = Math.round((item.count / maxCount) * 1000) / 10;
                            const val = escapeHtml(item.value);
                            return (
                                '<div class="bar-row">' +
                                `<span class="bar-label" title="${val}">${val}</span>` +
                                `<div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>` +
                                `<span class="bar-count">${item.count}</span>` +
                                '</div>'
                            );
                        })
                        .join('');
                    details = `<div class="bars">${bars}</div>`;
                }

                return (
                    '<article class="col-card">' +
                    `<div class="col-head"><h3>${escapeHtml(summary.column)}</h3>` +
                    `<span class="chip">${summary.unique_count} unik</span></div>` +
                    `<div class="progress-meta"><span>Terisi: ${summary.non_empty_count}/${total} (${completeness}%)</span>` +
                    `<span>Kosong: ${summary.empty_count}</span></div>` +
                    `<div class="progress-track"><div class="progress-fill" style="width:${completeness}%"></div></div>` +
                    details +
                    '</article>'
                );
            })
            .join('');

        const issueRows =
            result.issues.length === 0
                ? '<tr><td colspan="5" class="empty-state">Semua data valid, tidak ditemukan error.</td></tr>'
                : result.issues
                      .map((issue) => {
                          const blob = escapeHtml(
                              `${issue.row_number} ${issue.column} ${issue.rule} ${issue.value} ${issue.message}`.toLowerCase()
                          );
                          const valDisplay =
                              issue.value === '' ? '<em>(kosong)</em>' : escapeHtml(issue.value);
                          return (
                              `<tr data-search="${blob}">` +
                              `<td class="mono">${issue.row_number}</td>` +
                              `<td><strong>${escapeHtml(issue.column)}</strong></td>` +
                              `<td><span class="rule-badge">${escapeHtml(issue.rule)}</span></td>` +
                              `<td class="mono">${valDisplay}</td>` +
                              `<td>${escapeHtml(issue.message)}</td>` +
                              '</tr>'
                          );
                      })
                      .join('');

        return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
:root{--bg:#eef1f3;--surface:#ffffff;--ledger:#e0e6ea;--border:#5f666d;--hairline:#c4ccd2;--ink:#16191d;--muted:#3f444b;--ok:#0d5c4b;--bad:#a61b2b;--warn:#92400e;}
*{box-sizing:border-box}body{margin:0;font-family:'IBM Plex Sans',system-ui,-apple-system,'Segoe UI',sans-serif;background:var(--bg);color:var(--ink);line-height:1.5;padding:2rem 1rem}
.container{max-width:1080px;margin:0 auto}header{margin-bottom:1.5rem}h1{margin:0 0 .25rem;font-size:1.75rem;letter-spacing:-.02em}
.subtitle{margin:0;color:var(--muted);font-size:.9rem;font-family:'IBM Plex Mono',ui-monospace,monospace}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.75rem;margin-bottom:1.25rem;background:var(--ink);color:#faf8f4;border-radius:8px;padding:1.1rem 1.25rem}
.kpi span{display:block;font-size:.78rem;color:#d1cfc9}.kpi strong{font-size:1.7rem;font-variant-numeric:tabular-nums}
.kpi.ok strong{color:#6ee7b7}.kpi.bad strong{color:#fda4af}.kpi.warn strong{color:#fcd34d}
.bar-box{background:var(--surface);border:1px solid var(--border);border-radius:8px;padding:.9rem 1.1rem;margin-bottom:1.75rem}
.track{height:10px;background:var(--ledger);border-radius:999px;overflow:hidden;margin-top:.5rem}.fill{height:100%;background:var(--ok)}
.col-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:.85rem;margin-bottom:2rem}
.col-card{background:var(--surface);border:1px solid var(--hairline);border-radius:4px;padding:1rem}
.col-head{display:flex;justify-content:space-between;align-items:center;gap:.5rem}.col-head h3{margin:0;font-size:.98rem}
.chip{font-size:.72rem;background:var(--ledger);color:var(--ink);border:1px solid var(--hairline);padding:.12rem .5rem;border-radius:4px;font-weight:600;font-family:'IBM Plex Mono',ui-monospace,monospace}
.progress-meta{display:flex;justify-content:space-between;font-size:.78rem;color:var(--muted);margin:.6rem 0 .3rem;font-variant-numeric:tabular-nums}
.progress-track{height:6px;background:var(--ledger);border-radius:999px;overflow:hidden}.progress-fill{height:100%;background:var(--ok)}
.stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;margin-top:.75rem;text-align:center}
.stats-grid div{background:var(--bg);border:1px solid var(--hairline);border-radius:4px;padding:.4rem}
.stats-grid span{display:block;font-size:.7rem;color:var(--muted)}.stats-grid strong{font-size:.9rem;font-variant-numeric:tabular-nums;font-family:'IBM Plex Mono',ui-monospace,monospace}
.bars{margin-top:.75rem;display:flex;flex-direction:column;gap:.35rem}
.bar-row{display:grid;grid-template-columns:90px 1fr 28px;align-items:center;gap:.4rem;font-size:.76rem}
.bar-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bar-track{height:7px;background:var(--ledger);border-radius:999px;overflow:hidden}
.bar-fill{height:100%;background:var(--ok)}.bar-count{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums;font-family:'IBM Plex Mono',ui-monospace,monospace}
.table-panel{background:var(--surface);border:1px solid var(--border);border-radius:8px;overflow:hidden}
.toolbar{padding:.9rem 1.1rem;border-bottom:1px solid var(--border);background:var(--ledger);display:flex;flex-wrap:wrap;justify-content:space-between;gap:.75rem;align-items:center}
#search{border:1px solid var(--border);border-radius:4px;padding:.45rem .7rem;font-size:.86rem;min-width:240px;background:var(--surface);color:var(--ink)}
.wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:.86rem}
th,td{text-align:left;padding:.7rem .9rem;border-bottom:1px solid var(--hairline)}
th{font-size:.75rem;color:var(--ink);background:var(--ledger);font-weight:700}
.mono{font-family:'IBM Plex Mono',ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.82rem;font-variant-numeric:tabular-nums}
.rule-badge{display:inline-block;padding:.1rem .45rem;border-radius:4px;background:#fdf2f2;color:var(--bad);border:1px solid var(--bad);font-size:.74rem;font-weight:600;font-family:'IBM Plex Mono',ui-monospace,monospace}
.empty-state{text-align:center;padding:2rem;color:var(--ok);font-weight:600}
footer{margin-top:2rem;text-align:center;color:var(--muted);font-size:.78rem}
</style>
</head>
<body>
<div class="container">
  <header><h1>${title}</h1><p class="subtitle">Sumber: <strong>${source}</strong> &middot; Dibuat: ${generated}</p></header>
  <div class="kpis">
    <div class="kpi"><span>Total Baris</span><strong>${total}</strong></div>
    <div class="kpi ok"><span>Baris Valid</span><strong>${result.valid_count}</strong></div>
    <div class="kpi bad"><span>Baris Bermasalah</span><strong>${result.invalid_count}</strong></div>
    <div class="kpi warn"><span>Total Error Sel</span><strong>${result.error_count}</strong></div>
  </div>
  <div class="bar-box"><div style="display:flex;justify-content:space-between;font-size:.88rem"><span>Tingkat Kelolosan Validasi</span><strong>${rate}%</strong></div><div class="track"><div class="fill" style="width:${rate}%"></div></div></div>
  <h2 style="font-size:1.05rem;margin:0 0 .75rem">Ringkasan per Kolom</h2>
  <div class="col-grid">${columnCards}</div>
  <div class="table-panel">
    <div class="toolbar"><h2 style="font-size:1rem;margin:0">Daftar Error (${result.error_count})</h2><input id="search" type="search" placeholder="Cari baris, kolom, atau pesan..."></div>
    <div class="wrap"><table><thead><tr><th>Baris</th><th>Kolom</th><th>Aturan</th><th>Nilai</th><th>Keterangan</th></tr></thead><tbody id="tbody">${issueRows}</tbody></table></div>
  </div>
  <footer>Generated by CSV Validator &amp; Auto-Report Template</footer>
</div>
<script>
const input=document.getElementById('search');
const rows=Array.from(document.querySelectorAll('#tbody tr[data-search]'));
input?.addEventListener('input',()=>{const q=input.value.trim().toLowerCase();rows.forEach(r=>{r.style.display=!q||r.dataset.search.includes(q)?'':'none';});});
</script>
</body>
</html>`;
    }

    function downloadTextFile(filename, content, mimeType) {
        const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    ns.exporters = {
        escapeHtml,
        toCleanCsv,
        toErrorsCsv,
        toSummaryJson,
        toRulesYaml,
        toHtmlReport,
        downloadTextFile,
    };
})(typeof window !== 'undefined' ? window : globalThis);
