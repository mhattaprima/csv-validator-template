"""YAML configuration loader and validator."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import yaml

from csv_validator.models import PipelineConfig


class ConfigError(ValueError):
    """Raised when the YAML configuration file is missing or malformed."""


def load_config(config_path: str | Path) -> PipelineConfig:
    """Load and validate a pipeline configuration from a YAML file.

    Relative paths for ``file`` and ``output_dir`` are resolved relative to the
    YAML config file's parent directory so examples run reliably from any CWD.
    """
    path = Path(config_path).expanduser().resolve()
    if not path.is_file():
        raise ConfigError(f"File konfigurasi tidak ditemukan: {path}")

    try:
        raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    except yaml.YAMLError as exc:
        raise ConfigError(f"Format YAML tidak valid: {exc}") from exc

    if not isinstance(raw, dict):
        raise ConfigError("Isi file konfigurasi YAML harus berupa mapping (key: value).")

    file_value = raw.get("file")
    if not isinstance(file_value, str) or not file_value.strip():
        raise ConfigError("Field 'file' wajib diisi dengan path ke file CSV.")

    rules_value = raw.get("rules")
    if not isinstance(rules_value, dict) or not rules_value:
        raise ConfigError("Field 'rules' wajib diisi dan berisi minimal satu kolom.")

    normalized_rules: dict[str, dict[str, Any]] = {}
    for column, constraints in rules_value.items():
        if not isinstance(column, str) or not column.strip():
            raise ConfigError("Nama kolom di dalam 'rules' harus berupa teks non-kosong.")
        if not isinstance(constraints, dict):
            raise ConfigError(
                f"Aturan untuk kolom '{column}' harus berupa mapping (key: value)."
            )
        normalized_rules[column.strip()] = dict(constraints)

    base_dir = path.parent
    input_path = Path(file_value.strip())
    if not input_path.is_absolute():
        input_path = (base_dir / input_path).resolve()

    output_raw = raw.get("output_dir", "output")
    if not isinstance(output_raw, str) or not output_raw.strip():
        raise ConfigError("Field 'output_dir' harus berupa teks path folder.")
    output_dir = Path(output_raw.strip())
    if not output_dir.is_absolute():
        output_dir = (base_dir / output_dir).resolve()

    delimiter = raw.get("delimiter", ",")
    if not isinstance(delimiter, str) or len(delimiter) != 1:
        raise ConfigError("Field 'delimiter' harus berupa tepat satu karakter (mis. ',' atau ';').")

    encoding = raw.get("encoding", "utf-8-sig")
    if not isinstance(encoding, str) or not encoding.strip():
        raise ConfigError("Field 'encoding' harus berupa nama encoding yang valid.")

    title = raw.get("title", f"Laporan Validasi — {input_path.name}")
    if not isinstance(title, str) or not title.strip():
        raise ConfigError("Field 'title' harus berupa teks non-kosong.")

    strict_columns = raw.get("strict_columns", False)
    if not isinstance(strict_columns, bool):
        raise ConfigError("Field 'strict_columns' harus berupa boolean (true/false).")

    return PipelineConfig(
        title=title.strip(),
        input_path=input_path,
        output_dir=output_dir,
        rules=normalized_rules,
        delimiter=delimiter,
        encoding=encoding.strip(),
        strict_columns=strict_columns,
    )
