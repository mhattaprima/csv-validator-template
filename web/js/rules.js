(function (root) {
    'use strict';

    const ns = (root.CsvValidator = root.CsvValidator || {});

    const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    const URL_REGEX = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;
    const PHONE_REGEX = /^\+?[0-9][0-9\-\s]{6,18}[0-9]$/;
    const INT_REGEX = /^-?\d+$/;
    const DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
    const BOOL_VALUES = new Set(['true', 'false', '1', '0', 'ya', 'tidak', 'yes', 'no']);

    function isValidIsoDate(value) {
        const match = DATE_REGEX.exec(value);
        if (!match) return false;
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const parsed = new Date(Date.UTC(year, month - 1, day));
        return (
            parsed.getUTCFullYear() === year &&
            parsed.getUTCMonth() === month - 1 &&
            parsed.getUTCDate() === day
        );
    }

    function parseStrictNumber(value) {
        if (value === '') return null;
        const num = Number(value);
        return Number.isFinite(num) ? num : null;
    }

    class RuleContext {
        constructor() {
            this.seen = new Map();
        }

        registerAndFindDuplicate(column, normalizedValue, rowNumber) {
            if (!this.seen.has(column)) {
                this.seen.set(column, new Map());
            }
            const colMap = this.seen.get(column);
            if (colMap.has(normalizedValue)) {
                return colMap.get(normalizedValue);
            }
            colMap.set(normalizedValue, rowNumber);
            return null;
        }
    }

    const ruleCheckers = {
        required(param, value) {
            if (param && value === '') {
                return 'Kolom wajib diisi (tidak boleh kosong).';
            }
            return null;
        },

        type(param, value) {
            if (value === '') return null;
            const expected = String(param || '').trim().toLowerCase();
            if (expected === 'integer' || expected === 'int') {
                if (!INT_REGEX.test(value)) {
                    return `Harus berupa bilangan bulat (integer), bukan '${value}'.`;
                }
            } else if (expected === 'float' || expected === 'number') {
                if (parseStrictNumber(value) === null) {
                    return `Harus berupa angka, bukan '${value}'.`;
                }
            } else if (expected === 'boolean' || expected === 'bool') {
                if (!BOOL_VALUES.has(value.toLowerCase())) {
                    return `Harus berupa boolean (true/false/ya/tidak/1/0), bukan '${value}'.`;
                }
            }
            return null;
        },

        min(param, value) {
            if (value === '') return null;
            const parsed = parseStrictNumber(value);
            const minimum = Number(param);
            if (parsed === null) {
                return `Tidak bisa cek batas minimum karena '${value}' bukan angka.`;
            }
            if (parsed < minimum) {
                return `Nilai ${value} lebih kecil dari batas minimum (${minimum}).`;
            }
            return null;
        },

        max(param, value) {
            if (value === '') return null;
            const parsed = parseStrictNumber(value);
            const maximum = Number(param);
            if (parsed === null) {
                return `Tidak bisa cek batas maksimum karena '${value}' bukan angka.`;
            }
            if (parsed > maximum) {
                return `Nilai ${value} melebihi batas maksimum (${maximum}).`;
            }
            return null;
        },

        min_length(param, value) {
            const minLen = Number(param);
            if (value !== '' && value.length < minLen) {
                return `Panjang teks minimal ${minLen} karakter (saat ini ${value.length}).`;
            }
            return null;
        },

        max_length(param, value) {
            const maxLen = Number(param);
            if (value !== '' && value.length > maxLen) {
                return `Panjang teks maksimal ${maxLen} karakter (saat ini ${value.length}).`;
            }
            return null;
        },

        format(param, value) {
            if (value === '') return null;
            const fmt = String(param || '').trim().toLowerCase();
            if (fmt === 'email' && !EMAIL_REGEX.test(value)) {
                return `Format email tidak valid: '${value}'.`;
            }
            if (fmt === 'url' && !URL_REGEX.test(value)) {
                return `Format URL tidak valid: '${value}'.`;
            }
            if (fmt === 'phone' && !PHONE_REGEX.test(value)) {
                return `Format nomor telepon tidak valid: '${value}'.`;
            }
            if (fmt === 'date' && !isValidIsoDate(value)) {
                return `Format tanggal harus YYYY-MM-DD, bukan '${value}'.`;
            }
            return null;
        },

        allowed(param, value) {
            if (value === '' || !Array.isArray(param) || param.length === 0) return null;
            const list = param.map((item) => String(item));
            if (!list.includes(value)) {
                return `Nilai '${value}' tidak ada di daftar yang diizinkan (${list.join(', ')}).`;
            }
            return null;
        },

        regex(param, value) {
            if (value === '') return null;
            let compiled;
            try {
                compiled = new RegExp(`^(?:${param})$`);
            } catch (err) {
                return `Pola regex tidak valid '${param}': ${err.message}`;
            }
            if (!compiled.test(value)) {
                return `Nilai '${value}' tidak sesuai pola regex '${param}'.`;
            }
            return null;
        },

        unique(param, value, column, rowNumber, context) {
            if (!param || value === '') return null;
            const firstRow = context.registerAndFindDuplicate(column, value.toLowerCase(), rowNumber);
            if (firstRow !== null) {
                return `Nilai duplikat '${value}' (sudah muncul di baris ${firstRow}).`;
            }
            return null;
        },
    };

    function createEmptyRule() {
        return {
            enabled: true,
            required: false,
            unique: false,
            type: 'string',
            format: '',
            min: '',
            max: '',
            min_length: '',
            max_length: '',
            allowed: [],
            regex: '',
        };
    }

    function toYamlConstraints(uiRule) {
        const constraints = {};
        if (!uiRule || uiRule.enabled === false) return constraints;

        if (uiRule.required) constraints.required = true;
        if (uiRule.type && uiRule.type !== 'string') constraints.type = uiRule.type;
        if (uiRule.min !== '' && uiRule.min !== null && uiRule.min !== undefined) {
            constraints.min = Number(uiRule.min);
        }
        if (uiRule.max !== '' && uiRule.max !== null && uiRule.max !== undefined) {
            constraints.max = Number(uiRule.max);
        }
        if (uiRule.min_length !== '' && uiRule.min_length !== null && uiRule.min_length !== undefined) {
            constraints.min_length = Number(uiRule.min_length);
        }
        if (uiRule.max_length !== '' && uiRule.max_length !== null && uiRule.max_length !== undefined) {
            constraints.max_length = Number(uiRule.max_length);
        }
        if (uiRule.format) constraints.format = uiRule.format;
        if (Array.isArray(uiRule.allowed) && uiRule.allowed.length > 0) {
            constraints.allowed = uiRule.allowed.slice();
        }
        if (uiRule.regex && uiRule.regex.trim() !== '') {
            constraints.regex = uiRule.regex.trim();
        }
        if (uiRule.unique) constraints.unique = true;

        return constraints;
    }

    function detectRuleForColumn(values) {
        const rule = createEmptyRule();
        const nonEmpty = values.filter((v) => v !== '');
        if (nonEmpty.length === 0) return rule;

        // Assume required only if 100% populated in the sample
        if (nonEmpty.length === values.length) {
            rule.required = true;
        }

        const ratio = (pred) => nonEmpty.filter(pred).length / nonEmpty.length;

        if (ratio((v) => EMAIL_REGEX.test(v)) >= 0.7) {
            rule.format = 'email';
            if (new Set(nonEmpty.map((v) => v.toLowerCase())).size >= nonEmpty.length - 1) {
                rule.unique = true;
            }
            return rule;
        }
        if (ratio((v) => isValidIsoDate(v)) >= 0.7) {
            rule.format = 'date';
            return rule;
        }
        if (ratio((v) => URL_REGEX.test(v)) >= 0.7) {
            rule.format = 'url';
            return rule;
        }
        if (ratio((v) => PHONE_REGEX.test(v)) >= 0.7 && ratio((v) => !INT_REGEX.test(v) || v.length >= 9) >= 0.7) {
            rule.format = 'phone';
            return rule;
        }
        if (ratio((v) => INT_REGEX.test(v)) >= 0.7) {
            rule.type = 'integer';
            return rule;
        }
        if (ratio((v) => parseStrictNumber(v) !== null) >= 0.7) {
            rule.type = 'float';
            return rule;
        }
        if (ratio((v) => BOOL_VALUES.has(v.toLowerCase())) >= 0.8) {
            rule.type = 'boolean';
            return rule;
        }

        return rule;
    }

    function buildRuleRegistry() {
        const custom = new Map();
        return {
            register(name, fn) {
                custom.set(name, fn);
            },
            check(ruleName, param, value, column, rowNumber, context) {
                const checker = custom.get(ruleName) || ruleCheckers[ruleName];
                if (!checker) {
                    return `Aturan '${ruleName}' tidak dikenal.`;
                }
                return checker(param, value, column, rowNumber, context);
            },
        };
    }

    ns.rules = {
        RuleContext,
        buildRuleRegistry,
        createEmptyRule,
        toYamlConstraints,
        detectRuleForColumn,
        isValidIsoDate,
    };
})(typeof window !== 'undefined' ? window : globalThis);
