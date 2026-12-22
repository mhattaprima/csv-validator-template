"""Command-line interface orchestrating config loading, validation, and exports."""

from __future__ import annotations

import argparse
import sys
from collections.abc import Sequence
from dataclasses import replace
from pathlib import Path

from csv_validator.config import ConfigError, load_config
from csv_validator.engine import ValidationEngine
from csv_validator.exporters.base import ReportExporter
from csv_validator.exporters.csv_exporter import CleanRowsCsvExporter, ErrorsCsvExporter
from csv_validator.exporters.html_exporter import HtmlReportExporter
from csv_validator.exporters.json_exporter import SummaryJsonExporter
from csv_validator.io.csv_reader import CsvReadError


def default_exporters() -> list[ReportExporter]:
    return [
        CleanRowsCsvExporter(),
        ErrorsCsvExporter(),
        SummaryJsonExporter(),
        HtmlReportExporter(),
    ]


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="csv-validator",
        description="Validasi file CSV berdasarkan rules.yaml dan buat laporan otomatis.",
    )
    parser.add_argument(
        "--config",
        required=True,
        help="Path menuju file konfigurasi YAML (mis. examples/peserta_turnamen/rules.yaml).",
    )
    parser.add_argument(
        "--input",
        dest="input_override",
        help="Opsional: ganti path file CSV dari konfigurasi.",
    )
    parser.add_argument(
        "--output-dir",
        dest="output_override",
        help="Opsional: ganti folder output hasil laporan.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Keluar dengan kode 2 bila ditemukan minimal 1 error validasi (cocok untuk CI).",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    try:
        config = load_config(args.config)
        if args.input_override:
            config = replace(config, input_path=Path(args.input_override).expanduser().resolve())
        if args.output_override:
            config = replace(config, output_dir=Path(args.output_override).expanduser().resolve())

        engine = ValidationEngine()
        result = engine.validate_file(config)
    except (ConfigError, CsvReadError, ValueError) as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    created = [exporter.export(result, config.output_dir) for exporter in default_exporters()]

    print(f"=== {result.title} ===")
    print(f"Total baris   : {result.total_rows}")
    print(f"Valid         : {result.valid_count} ({result.valid_rate}%)")
    print(f"Bermasalah    : {result.invalid_count} ({result.error_count} error sel)")
    print("File output   :")
    for path in created:
        print(f"  - {path}")

    if args.strict and result.error_count > 0:
        return 2
    return 0
