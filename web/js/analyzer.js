(function (root) {
    'use strict';

    const ns = (root.CsvValidator = root.CsvValidator || {});

    function tryParseNumbers(values) {
        if (values.length === 0) return null;
        const parsed = [];
        for (const raw of values) {
            const num = Number(raw);
            if (!Number.isFinite(num)) return null;
            parsed.push(num);
        }
        return parsed;
    }

    function analyzeDataset(headers, rows, topN = 5) {
        return headers.map((column) => {
            const nonEmpty = [];
            for (const row of rows) {
                const val = row[column] ?? '';
                if (val !== '') nonEmpty.push(val);
            }

            const emptyCount = rows.length - nonEmpty.length;
            const uniqueCount = new Set(nonEmpty).size;
            const numbers = tryParseNumbers(nonEmpty);

            let numeric = null;
            if (numbers !== null) {
                let min = numbers[0];
                let max = numbers[0];
                let sum = 0;
                for (const n of numbers) {
                    if (n < min) min = n;
                    if (n > max) max = n;
                    sum += n;
                }
                numeric = {
                    count: numbers.length,
                    min: Math.round(min * 100) / 100,
                    max: Math.round(max * 100) / 100,
                    avg: Math.round((sum / numbers.length) * 100) / 100,
                };
            }

            let topValues = [];
            if (!(numeric !== null && uniqueCount > topN)) {
                const counts = new Map();
                for (const val of nonEmpty) {
                    counts.set(val, (counts.get(val) || 0) + 1);
                }
                topValues = Array.from(counts.entries())
                    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
                    .slice(0, topN)
                    .map(([value, count]) => ({ value, count }));
            }

            return {
                column,
                non_empty_count: nonEmpty.length,
                empty_count: emptyCount,
                unique_count: uniqueCount,
                numeric,
                top_values: topValues,
            };
        });
    }

    ns.analyzer = {
        analyzeDataset,
    };
})(typeof window !== 'undefined' ? window : globalThis);
