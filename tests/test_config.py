"""Tests for YAML configuration loading and validation."""

from pathlib import Path

import pytest

from csv_validator.config import ConfigError, load_config


def test_loads_valid_config_and_resolves_relative_paths(tmp_path: Path) -> None:
    cfg_file = tmp_path / "rules.yaml"
    cfg_file.write_text(
        "title: Uji Config\n"
        "file: data.csv\n"
        "output_dir: hasil\n"
        "delimiter: ';'\n"
        "strict_columns: true\n"
        "rules:\n"
        "  nama:\n"
        "    required: true\n",
        encoding="utf-8",
    )

    cfg = load_config(cfg_file)

    assert cfg.title == "Uji Config"
    assert cfg.input_path == (tmp_path / "data.csv").resolve()
    assert cfg.output_dir == (tmp_path / "hasil").resolve()
    assert cfg.delimiter == ";"
    assert cfg.strict_columns is True
    assert cfg.rules == {"nama": {"required": True}}


def test_rejects_missing_file(tmp_path: Path) -> None:
    with pytest.raises(ConfigError, match="tidak ditemukan"):
        load_config(tmp_path / "hilang.yaml")


@pytest.mark.parametrize(
    ("content", "match"),
    [
        ("[]", "mapping"),
        ("rules:\n  a:\n    required: true\n", "file"),
        ("file: data.csv\n", "rules"),
        ("file: data.csv\ndelimiter: ',,'\nrules:\n  a:\n    required: true\n", "delimiter"),
    ],
)
def test_rejects_malformed_config(tmp_path: Path, content: str, match: str) -> None:
    cfg_file = tmp_path / "bad.yaml"
    cfg_file.write_text(content, encoding="utf-8")

    with pytest.raises(ConfigError, match=match):
        load_config(cfg_file)
