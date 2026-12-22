(function (root) {
    'use strict';

    const ns = (root.CsvValidator = root.CsvValidator || {});

    function stripBom(text) {
        return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    }

    function detectDelimiter(text) {
        const cleaned = stripBom(text);
        const firstLine = cleaned.split(/\r?\n/, 1)[0] || '';
        const candidates = [',', ';', '\t', '|'];
        let best = ',';
        let bestCount = -1;

        for (const delim of candidates) {
            let count = 0;
            let inQuotes = false;
            for (let i = 0; i < firstLine.length; i += 1) {
                const ch = firstLine[i];
                if (ch === '"') {
                    if (inQuotes && firstLine[i + 1] === '"') {
                        i += 1;
                    } else {
                        inQuotes = !inQuotes;
                    }
                } else if (!inQuotes && ch === delim) {
                    count += 1;
                }
            }
            if (count > bestCount) {
                bestCount = count;
                best = delim;
            }
        }

        return bestCount > 0 ? best : ',';
    }

    function parseMatrix(text, delimiter) {
        const cleaned = stripBom(text);
        const rows = [];
        let row = [];
        let cell = '';
        let inQuotes = false;

        for (let i = 0; i < cleaned.length; i += 1) {
            const ch = cleaned[i];
            const next = cleaned[i + 1];

            if (inQuotes) {
                if (ch === '"') {
                    if (next === '"') {
                        cell += '"';
                        i += 1;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    cell += ch;
                }
                continue;
            }

            if (ch === '"' && cell.length === 0) {
                inQuotes = true;
            } else if (ch === delimiter) {
                row.push(cell);
                cell = '';
            } else if (ch === '\r') {
                if (next === '\n') i += 1;
                row.push(cell);
                rows.push(row);
                row = [];
                cell = '';
            } else if (ch === '\n') {
                row.push(cell);
                rows.push(row);
                row = [];
                cell = '';
            } else {
                cell += ch;
            }
        }

        if (cell.length > 0 || row.length > 0) {
            row.push(cell);
            rows.push(row);
        }

        // Ignore trailing completely empty lines
        return rows.filter((r) => !(r.length === 1 && r[0].trim() === ''));
    }

    function parseCsv(text, delimiter) {
        if (!text || !stripBom(text).trim()) {
            throw new Error('File CSV kosong. Pilih file yang memiliki header dan data.');
        }

        const effectiveDelimiter = delimiter === 'auto' ? detectDelimiter(text) : delimiter;
        const matrix = parseMatrix(text, effectiveDelimiter);

        if (matrix.length === 0 || matrix[0].every((h) => h.trim() === '')) {
            throw new Error('File CSV tidak memiliki baris header yang valid.');
        }

        const headers = matrix[0].map((h) => h.trim());
        const seenHeaders = new Set();
        const duplicateHeaders = [];
        for (const header of headers) {
            if (header === '') {
                throw new Error('Ada kolom header yang kosong. Pastikan setiap kolom diberi nama.');
            }
            if (seenHeaders.has(header)) duplicateHeaders.push(header);
            seenHeaders.add(header);
        }
        if (duplicateHeaders.length > 0) {
            throw new Error(`Nama header duplikat ditemukan: ${duplicateHeaders.join(', ')}.`);
        }

        const rows = matrix.slice(1).map((rawCells) => {
            const record = {};
            headers.forEach((header, idx) => {
                record[header] = (rawCells[idx] ?? '').trim();
            });
            return record;
        });

        return {
            headers,
            rows,
            delimiter: effectiveDelimiter,
        };
    }

    ns.parser = {
        detectDelimiter,
        parseCsv,
    };
})(typeof window !== 'undefined' ? window : globalThis);
