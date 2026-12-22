(function () {
    'use strict';

    const { parser, rules, engine, exporters, samples } = window.CsvValidator;

    const state = {
        rawFile: null,
        rawText: '',
        sourceFile: '',
        headers: [],
        rows: [],
        detectedDelimiter: ',',
        columnRules: {},
        expandedColumns: new Set(),
        lastConfig: null,
        lastResult: null,
    };

    const el = {
        alert: document.getElementById('alert-banner'),
        dropzone: document.getElementById('dropzone'),
        fileInput: document.getElementById('csv-file-input'),
        dropPrimary: document.getElementById('drop-primary'),
        dropSecondary: document.getElementById('drop-secondary'),
        fileMeta: document.getElementById('file-meta'),
        resetBtn: document.getElementById('reset-btn'),
        settingTitle: document.getElementById('setting-title'),
        settingDelimiter: document.getElementById('setting-delimiter'),
        settingEncoding: document.getElementById('setting-encoding'),
        settingStrict: document.getElementById('setting-strict'),
        rulesSection: document.getElementById('rules-section'),
        rulesList: document.getElementById('rules-list'),
        rulesSummary: document.getElementById('rules-summary'),
        autodetectBtn: document.getElementById('autodetect-btn'),
        clearRulesBtn: document.getElementById('clear-rules-btn'),
        validateBtn: document.getElementById('validate-btn'),
        resultsSection: document.getElementById('results-section'),
        resultsSubtitle: document.getElementById('results-subtitle'),
        metricTotal: document.getElementById('metric-total'),
        metricValid: document.getElementById('metric-valid'),
        metricInvalid: document.getElementById('metric-invalid'),
        metricErrors: document.getElementById('metric-errors'),
        metricRate: document.getElementById('metric-rate'),
        metricRateBar: document.getElementById('metric-rate-bar'),
        dlCleanCount: document.getElementById('dl-clean-count'),
        dlErrorsCount: document.getElementById('dl-errors-count'),
        tabErrorsCount: document.getElementById('tab-errors-count'),
        tabCleanCount: document.getElementById('tab-clean-count'),
        errorSearch: document.getElementById('error-search'),
        errorRuleFilter: document.getElementById('error-rule-filter'),
        errorsTbody: document.getElementById('errors-tbody'),
        cleanNote: document.getElementById('clean-note'),
        cleanThead: document.getElementById('clean-thead'),
        cleanTbody: document.getElementById('clean-tbody'),
        summaryGrid: document.getElementById('summary-grid'),
        yamlPreview: document.getElementById('yaml-preview'),
        copyYamlBtn: document.getElementById('copy-yaml-btn'),
        toast: document.getElementById('toast'),
    };

    let toastTimer = null;
    function showToast(message) {
        el.toast.textContent = message;
        el.toast.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 2400);
    }

    function showError(message) {
        el.alert.textContent = message;
        el.alert.classList.remove('hidden');
    }

    function clearError() {
        el.alert.textContent = '';
        el.alert.classList.add('hidden');
    }

    function delimiterLabel(delim) {
        if (delim === ',') return 'koma (,)';
        if (delim === ';') return 'titik koma (;)';
        if (delim === '\t') return 'tab';
        if (delim === '|') return 'pipa (|)';
        return delim;
    }

    function buildEffectiveConfig() {
        const ruleMap = {};
        for (const col of state.headers) {
            const uiRule = state.columnRules[col];
            const constraints = rules.toYamlConstraints(uiRule);
            if (Object.keys(constraints).length > 0) {
                ruleMap[col] = constraints;
            }
        }

        return {
            title: el.settingTitle.value.trim() || `Laporan Validasi — ${state.sourceFile}`,
            source_file: state.sourceFile,
            delimiter: el.settingDelimiter.value === 'auto' ? state.detectedDelimiter : el.settingDelimiter.value,
            encoding: el.settingEncoding.value,
            strict_columns: el.settingStrict.checked,
            rules: ruleMap,
        };
    }

    function updateRulesSummary() {
        let activeCols = 0;
        let activeRules = 0;
        for (const col of state.headers) {
            const constraints = rules.toYamlConstraints(state.columnRules[col]);
            const count = Object.keys(constraints).length;
            if (count > 0) {
                activeCols += 1;
                activeRules += count;
            }
        }
        el.rulesSummary.textContent = `${activeCols} dari ${state.headers.length} kolom memiliki aturan (${activeRules} aturan aktif).`;
    }

    function parseAndLoadText(text, filename, presetRules = null, autoValidate = false) {
        clearError();
        let parsed;
        try {
            parsed = parser.parseCsv(text, el.settingDelimiter.value);
        } catch (err) {
            showError(err.message);
            return;
        }

        state.rawText = text;
        state.sourceFile = filename;
        state.headers = parsed.headers;
        state.rows = parsed.rows;
        state.detectedDelimiter = parsed.delimiter;
        state.expandedColumns = new Set();

        const nextRules = {};
        parsed.headers.forEach((col) => {
            if (presetRules && presetRules[col]) {
                nextRules[col] = Object.assign(rules.createEmptyRule(), presetRules[col]);
                // Expand columns that already have advanced constraints so users can see them immediately
                const r = nextRules[col];
                if (
                    r.min !== '' ||
                    r.max !== '' ||
                    r.min_length !== '' ||
                    r.max_length !== '' ||
                    (Array.isArray(r.allowed) && r.allowed.length > 0) ||
                    r.regex !== ''
                ) {
                    state.expandedColumns.add(col);
                }
            } else {
                const sampleVals = parsed.rows.slice(0, 50).map((r) => r[col] ?? '');
                nextRules[col] = rules.detectRuleForColumn(sampleVals);
            }
        });
        state.columnRules = nextRules;

        el.dropzone.classList.add('loaded');
        el.dropPrimary.textContent = filename;
        el.dropSecondary.textContent = 'Klik atau seret file lain untuk mengganti dataset.';
        el.fileMeta.textContent = `${parsed.rows.length} baris · ${parsed.headers.length} kolom · pemisah ${delimiterLabel(parsed.delimiter)}`;
        el.fileMeta.classList.remove('hidden');
        el.resetBtn.classList.remove('hidden');

        if (!el.settingTitle.value.trim()) {
            el.settingTitle.value = `Laporan Validasi — ${filename}`;
        }

        el.rulesSection.classList.remove('hidden');
        renderRuleBuilder();

        if (autoValidate) {
            runValidation(false);
        } else {
            el.resultsSection.classList.add('hidden');
        }
    }

    function readSelectedFile(file) {
        if (!file) return;
        state.rawFile = file;
        const reader = new FileReader();
        reader.onerror = () => showError('Gagal membaca file dari perangkat.');
        reader.onload = () => {
            el.settingTitle.value = `Laporan Validasi — ${file.name}`;
            parseAndLoadText(String(reader.result || ''), file.name, null, false);
        };
        reader.readAsText(file, el.settingEncoding.value);
    }

    function renderRuleBuilder() {
        el.rulesList.innerHTML = '';

        state.headers.forEach((col, index) => {
            const rule = state.columnRules[col] || rules.createEmptyRule();
            state.columnRules[col] = rule;

            const samplesPreview = state.rows
                .map((r) => r[col] ?? '')
                .filter((v) => v !== '')
                .slice(0, 2)
                .join(', ');
            const emptyCount = state.rows.filter((r) => (r[col] ?? '') === '').length;
            const isExpanded = state.expandedColumns.has(col);
            const safeId = `col-${index}`;

            const rowEl = document.createElement('div');
            rowEl.className = `rule-row${rule.enabled ? '' : ' disabled'}`;

            const main = document.createElement('div');
            main.className = 'rule-row-main';

            // Column identity + enable checkbox
            const identity = document.createElement('label');
            identity.className = 'col-identity';
            const enableCb = document.createElement('input');
            enableCb.type = 'checkbox';
            enableCb.checked = rule.enabled;
            enableCb.setAttribute('aria-label', `Aktifkan aturan untuk kolom ${col}`);
            enableCb.addEventListener('change', () => {
                rule.enabled = enableCb.checked;
                rowEl.classList.toggle('disabled', !rule.enabled);
                updateRulesSummary();
            });
            const info = document.createElement('div');
            info.className = 'col-info';
            const nameSpan = document.createElement('span');
            nameSpan.className = 'col-name';
            nameSpan.textContent = col;
            const sampleSpan = document.createElement('span');
            sampleSpan.className = 'col-sample';
            sampleSpan.textContent = samplesPreview
                ? `Contoh: ${samplesPreview}${emptyCount > 0 ? ` · ${emptyCount} kosong` : ''}`
                : `Semua kosong (${emptyCount})`;
            info.append(nameSpan, sampleSpan);
            identity.append(enableCb, info);

            // Required checkbox
            const reqLabel = document.createElement('label');
            reqLabel.className = 'inline-toggle';
            const reqCb = document.createElement('input');
            reqCb.type = 'checkbox';
            reqCb.checked = rule.required;
            reqCb.addEventListener('change', () => {
                rule.required = reqCb.checked;
                updateRulesSummary();
            });
            reqLabel.append(reqCb, document.createTextNode('Wajib'));

            // Unique checkbox
            const uniqLabel = document.createElement('label');
            uniqLabel.className = 'inline-toggle';
            const uniqCb = document.createElement('input');
            uniqCb.type = 'checkbox';
            uniqCb.checked = rule.unique;
            uniqCb.addEventListener('change', () => {
                rule.unique = uniqCb.checked;
                updateRulesSummary();
            });
            uniqLabel.append(uniqCb, document.createTextNode('Unik'));

            // Type select
            const typeSelect = document.createElement('select');
            typeSelect.className = 'rule-select';
            typeSelect.setAttribute('aria-label', `Tipe data untuk kolom ${col}`);
            [
                ['string', 'Teks'],
                ['integer', 'Integer'],
                ['float', 'Angka'],
                ['boolean', 'Boolean'],
            ].forEach(([val, text]) => {
                const opt = document.createElement('option');
                opt.value = val;
                opt.textContent = text;
                opt.selected = rule.type === val;
                typeSelect.appendChild(opt);
            });
            typeSelect.addEventListener('change', () => {
                rule.type = typeSelect.value;
                updateRulesSummary();
            });

            // Format select
            const fmtSelect = document.createElement('select');
            fmtSelect.className = 'rule-select';
            fmtSelect.setAttribute('aria-label', `Format untuk kolom ${col}`);
            [
                ['', 'Format: Bebas'],
                ['email', 'Email'],
                ['date', 'Tanggal (YYYY-MM-DD)'],
                ['url', 'URL'],
                ['phone', 'No. HP / Telp'],
            ].forEach(([val, text]) => {
                const opt = document.createElement('option');
                opt.value = val;
                opt.textContent = text;
                opt.selected = rule.format === val;
                fmtSelect.appendChild(opt);
            });
            fmtSelect.addEventListener('change', () => {
                rule.format = fmtSelect.value;
                updateRulesSummary();
            });

            // Expand advanced button
            const expandBtn = document.createElement('button');
            expandBtn.type = 'button';
            expandBtn.className = 'btn btn-outline expand-btn';
            expandBtn.setAttribute('aria-expanded', String(isExpanded));
            expandBtn.setAttribute('aria-controls', `${safeId}-extra`);
            expandBtn.textContent = isExpanded ? 'Tutup' : 'Detail';

            main.append(identity, reqLabel, uniqLabel, typeSelect, fmtSelect, expandBtn);
            rowEl.appendChild(main);

            // Extra constraints drawer (inline, zero modals)
            const extra = document.createElement('div');
            extra.id = `${safeId}-extra`;
            extra.className = `rule-row-extra${isExpanded ? '' : ' hidden'}`;

            const makeInput = (labelText, type, value, placeholder, onInput, mono = false) => {
                const wrap = document.createElement('label');
                wrap.className = 'field';
                const lbl = document.createElement('span');
                lbl.textContent = labelText;
                const inp = document.createElement('input');
                inp.type = type;
                inp.className = `rule-input${mono ? ' mono' : ''}`;
                inp.value = value;
                inp.placeholder = placeholder;
                if (type === 'number') inp.step = 'any';
                inp.addEventListener('input', () => {
                    onInput(inp.value);
                    updateRulesSummary();
                });
                wrap.append(lbl, inp);
                return wrap;
            };

            extra.append(
                makeInput('Min Angka', 'number', rule.min, 'cth: 12', (v) => {
                    rule.min = v;
                }),
                makeInput('Max Angka', 'number', rule.max, 'cth: 99', (v) => {
                    rule.max = v;
                }),
                makeInput('Min Panjang', 'number', rule.min_length, 'cth: 2', (v) => {
                    rule.min_length = v;
                }),
                makeInput('Max Panjang', 'number', rule.max_length, 'cth: 80', (v) => {
                    rule.max_length = v;
                }),
                makeInput(
                    'Daftar Diizinkan (pisahkan koma)',
                    'text',
                    Array.isArray(rule.allowed) ? rule.allowed.join(', ') : '',
                    'MLBB, Valorant, Futsal',
                    (v) => {
                        rule.allowed = v
                            .split(',')
                            .map((s) => s.trim())
                            .filter((s) => s !== '');
                    }
                ),
                makeInput(
                    'Regex (fullmatch)',
                    'text',
                    rule.regex,
                    '^BZ-\\d{3}$',
                    (v) => {
                        rule.regex = v;
                    },
                    true
                )
            );

            expandBtn.addEventListener('click', () => {
                const nowOpen = extra.classList.toggle('hidden') === false;
                if (nowOpen) state.expandedColumns.add(col);
                else state.expandedColumns.delete(col);
                expandBtn.setAttribute('aria-expanded', String(nowOpen));
                expandBtn.textContent = nowOpen ? 'Tutup' : 'Detail';
            });

            rowEl.appendChild(extra);
            el.rulesList.appendChild(rowEl);
        });

        updateRulesSummary();
    }

    function runValidation(scrollToResults = true) {
        if (state.headers.length === 0) return;
        clearError();

        const config = buildEffectiveConfig();
        const result = engine.validateDataset(config, state.headers, state.rows);

        state.lastConfig = config;
        state.lastResult = result;

        el.resultsSubtitle.textContent = `Sumber: ${result.source_file} · ${result.generated_at}`;
        el.metricTotal.textContent = String(result.total_rows);
        el.metricValid.textContent = String(result.valid_count);
        el.metricInvalid.textContent = String(result.invalid_count);
        el.metricErrors.textContent = String(result.error_count);
        el.metricRate.textContent = `${result.valid_rate_percent}%`;
        el.metricRateBar.style.width = `${result.valid_rate_percent}%`;

        el.dlCleanCount.textContent = String(result.valid_count);
        el.dlErrorsCount.textContent = String(result.error_count);
        el.tabErrorsCount.textContent = String(result.error_count);
        el.tabCleanCount.textContent = String(result.valid_count);

        // Populate rule filter options dynamically
        const uniqueRules = Array.from(new Set(result.issues.map((i) => i.rule))).sort();
        el.errorRuleFilter.innerHTML = '<option value="">Semua aturan</option>';
        uniqueRules.forEach((ruleName) => {
            const opt = document.createElement('option');
            opt.value = ruleName;
            opt.textContent = ruleName;
            el.errorRuleFilter.appendChild(opt);
        });
        el.errorSearch.value = '';

        renderErrorsTable();
        renderCleanTable();
        renderSummaryCards();
        el.yamlPreview.textContent = exporters.toRulesYaml(config);

        el.resultsSection.classList.remove('hidden');
        if (scrollToResults) {
            el.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    function renderErrorsTable() {
        const result = state.lastResult;
        if (!result) return;

        const keyword = el.errorSearch.value.trim().toLowerCase();
        const ruleFilter = el.errorRuleFilter.value;

        el.errorsTbody.innerHTML = '';

        if (result.issues.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 5;
            td.className = 'empty-cell ok';
            td.textContent = 'Semua baris lolos validasi — tidak ditemukan error.';
            tr.appendChild(td);
            el.errorsTbody.appendChild(tr);
            return;
        }

        const filtered = result.issues.filter((issue) => {
            if (ruleFilter && issue.rule !== ruleFilter) return false;
            if (!keyword) return true;
            const hay = `${issue.row_number} ${issue.column} ${issue.rule} ${issue.value} ${issue.message}`.toLowerCase();
            return hay.includes(keyword);
        });

        if (filtered.length === 0) {
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = 5;
            td.className = 'empty-cell';
            td.textContent = 'Tidak ada error yang cocok dengan filter pencarian.';
            tr.appendChild(td);
            el.errorsTbody.appendChild(tr);
            return;
        }

        filtered.forEach((issue) => {
            const tr = document.createElement('tr');

            const tdRow = document.createElement('td');
            tdRow.className = 'mono';
            tdRow.textContent = String(issue.row_number);

            const tdCol = document.createElement('td');
            const colStrong = document.createElement('strong');
            colStrong.textContent = issue.column;
            tdCol.appendChild(colStrong);

            const tdRule = document.createElement('td');
            const badge = document.createElement('span');
            badge.className = 'rule-badge';
            badge.textContent = issue.rule;
            tdRule.appendChild(badge);

            const tdVal = document.createElement('td');
            tdVal.className = 'mono';
            if (issue.value === '') {
                const em = document.createElement('em');
                em.textContent = '(kosong)';
                tdVal.appendChild(em);
            } else {
                tdVal.textContent = issue.value;
            }

            const tdMsg = document.createElement('td');
            tdMsg.textContent = issue.message;

            tr.append(tdRow, tdCol, tdRule, tdVal, tdMsg);
            el.errorsTbody.appendChild(tr);
        });
    }

    function renderCleanTable() {
        const result = state.lastResult;
        if (!result) return;

        el.cleanThead.innerHTML = '';
        el.cleanTbody.innerHTML = '';

        const headerRow = document.createElement('tr');
        result.headers.forEach((h) => {
            const th = document.createElement('th');
            th.textContent = h;
            headerRow.appendChild(th);
        });
        el.cleanThead.appendChild(headerRow);

        const maxPreview = 100;
        if (result.valid_rows.length === 0) {
            el.cleanNote.textContent = 'Belum ada baris yang lolos seluruh aturan validasi.';
            const tr = document.createElement('tr');
            const td = document.createElement('td');
            td.colSpan = Math.max(1, result.headers.length);
            td.className = 'empty-cell';
            td.textContent = 'Tidak ada baris valid untuk ditampilkan.';
            tr.appendChild(td);
            el.cleanTbody.appendChild(tr);
            return;
        }

        el.cleanNote.textContent =
            result.valid_rows.length > maxPreview
                ? `Menampilkan ${maxPreview} baris pertama dari ${result.valid_rows.length} baris valid. File unduhan berisi semuanya.`
                : `Menampilkan seluruh ${result.valid_rows.length} baris valid.`;

        result.valid_rows.slice(0, maxPreview).forEach((row) => {
            const tr = document.createElement('tr');
            result.headers.forEach((h) => {
                const td = document.createElement('td');
                td.textContent = row[h] ?? '';
                tr.appendChild(td);
            });
            el.cleanTbody.appendChild(tr);
        });
    }

    function renderSummaryCards() {
        const result = state.lastResult;
        if (!result) return;

        el.summaryGrid.innerHTML = '';
        const total = result.total_rows;

        result.columns.forEach((summary) => {
            const completeness = total === 0 ? 100 : Math.round((summary.non_empty_count / total) * 1000) / 10;

            const card = document.createElement('article');
            card.className = 'summary-card';

            const head = document.createElement('div');
            head.className = 'summary-card-head';
            const title = document.createElement('h3');
            title.textContent = summary.column;
            const chip = document.createElement('span');
            chip.className = 'chip';
            chip.textContent = `${summary.unique_count} unik`;
            head.append(title, chip);

            const meta = document.createElement('div');
            meta.className = 'summary-meta';
            const mLeft = document.createElement('span');
            mLeft.textContent = `Terisi: ${summary.non_empty_count}/${total} (${completeness}%)`;
            const mRight = document.createElement('span');
            mRight.textContent = `Kosong: ${summary.empty_count}`;
            meta.append(mLeft, mRight);

            const track = document.createElement('div');
            track.className = 'progress-track';
            const fill = document.createElement('div');
            fill.className = 'progress-fill';
            fill.style.width = `${completeness}%`;
            track.appendChild(fill);

            card.append(head, meta, track);

            if (summary.numeric) {
                const stats = document.createElement('div');
                stats.className = 'stats-row';
                [
                    ['Min', String(summary.numeric.min)],
                    ['Max', String(summary.numeric.max)],
                    ['Rata-rata', summary.numeric.avg.toFixed(2)],
                ].forEach(([label, val]) => {
                    const box = document.createElement('div');
                    const s = document.createElement('span');
                    s.textContent = label;
                    const st = document.createElement('strong');
                    st.textContent = val;
                    box.append(s, st);
                    stats.appendChild(box);
                });
                card.appendChild(stats);
            } else if (summary.top_values.length > 0) {
                const bars = document.createElement('div');
                bars.className = 'bars';
                const maxCount = Math.max(...summary.top_values.map((t) => t.count), 1);
                summary.top_values.forEach((item) => {
                    const barRow = document.createElement('div');
                    barRow.className = 'bar-row';
                    const lbl = document.createElement('span');
                    lbl.className = 'bar-label';
                    lbl.title = item.value;
                    lbl.textContent = item.value;
                    const bTrack = document.createElement('div');
                    bTrack.className = 'bar-track';
                    const bFill = document.createElement('div');
                    bFill.className = 'bar-fill';
                    bFill.style.width = `${Math.round((item.count / maxCount) * 1000) / 10}%`;
                    bTrack.appendChild(bFill);
                    const cnt = document.createElement('span');
                    cnt.className = 'bar-count';
                    cnt.textContent = String(item.count);
                    barRow.append(lbl, bTrack, cnt);
                    bars.appendChild(barRow);
                });
                card.appendChild(bars);
            }

            el.summaryGrid.appendChild(card);
        });
    }

    function resetAll() {
        clearError();
        state.rawFile = null;
        state.rawText = '';
        state.sourceFile = '';
        state.headers = [];
        state.rows = [];
        state.columnRules = {};
        state.expandedColumns = new Set();
        state.lastConfig = null;
        state.lastResult = null;

        el.fileInput.value = '';
        el.settingTitle.value = '';
        el.settingDelimiter.value = 'auto';
        el.settingEncoding.value = 'utf-8';
        el.settingStrict.checked = false;
        el.dropzone.classList.remove('loaded');
        el.dropPrimary.textContent = 'Pilih file CSV atau seret ke sini';
        el.dropSecondary.innerHTML =
            'Mendukung pemisah koma (<code>,</code>), titik koma (<code>;</code> Excel Indonesia), tab, atau pipa (<code>|</code>).';
        el.fileMeta.classList.add('hidden');
        el.resetBtn.classList.add('hidden');
        el.rulesSection.classList.add('hidden');
        el.resultsSection.classList.add('hidden');
    }

    // Wire events
    el.dropzone.addEventListener('click', () => el.fileInput.click());
    el.dropzone.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            el.fileInput.click();
        }
    });
    el.fileInput.addEventListener('change', () => {
        if (el.fileInput.files && el.fileInput.files[0]) {
            readSelectedFile(el.fileInput.files[0]);
        }
    });
    ['dragenter', 'dragover'].forEach((evt) => {
        el.dropzone.addEventListener(evt, (event) => {
            event.preventDefault();
            el.dropzone.classList.add('drag-active');
        });
    });
    ['dragleave', 'drop'].forEach((evt) => {
        el.dropzone.addEventListener(evt, (event) => {
            event.preventDefault();
            el.dropzone.classList.remove('drag-active');
        });
    });
    el.dropzone.addEventListener('drop', (event) => {
        const file = event.dataTransfer?.files?.[0];
        if (file) readSelectedFile(file);
    });

    el.settingDelimiter.addEventListener('change', () => {
        if (state.rawText) {
            parseAndLoadText(state.rawText, state.sourceFile, null, false);
        }
    });

    el.settingEncoding.addEventListener('change', () => {
        if (state.rawFile) {
            readSelectedFile(state.rawFile);
        }
    });

    document.querySelectorAll('[data-load-sample]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-load-sample');
            const sample = samples[key];
            if (!sample) return;
            state.rawFile = null;
            el.settingTitle.value = sample.title;
            el.settingDelimiter.value = sample.delimiter;
            el.settingEncoding.value = sample.encoding;
            el.settingStrict.checked = sample.strict_columns;
            parseAndLoadText(sample.csv, sample.filename, sample.rules, true);
            showToast(`Memuat contoh ${sample.filename}`);
        });
    });

    el.autodetectBtn.addEventListener('click', () => {
        if (state.headers.length === 0) return;
        state.headers.forEach((col) => {
            const sampleVals = state.rows.slice(0, 50).map((r) => r[col] ?? '');
            state.columnRules[col] = rules.detectRuleForColumn(sampleVals);
        });
        renderRuleBuilder();
        showToast('Aturan otomatis berhasil diperbarui.');
    });

    el.clearRulesBtn.addEventListener('click', () => {
        state.headers.forEach((col) => {
            state.columnRules[col] = rules.createEmptyRule();
        });
        renderRuleBuilder();
        showToast('Semua aturan dikosongkan.');
    });

    el.validateBtn.addEventListener('click', () => runValidation(true));
    el.resetBtn.addEventListener('click', resetAll);

    el.errorSearch.addEventListener('input', renderErrorsTable);
    el.errorRuleFilter.addEventListener('change', renderErrorsTable);

    document.querySelectorAll('.tab[data-tab]').forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => {
            const target = tabBtn.getAttribute('data-tab');
            document.querySelectorAll('.tab[data-tab]').forEach((b) => {
                const active = b.getAttribute('data-tab') === target;
                b.classList.toggle('active', active);
                b.setAttribute('aria-selected', String(active));
            });
            document.querySelectorAll('.tab-panel').forEach((panel) => {
                panel.classList.toggle('active', panel.id === `tab-panel-${target}`);
            });
        });
    });

    document.querySelectorAll('[data-download]').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (!state.lastResult || !state.lastConfig) return;
            const kind = btn.getAttribute('data-download');
            const delim = state.lastConfig.delimiter || ',';

            if (kind === 'clean') {
                exporters.downloadTextFile('clean.csv', exporters.toCleanCsv(state.lastResult, delim), 'text/csv');
                showToast('Mengunduh clean.csv');
            } else if (kind === 'errors') {
                exporters.downloadTextFile('errors.csv', exporters.toErrorsCsv(state.lastResult, delim), 'text/csv');
                showToast('Mengunduh errors.csv');
            } else if (kind === 'json') {
                exporters.downloadTextFile('summary.json', exporters.toSummaryJson(state.lastResult), 'application/json');
                showToast('Mengunduh summary.json');
            } else if (kind === 'html') {
                exporters.downloadTextFile('report.html', exporters.toHtmlReport(state.lastResult), 'text/html');
                showToast('Mengunduh report.html');
            } else if (kind === 'yaml') {
                exporters.downloadTextFile('rules.yaml', exporters.toRulesYaml(state.lastConfig), 'text/yaml');
                showToast('Mengunduh rules.yaml');
            }
        });
    });

    el.copyYamlBtn.addEventListener('click', async () => {
        if (!state.lastConfig) return;
        const yamlText = exporters.toRulesYaml(state.lastConfig);
        try {
            await navigator.clipboard.writeText(yamlText);
            showToast('rules.yaml tersalin ke clipboard.');
        } catch {
            showToast('Gagal menyalin otomatis. Gunakan tombol unduh rules.yaml.');
        }
    });
})();
