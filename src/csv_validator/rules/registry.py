"""Extensible registry mapping YAML rule names to ValidationRule instances (OCP)."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from csv_validator.rules.base import ValidationRule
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

RuleFactory = Callable[[Any], ValidationRule]


class RuleRegistry:
    """Registry allowing new validation rules to be plugged in without modifying the engine."""

    def __init__(self) -> None:
        self._factories: dict[str, RuleFactory] = {}

    def register(self, rule_name: str, factory: RuleFactory) -> None:
        self._factories[rule_name] = factory

    def build(self, rule_name: str, parameter: Any) -> ValidationRule:
        if rule_name not in self._factories:
            available = ", ".join(sorted(self._factories))
            raise ValueError(
                f"Aturan '{rule_name}' tidak dikenal. Aturan yang tersedia: {available}."
            )
        return self._factories[rule_name](parameter)

    def build_for_column(self, constraints: dict[str, Any]) -> list[ValidationRule]:
        return [self.build(name, param) for name, param in constraints.items()]

    @property
    def available_rules(self) -> list[str]:
        return sorted(self._factories)


def create_default_registry() -> RuleRegistry:
    """Create a RuleRegistry preloaded with all built-in validation rules."""
    registry = RuleRegistry()
    registry.register("required", lambda enabled: RequiredRule(bool(enabled)))
    registry.register("type", lambda expected: TypeRule(str(expected)))
    registry.register("min", lambda minimum: MinRule(minimum))
    registry.register("max", lambda maximum: MaxRule(maximum))
    registry.register("min_length", lambda length: MinLengthRule(int(length)))
    registry.register("max_length", lambda length: MaxLengthRule(int(length)))
    registry.register("format", lambda fmt: FormatRule(str(fmt)))
    registry.register("allowed", lambda values: AllowedRule(values))
    registry.register("regex", lambda pattern: RegexRule(str(pattern)))
    registry.register("unique", lambda enabled: UniqueRule(bool(enabled)))
    return registry
