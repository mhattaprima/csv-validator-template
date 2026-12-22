"""JSON summary exporter for automation and downstream tooling."""

from __future__ import annotations

import json
from pathlib import Path

from csv_validator.exporters.base import ReportExporter
from csv_validator.models import ValidationResult


class SummaryJsonExporter(ReportExporter):
    """Exports dataset summary metrics and validation issues as UTF-8 JSON."""

    filename = "summary.json"

    def export(self, result: ValidationResult, output_dir: Path) -> Path:
        output_dir.mkdir(parents=True, exist_ok=True)
        destination = output_dir / self.filename
        payload = json.dumps(result.to_summary_dict(), indent=2, ensure_ascii=False)
        destination.write_text(payload + "\n", encoding="utf-8")
        return destination
