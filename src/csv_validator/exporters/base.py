"""Abstract exporter contract (OCP, LSP, DIP)."""

from __future__ import annotations

from abc import ABC, abstractmethod
from pathlib import Path

from csv_validator.models import ValidationResult


class ReportExporter(ABC):
    """Writes one artifact derived from a ValidationResult."""

    filename: str

    @abstractmethod
    def export(self, result: ValidationResult, output_dir: Path) -> Path:
        """Write output inside ``output_dir`` and return the created file path."""
