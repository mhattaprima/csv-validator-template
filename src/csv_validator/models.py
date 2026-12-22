"""Domain data models for the CSV validation pipeline."""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any


@dataclass(frozen=True)
class ValidationIssue:
    """Single validation violation detected on a CSV cell."""

    row_number: int
    column: str
    rule: str
    value: str
    message: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "row_number": self.row_number,
            "column": self.column,
            "rule": self.rule,
            "value": self.value,
            "message": self.message,
        }


@dataclass(frozen=True)
class PipelineConfig:
    """Normalized configuration loaded from a YAML rules file."""

    title: str
    input_path: Path
    output_dir: Path
    rules: dict[str, dict[str, Any]]
    delimiter: str = ","
    encoding: str = "utf-8-sig"
    strict_columns: bool = False


@dataclass(frozen=True)
class NumericSummary:
    """Basic descriptive statistics for a numeric column."""

    count: int
    minimum: float
    maximum: float
    average: float

    def to_dict(self) -> dict[str, Any]:
        return {
            "count": self.count,
            "min": round(self.minimum, 2),
            "max": round(self.maximum, 2),
            "avg": round(self.average, 2),
        }


@dataclass(frozen=True)
class ColumnSummary:
    """Quality and distribution metrics for a single column."""

    column: str
    non_empty_count: int
    empty_count: int
    unique_count: int
    numeric: NumericSummary | None = None
    top_values: list[tuple[str, int]] = field(default_factory=list)

    def to_dict(self) -> dict[str, Any]:
        return {
            "column": self.column,
            "non_empty_count": self.non_empty_count,
            "empty_count": self.empty_count,
            "unique_count": self.unique_count,
            "numeric": self.numeric.to_dict() if self.numeric else None,
            "top_values": [{"value": val, "count": cnt} for val, cnt in self.top_values],
        }


@dataclass
class ValidationResult:
    """Full output of running the validation engine and dataset analyzer."""

    title: str
    source_file: str
    generated_at: str
    headers: list[str]
    total_rows: int
    valid_rows: list[dict[str, str]]
    invalid_row_numbers: list[int]
    issues: list[ValidationIssue]
    column_summaries: list[ColumnSummary]

    @property
    def valid_count(self) -> int:
        return len(self.valid_rows)

    @property
    def invalid_count(self) -> int:
        return len(self.invalid_row_numbers)

    @property
    def error_count(self) -> int:
        return len(self.issues)

    @property
    def valid_rate(self) -> float:
        if self.total_rows == 0:
            return 100.0
        return round((self.valid_count / self.total_rows) * 100, 1)

    def to_summary_dict(self) -> dict[str, Any]:
        return {
            "title": self.title,
            "source_file": self.source_file,
            "generated_at": self.generated_at,
            "total_rows": self.total_rows,
            "valid_rows": self.valid_count,
            "invalid_rows": self.invalid_count,
            "total_issues": self.error_count,
            "valid_rate_percent": self.valid_rate,
            "columns": [summary.to_dict() for summary in self.column_summaries],
            "issues": [issue.to_dict() for issue in self.issues],
        }
