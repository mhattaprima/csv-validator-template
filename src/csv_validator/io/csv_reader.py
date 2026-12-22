"""Safe CSV reader handling UTF-8/BOM encodings and clean cell trimming."""

from __future__ import annotations

import csv
from pathlib import Path


class CsvReadError(ValueError):
    """Raised when the input CSV file cannot be read or lacks a header row."""


def read_csv_rows(
    path: Path,
    delimiter: str = ",",
    encoding: str = "utf-8-sig",
) -> tuple[list[str], list[dict[str, str]]]:
    """Read CSV headers and normalized rows (trimmed strings)."""
    if not path.is_file():
        raise CsvReadError(f"File CSV tidak ditemukan: {path}")

    try:
        with path.open("r", encoding=encoding, newline="") as handle:
            reader = csv.DictReader(handle, delimiter=delimiter)
            if not reader.fieldnames:
                raise CsvReadError(f"File CSV tidak memiliki baris header: {path}")

            headers = [name.strip() for name in reader.fieldnames]
            rows: list[dict[str, str]] = []

            for raw_row in reader:
                cleaned: dict[str, str] = {}
                for raw_key, raw_value in raw_row.items():
                    if raw_key is None:
                        continue
                    key = raw_key.strip()
                    cleaned[key] = (raw_value or "").strip()
                rows.append(cleaned)
    except UnicodeDecodeError as exc:
        raise CsvReadError(f"Gagal membaca encoding '{encoding}' pada {path}: {exc}") from exc

    return headers, rows
