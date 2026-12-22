"""Abstract base contract and context for validation rules (OCP, LSP, ISP, DIP)."""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections import defaultdict


class RuleContext:
    """Per-validation-run context shared across stateful rules (e.g. uniqueness)."""

    def __init__(self) -> None:
        self._seen: dict[str, dict[str, int]] = defaultdict(dict)

    def register_and_find_duplicate(
        self, column: str, normalized_value: str, row_number: int
    ) -> int | None:
        """Record a normalized value and return the first row number if already seen."""
        seen_in_col = self._seen[column]
        if normalized_value in seen_in_col:
            return seen_in_col[normalized_value]
        seen_in_col[normalized_value] = row_number
        return None


class ValidationRule(ABC):
    """Single focused rule evaluating one cell value."""

    name: str

    @abstractmethod
    def check(self, value: str, column: str, row_number: int, context: RuleContext) -> str | None:
        """Return an error message string when invalid, or ``None`` when valid."""
