"""Unit tests for built-in validation rules and RuleRegistry extensibility (OCP)."""

import pytest

from csv_validator.rules.base import RuleContext, ValidationRule
from csv_validator.rules.builtin import (
    AllowedRule,
    FormatRule,
    MaxLengthRule,
    MaxRule,
    MinLengthRule,
    MinRule,
    RegexRule,
    RequiredRule,
    TypeRule,
    UniqueRule,
)
from csv_validator.rules.registry import create_default_registry


def test_required_rule() -> None:
    ctx = RuleContext()
    rule = RequiredRule(True)
    assert rule.check("", "nama", 2, ctx) is not None
    assert rule.check("Budi", "nama", 2, ctx) is None


def test_type_and_numeric_bounds_rules() -> None:
    ctx = RuleContext()
    assert TypeRule("integer").check("17", "umur", 2, ctx) is None
    assert TypeRule("integer").check("17.5", "umur", 2, ctx) is not None
    assert TypeRule("float").check("3.14", "skor", 2, ctx) is None
    assert TypeRule("boolean").check("ya", "aktif", 2, ctx) is None
    assert TypeRule("boolean").check("mungkin", "aktif", 2, ctx) is not None
    assert MinRule(10).check("9", "umur", 2, ctx) is not None
    assert MinRule(10).check("10", "umur", 2, ctx) is None
    assert MaxRule(20).check("21", "umur", 2, ctx) is not None
    assert MaxRule(20).check("", "umur", 2, ctx) is None


def test_length_format_allowed_regex_rules() -> None:
    ctx = RuleContext()
    assert MinLengthRule(3).check("ab", "nama", 2, ctx) is not None
    assert MaxLengthRule(3).check("abcd", "nama", 2, ctx) is not None
    assert FormatRule("email").check("budi@test.id", "email", 2, ctx) is None
    assert FormatRule("email").check("budi-salah", "email", 2, ctx) is not None
    assert FormatRule("date").check("2026-12-22", "tgl", 2, ctx) is None
    assert FormatRule("date").check("22/12/2026", "tgl", 2, ctx) is not None
    assert FormatRule("url").check("https://example.com", "web", 2, ctx) is None
    assert FormatRule("phone").check("081234567890", "hp", 2, ctx) is None
    assert AllowedRule(["MLBB", "Futsal"]).check("MLBB", "kat", 2, ctx) is None
    assert AllowedRule(["MLBB", "Futsal"]).check("Fustal", "kat", 2, ctx) is not None
    assert RegexRule(r"^BZ-\d{3}$").check("BZ-001", "kode", 2, ctx) is None
    assert RegexRule(r"^BZ-\d{3}$").check("BZ-1", "kode", 2, ctx) is not None


def test_unique_rule_is_case_insensitive() -> None:
    ctx = RuleContext()
    rule = UniqueRule(True)
    assert rule.check("Budi@Mail.com", "email", 2, ctx) is None
    assert rule.check("budi@mail.com", "email", 5, ctx) is not None


def test_registry_supports_custom_rule_plugin() -> None:
    class EvenRule(ValidationRule):
        name = "even"

        def check(
            self, value: str, column: str, row_number: int, context: RuleContext
        ) -> str | None:
            if value != "" and int(value) % 2 != 0:
                return "Harus genap."
            return None

    registry = create_default_registry()
    registry.register("even", lambda _: EvenRule())
    custom = registry.build("even", True)

    assert custom.check("4", "angka", 2, RuleContext()) is None
    assert custom.check("3", "angka", 2, RuleContext()) == "Harus genap."

    with pytest.raises(ValueError, match="tidak dikenal"):
        registry.build("nonexistent_rule", True)
