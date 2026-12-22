(function (root) {
    'use strict';

    const ns = (root.CsvValidator = root.CsvValidator || {});

    function formatUtcNow() {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return (
            `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ` +
            `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`
        );
    }

    function validateDataset(config, headers, rows, registry) {
        const activeRegistry = registry || ns.rules.buildRuleRegistry();
        const ruleMap = config.rules || {};
        const issues = [];

        const missingColumns = Object.keys(ruleMap).filter((col) => !headers.includes(col));
        for (const col of missingColumns) {
            issues.push({
                row_number: 1,
                column: col,
                rule: 'schema',
                value: '',
                message: `Kolom wajib '${col}' tidak ditemukan di header CSV.`,
            });
        }

        if (config.strict_columns) {
            for (const col of headers) {
                if (!Object.prototype.hasOwnProperty.call(ruleMap, col)) {
                    issues.push({
                        row_number: 1,
                        column: col,
                        rule: 'strict_columns',
                        value: '',
                        message: `Kolom tak terduga '${col}' tidak terdaftar di konfigurasi rules.`,
                    });
                }
            }
        }

        const context = new ns.rules.RuleContext();
        const validRows = [];
        const invalidRowNumbers = [];

        rows.forEach((row, index) => {
            const csvRowNumber = index + 2;
            let rowHasError = missingColumns.length > 0;

            for (const [column, constraints] of Object.entries(ruleMap)) {
                if (!headers.includes(column)) continue;
                const value = row[column] ?? '';
                for (const [ruleName, param] of Object.entries(constraints)) {
                    const message = activeRegistry.check(
                        ruleName,
                        param,
                        value,
                        column,
                        csvRowNumber,
                        context
                    );
                    if (message !== null) {
                        rowHasError = true;
                        issues.push({
                            row_number: csvRowNumber,
                            column,
                            rule: ruleName,
                            value,
                            message,
                        });
                    }
                }
            }

            if (rowHasError) {
                invalidRowNumbers.push(csvRowNumber);
            } else {
                validRows.push(row);
            }
        });

        const totalRows = rows.length;
        const validCount = validRows.length;
        const validRate = totalRows === 0 ? 100.0 : Math.round((validCount / totalRows) * 1000) / 10;

        return {
            title: config.title || `Laporan Validasi — ${config.source_file || 'data.csv'}`,
            source_file: config.source_file || 'data.csv',
            generated_at: formatUtcNow(),
            headers,
            total_rows: totalRows,
            valid_rows: validRows,
            valid_count: validCount,
            invalid_row_numbers: invalidRowNumbers,
            invalid_count: invalidRowNumbers.length,
            error_count: issues.length,
            valid_rate_percent: validRate,
            issues,
            columns: ns.analyzer.analyzeDataset(headers, rows),
        };
    }

    ns.engine = {
        validateDataset,
    };
})(typeof window !== 'undefined' ? window : globalThis);
