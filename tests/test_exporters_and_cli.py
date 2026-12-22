"""Integration tests for exporters (including XSS escaping) and CLI."""

import csv
import json
from pathlib import Path

from csv_validator.cli import main
from csv_validator.exporters.html_exporter import HtmlReportExporter
from csv_validator.models import ColumnSummary, ValidationIssue, ValidationResult

ROOT_DIR = Path(__file__).resolve().parent.parent


def test_html_exporter_escapes_untrusted_values(tmp_path: Path) -> None:
    result = ValidationResult(
        title="Uji <script>alert(1)</script>",
        source_file="data.csv",
        generated_at="2026-12-22 12:00 UTC",
        headers=["nama"],
        total_rows=1,
        valid_rows=[],
        invalid_row_numbers=[2],
        issues=[
            ValidationIssue(
                row_number=2,
                column="nama",
                rule="regex",
                value="<img src=x onerror=alert(1)>",
                message="Invalid <tag>",
            )
        ],
        column_summaries=[
            ColumnSummary(column="nama", non_empty_count=1, empty_count=0, unique_count=1)
        ],
    )

    out_path = HtmlReportExporter().export(result, tmp_path)
    content = out_path.read_text(encoding="utf-8")
    assert "<script>alert(1)</script>" not in content
    assert "<img src=x onerror=alert(1)>" not in content
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in content


def test_cli_generates_all_outputs_for_bundled_examples(tmp_path: Path) -> None:
    peserta_cfg = ROOT_DIR / "examples" / "peserta_turnamen" / "rules.yaml"
    out_dir = tmp_path / "peserta_out"

    exit_code = main(["--config", str(peserta_cfg), "--output-dir", str(out_dir)])
    assert exit_code == 0

    for filename in ("clean.csv", "errors.csv", "summary.json", "report.html"):
        assert (out_dir / filename).is_file()

    with (out_dir / "clean.csv").open("r", encoding="utf-8") as handle:
        clean_rows = list(csv.DictReader(handle))
    assert len(clean_rows) == 3

    summary = json.loads((out_dir / "summary.json").read_text(encoding="utf-8"))
    assert summary["total_rows"] == 8
    assert summary["valid_rows"] == 3
    assert summary["invalid_rows"] == 5

    strict_code = main(
        ["--config", str(peserta_cfg), "--output-dir", str(out_dir), "--strict"]
    )
    assert strict_code == 2
