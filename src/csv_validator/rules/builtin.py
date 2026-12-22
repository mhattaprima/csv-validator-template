"""Built-in CSV cell validation rules."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Any

from csv_validator.rules.base import RuleContext, ValidationRule

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
URL_REGEX = re.compile(r"^https?://[^\s/$.?#].[^\s]*$", re.IGNORECASE)
PHONE_REGEX = re.compile(r"^\+?[0-9][0-9\-\s]{6,18}[0-9]$")
BOOL_VALUES = {"true", "false", "1", "0", "ya", "tidak", "yes", "no"}


def _parse_float(value: str) -> float | None:
    try:
        return float(value)
    except ValueError:
        return None


class RequiredRule(ValidationRule):
    name = "required"

    def __init__(self, enabled: bool) -> None:
        self.enabled = enabled

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if self.enabled and value == "":
            return "Kolom wajib diisi (tidak boleh kosong)."
        return None


class TypeRule(ValidationRule):
    name = "type"

    def __init__(self, expected_type: str) -> None:
        normalized = str(expected_type).strip().lower()
        allowed_types = {"integer", "int", "float", "number", "boolean", "bool", "string", "str"}
        if normalized not in allowed_types:
            raise ValueError(f"Tipe data tidak dikenal pada rule 'type': '{expected_type}'.")
        self.expected_type = normalized

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value == "":
            return None

        if self.expected_type in {"integer", "int"}:
            if not re.fullmatch(r"-?\d+", value):
                return f"Harus berupa bilangan bulat (integer), bukan '{value}'."
        elif self.expected_type in {"float", "number"}:
            if _parse_float(value) is None:
                return f"Harus berupa angka, bukan '{value}'."
        elif self.expected_type in {"boolean", "bool"} and value.lower() not in BOOL_VALUES:
            return f"Harus berupa boolean (true/false/ya/tidak/1/0), bukan '{value}'."
        return None


class MinRule(ValidationRule):
    name = "min"

    def __init__(self, minimum: float | int) -> None:
        self.minimum = float(minimum)

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value == "":
            return None
        parsed = _parse_float(value)
        if parsed is None:
            return f"Tidak bisa cek batas minimum karena '{value}' bukan angka."
        if parsed < self.minimum:
            return f"Nilai {value} lebih kecil dari batas minimum ({self.minimum:g})."
        return None


class MaxRule(ValidationRule):
    name = "max"

    def __init__(self, maximum: float | int) -> None:
        self.maximum = float(maximum)

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value == "":
            return None
        parsed = _parse_float(value)
        if parsed is None:
            return f"Tidak bisa cek batas maksimum karena '{value}' bukan angka."
        if parsed > self.maximum:
            return f"Nilai {value} melebihi batas maksimum ({self.maximum:g})."
        return None


class MinLengthRule(ValidationRule):
    name = "min_length"

    def __init__(self, length: int) -> None:
        self.length = int(length)

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value != "" and len(value) < self.length:
            return f"Panjang teks minimal {self.length} karakter (saat ini {len(value)})."
        return None


class MaxLengthRule(ValidationRule):
    name = "max_length"

    def __init__(self, length: int) -> None:
        self.length = int(length)

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value != "" and len(value) > self.length:
            return f"Panjang teks maksimal {self.length} karakter (saat ini {len(value)})."
        return None


class FormatRule(ValidationRule):
    name = "format"

    def __init__(self, format_name: str) -> None:
        normalized = str(format_name).strip().lower()
        if normalized not in {"email", "date", "url", "phone"}:
            raise ValueError(f"Format tidak dikenal pada rule 'format': '{format_name}'.")
        self.format_name = normalized

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value == "":
            return None

        if self.format_name == "email" and not EMAIL_REGEX.match(value):
            return f"Format email tidak valid: '{value}'."
        if self.format_name == "url" and not URL_REGEX.match(value):
            return f"Format URL tidak valid: '{value}'."
        if self.format_name == "phone" and not PHONE_REGEX.match(value):
            return f"Format nomor telepon tidak valid: '{value}'."
        if self.format_name == "date":
            try:
                datetime.strptime(value, "%Y-%m-%d")
            except ValueError:
                return f"Format tanggal harus YYYY-MM-DD, bukan '{value}'."
        return None


class AllowedRule(ValidationRule):
    name = "allowed"

    def __init__(self, values: list[Any]) -> None:
        if not isinstance(values, list) or not values:
            raise ValueError("Rule 'allowed' harus berupa daftar (list) non-kosong.")
        self.allowed_values = [str(item) for item in values]
        self._lookup = set(self.allowed_values)

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value != "" and value not in self._lookup:
            choices = ", ".join(self.allowed_values)
            return f"Nilai '{value}' tidak ada di daftar yang diizinkan ({choices})."
        return None


class RegexRule(ValidationRule):
    name = "regex"

    def __init__(self, pattern: str) -> None:
        self.pattern_text = str(pattern)
        try:
            self.compiled = re.compile(self.pattern_text)
        except re.error as exc:
            raise ValueError(f"Pola regex tidak valid '{pattern}': {exc}") from exc

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if value != "" and not self.compiled.fullmatch(value):
            return f"Nilai '{value}' tidak sesuai pola regex '{self.pattern_text}'."
        return None


class UniqueRule(ValidationRule):
    name = "unique"

    def __init__(self, enabled: bool) -> None:
        self.enabled = enabled

    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        if not self.enabled or value == "":
            return None
        first_row = context.register_and_find_duplicate(column, value.lower(), row_number)
        if first_row is not None:
            return f"Nilai duplikat '{value}' (sudah muncul di baris {first_row})."
        return None
