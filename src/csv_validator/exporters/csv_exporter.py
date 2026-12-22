"""CSV exporters for clean data rows and validation error reports."""

from __future__ import annotations

import csv
from pathlib import Path

from csv_validator.exporters.base import ReportExporter
from csv_validator.models import ValidationResult


class CleanRowsCsvExporter(ReportExporter):
    """Exports only rows that passed every validation rule."""

    filename = "clean.csv"

    def export(self, result: ValidationResult, output_dir: Path) -> Path:
        output_dir.mkdir(parents=True, exist_ok=True)
        destination = output_dir / self.filename

        with destination.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(handle, fieldnames=result.headers)
            writer.writeheader()
            for row in result.valid_rows:
                writer.writerow(row)

        return destination


class ErrorsCsvExporter(ReportExporter):
    """Exports detailed cell-level validation errors."""

    filename = "errors.csv"

    def export(self, result: ValidationResult, output_dir: Path) -> Path:
        output_dir.mkdir(parents=True, exist_ok=True)
        destination = output_dir / self.filename

        with destination.open("w", encoding="utf-8", newline="") as handle:
            writer = csv.DictWriter(
                handle,
                fieldnames=["row_number", "column", "rule", "value", "message"],
            )
            writer.writeheader()
            for issue in result.issues:
                writer.writerow(issue.to_dict())

        return destination
