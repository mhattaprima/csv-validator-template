"""Tests for CSV reading, validation engine, and dataset analyzer."""

from pathlib import Path

from csv_validator.engine import ValidationEngine
from csv_validator.models import PipelineConfig


def test_engine_handles_bom_and_aligns_spreadsheet_row_numbers(tmp_path: Path) -> None:
    csv_file = tmp_path / "sample.csv"
    csv_file.write_text(
        "nama,email,umur,kategori\n"
        "Budi,budi@test.id,17,MLBB\n"
        "Raka,salah-email,99,Fustal\n"
        "Dina,budi@test.id,16,MLBB\n",
        encoding="utf-8-sig",
    )

    config = PipelineConfig(
        title="Test Run",
        input_path=csv_file,
        output_dir=tmp_path / "out",
        rules={
            "nama": {"required": True},
            "email": {"required": True, "format": "email", "unique": True},
            "umur": {"type": "integer", "min": 12, "max": 25},
            "kategori": {"allowed": ["MLBB", "Futsal"]},
        },
    )

    result = ValidationEngine().validate_file(config)

    assert result.total_rows == 3
    assert result.valid_count == 1
    assert result.invalid_row_numbers == [3, 4]
    assert result.error_count == 4
    assert result.valid_rate == 33.3

    umur_summary = next(s for s in result.column_summaries if s.column == "umur")
    assert umur_summary.numeric is not None
    assert umur_summary.numeric.minimum == 16.0
    assert umur_summary.numeric.maximum == 99.0


def test_engine_reports_missing_and_strict_extra_columns(tmp_path: Path) -> None:
    csv_file = tmp_path / "extra.csv"
    csv_file.write_text("nama,catatan\nBudi,halo\n", encoding="utf-8")

    config = PipelineConfig(
        title="Schema Test",
        input_path=csv_file,
        output_dir=tmp_path / "out",
        strict_columns=True,
        rules={"nama": {"required": True}, "email": {"required": True}},
    )

    result = ValidationEngine().validate_file(config)
    issue_rules = {issue.rule for issue in result.issues}
    assert "schema" in issue_rules
    assert "strict_columns" in issue_rules
    assert result.valid_count == 0
