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
                ? '<tr><td colspan="5" class="empty-state">Semua data valid — tidak ditemukan error!</td></tr>'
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
:root{--bg:#f8fafc;--surface:#ffffff;--border:#e2e8f0;--ink:#0f172a;--muted:#475569;--ok:#0f766e;--bad:#be123c;--warn:#b45309;}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:var(--bg);color:var(--ink);line-height:1.5;padding:2rem 1rem}
.container{max-width:1080px;margin:0 auto}header{margin-bottom:1.5rem}h1{margin:0 0 .25rem;font-size:1.75rem;letter-spacing:-.02em}
.subtitle{margin:0;color:var(--muted);font-size:.9rem}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.75rem;margin-bottom:1.25rem}
.kpi{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:.9rem 1.1rem}
.kpi span{display:block;font-size:.78rem;color:var(--muted)}.kpi strong{font-size:1.7rem;font-variant-numeric:tabular-nums}
.kpi.ok strong{color:var(--ok)}.kpi.bad strong{color:var(--bad)}.kpi.warn strong{color:var(--warn)}
.bar-box{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:.9rem 1.1rem;margin-bottom:1.75rem}
.track{height:10px;background:#e2e8f0;border-radius:99px;overflow:hidden;margin-top:.5rem}.fill{height:100%;background:var(--ok)}
.col-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:.85rem;margin-bottom:2rem}
.col-card{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:1rem}
.col-head{display:flex;justify-content:space-between;align-items:center;gap:.5rem}.col-head h3{margin:0;font-size:.98rem}
.chip{font-size:.72rem;background:#f1f5f9;color:var(--muted);padding:.12rem .5rem;border-radius:99px;font-weight:600}
.progress-meta{display:flex;justify-content:space-between;font-size:.78rem;color:var(--muted);margin:.6rem 0 .3rem}
.progress-track{height:6px;background:#e2e8f0;border-radius:99px;overflow:hidden}.progress-fill{height:100%;background:var(--ok)}
.stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;margin-top:.75rem;text-align:center}
.stats-grid div{background:#f8fafc;border:1px solid var(--border);border-radius:6px;padding:.4rem}
.stats-grid span{display:block;font-size:.7rem;color:var(--muted)}.stats-grid strong{font-size:.9rem;font-variant-numeric:tabular-nums}
.bars{margin-top:.75rem;display:flex;flex-direction:column;gap:.35rem}
.bar-row{display:grid;grid-template-columns:90px 1fr 28px;align-items:center;gap:.4rem;font-size:.76rem}
.bar-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bar-track{height:7px;background:#e2e8f0;border-radius:99px;overflow:hidden}
.bar-fill{height:100%;background:var(--ok)}.bar-count{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}
.table-panel{background:var(--surface);border:1px solid var(--border);border-radius:10px;overflow:hidden}
.toolbar{padding:.9rem 1.1rem;border-bottom:1px solid var(--border);display:flex;flex-wrap:wrap;justify-content:space-between;gap:.75rem;align-items:center}
#search{border:1px solid #cbd5e1;border-radius:6px;padding:.4rem .65rem;font-size:.86rem;min-width:240px}
.wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:.86rem}
th,td{text-align:left;padding:.65rem .9rem;border-bottom:1px solid var(--border)}
th{font-size:.75rem;color:var(--muted);background:#f1f5f9;font-weight:600}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.82rem}
.rule-badge{display:inline-block;padding:.1rem .45rem;border-radius:5px;background:#fff1f2;color:var(--bad);border:1px solid #fecdd3;font-size:.74rem;font-weight:600}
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
