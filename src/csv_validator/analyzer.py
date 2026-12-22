"""Dataset profiling & descriptive summary analyzer (SRP)."""

from __future__ import annotations

from collections import Counter
from statistics import mean

from csv_validator.models import ColumnSummary, NumericSummary


def _try_parse_numbers(values: list[str]) -> list[float] | None:
    if not values:
        return None
    parsed: list[float] = []
    for raw in values:
        try:
            parsed.append(float(raw))
        except ValueError:
            return None
    return parsed


class DatasetAnalyzer:
    """Computes column quality and distribution metrics for report summaries."""

    def __init__(self, top_n: int = 5) -> None:
        self.top_n = top_n

    def analyze(self, headers: list[str], rows: list[dict[str, str]]) -> list[ColumnSummary]:
        summaries: list[ColumnSummary] = []

        for column in headers:
            non_empty = [row.get(column, "") for row in rows if row.get(column, "") != ""]
            empty_count = len(rows) - len(non_empty)
            unique_count = len(set(non_empty))

            numbers = _try_parse_numbers(non_empty)
            numeric_summary = (
                NumericSummary(
                    count=len(numbers),
                    minimum=min(numbers),
                    maximum=max(numbers),
                    average=mean(numbers),
                )
                if numbers is not None
                else None
            )

            top_values = (
                []
                if numeric_summary is not None and unique_count > self.top_n
                else Counter(non_empty).most_common(self.top_n)
            )

            summaries.append(
                ColumnSummary(
                    column=column,
                    non_empty_count=len(non_empty),
                    empty_count=empty_count,
                    unique_count=unique_count,
                    numeric=numeric_summary,
                    top_values=top_values,
                )
            )

        return summaries
