"""Core CSV validation engine orchestrating rules via DIP and OCP."""

from __future__ import annotations

from datetime import datetime, timezone

from csv_validator.analyzer import DatasetAnalyzer
from csv_validator.io.csv_reader import read_csv_rows
from csv_validator.models import PipelineConfig, ValidationIssue, ValidationResult
from csv_validator.rules.base import RuleContext, ValidationRule
from csv_validator.rules.registry import RuleRegistry, create_default_registry


class ValidationEngine:
    """Runs configured ValidationRule instances over a CSV dataset."""

    def __init__(
        self,
        registry: RuleRegistry | None = None,
        analyzer: DatasetAnalyzer | None = None,
    ) -> None:
        self.registry = registry or create_default_registry()
        self.analyzer = analyzer or DatasetAnalyzer()

    def validate_file(self, config: PipelineConfig) -> ValidationResult:
        headers, rows = read_csv_rows(
            config.input_path,
            delimiter=config.delimiter,
            encoding=config.encoding,
        )
        return self.validate_rows(config, headers, rows)

    def validate_rows(
        self,
        config: PipelineConfig,
        headers: list[str],
        rows: list[dict[str, str]],
    ) -> ValidationResult:
        issues: list[ValidationIssue] = []

        # Validate schema presence before row checks.
        missing_columns = [col for col in config.rules if col not in headers]
        for col in missing_columns:
            issues.append(
                ValidationIssue(
                    row_number=1,
                    column=col,
                    rule="schema",
                    value="",
                    message=f"Kolom wajib '{col}' tidak ditemukan di header CSV.",
                )
            )

        if config.strict_columns:
            extra_columns = [col for col in headers if col not in config.rules]
            for col in extra_columns:
                issues.append(
                    ValidationIssue(
                        row_number=1,
                        column=col,
                        rule="strict_columns",
                        value="",
                        message=f"Kolom tak terduga '{col}' tidak terdaftar di konfigurasi rules.",
                    )
                )

        compiled_rules: dict[str, list[ValidationRule]] = {
            column: self.registry.build_for_column(constraints)
            for column, constraints in config.rules.items()
            if column in headers
        }

        context = RuleContext()
        valid_rows: list[dict[str, str]] = []
        invalid_row_numbers: list[int] = []

        for index, row in enumerate(rows):
            # CSV row 1 is header; first data row is row 2 (matches spreadsheet viewers).
            csv_row_number = index + 2
            row_has_error = bool(missing_columns)

            for column, rules in compiled_rules.items():
                value = row.get(column, "")
                for rule in rules:
                    message = rule.check(value, column, csv_row_number, context)
                    if message is not None:
                        row_has_error = True
                        issues.append(
                            ValidationIssue(
                                row_number=csv_row_number,
                                column=column,
                                rule=rule.name,
                                value=value,
                                message=message,
                            )
                        )

            if row_has_error:
                invalid_row_numbers.append(csv_row_number)
            else:
                valid_rows.append(row)

        summaries = self.analyzer.analyze(headers, rows)
        generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

        return ValidationResult(
            title=config.title,
            source_file=config.input_path.name,
            generated_at=generated_at,
            headers=headers,
            total_rows=len(rows),
            valid_rows=valid_rows,
            invalid_row_numbers=invalid_row_numbers,
            issues=issues,
            column_summaries=summaries,
        )
