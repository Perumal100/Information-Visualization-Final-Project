"""Unit tests for quartile summaries. They use synthetic counts only."""
from __future__ import annotations

import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from quartile_summaries import (  # noqa: E402
    BOOTSTRAP_REPLICATES,
    bootstrap_interval,
    coverage_quartile_summary,
    quartile_summary,
)


class QuartileSummaryTests(unittest.TestCase):
    def test_bootstrap_interval_is_reproducible_and_brackets_the_mean(self) -> None:
        values = np.arange(20, dtype=float)
        first = bootstrap_interval(values, np.random.default_rng(20261118))
        second = bootstrap_interval(values, np.random.default_rng(20261118))
        self.assertEqual(first, second)
        self.assertLessEqual(first[0], float(values.mean()))
        self.assertGreaterEqual(first[1], float(values.mean()))
        self.assertEqual(BOOTSTRAP_REPLICATES, 300)

    def test_quartile_means_match_group_averages(self) -> None:
        counts = np.array([10, 30, 5, 15, 20, 40, 7, 17], dtype=float)
        runs = np.array([1, 3, 0, 2, 2, 4, 1, 2], dtype=float)
        quartiles = np.array([1, 1, 2, 2, 3, 3, 4, 4])
        rows = quartile_summary(counts, runs, quartiles, np.random.default_rng(20261118))
        self.assertEqual([row["quartile"] for row in rows], [1, 2, 3, 4])
        self.assertEqual([row["tract_count"] for row in rows], [2, 2, 2, 2])
        self.assertEqual(rows[0]["mean_smoke_days"], 20.0)
        self.assertEqual(rows[0]["mean_smoke_waves"], 2.0)
        self.assertEqual(rows[3]["mean_smoke_days"], 12.0)
        self.assertLessEqual(rows[0]["ci_low"], rows[0]["mean_smoke_days"])
        self.assertGreaterEqual(rows[0]["ci_high"], rows[0]["mean_smoke_days"])

    def test_well_covered_threshold_is_ninety_percent_of_dates(self) -> None:
        # 10 dates: 9 near days is exactly 90% and counts as well covered; 8 does not.
        counts = np.array([4, 0, 9, 1], dtype=float)
        runs = np.array([1, 0, 2, 0], dtype=float)
        quartiles = np.array([1, 1, 4, 4])
        near_days = np.array([9, 8, 10, 0])
        summary = coverage_quartile_summary(counts, runs, quartiles, near_days, 10, np.random.default_rng(20261118))
        groups = {row["quartile"]: row for row in summary["groups"]}
        self.assertEqual(summary["min_near_fraction"], 0.9)
        self.assertEqual(groups[1]["well_covered_tracts"], 1)
        self.assertEqual(groups[1]["low_coverage_tracts"], 1)
        self.assertEqual(groups[1]["well_covered_mean_smoke_days"], 4.0)
        self.assertEqual(groups[1]["low_coverage_mean_smoke_days"], 0.0)
        self.assertEqual(groups[4]["well_covered_tracts"], 1)
        self.assertEqual(groups[4]["low_coverage_tracts"], 1)
        self.assertEqual(groups[4]["well_covered_mean_smoke_days"], 9.0)
        self.assertEqual(groups[2]["well_covered_tracts"], 0)
        self.assertEqual(groups[2]["low_coverage_tracts"], 0)
        self.assertEqual(groups[2]["well_covered_mean_smoke_days"], 0.0)

    def test_small_groups_return_finite_intervals(self) -> None:
        counts = np.array([6.0])
        runs = np.array([2.0])
        quartiles = np.array([4])
        rows = quartile_summary(counts, runs, quartiles, np.random.default_rng(20261118))
        q4 = rows[3]
        self.assertEqual(q4["tract_count"], 1)
        self.assertEqual(q4["mean_smoke_days"], 6.0)
        self.assertEqual(q4["ci_low"], 6.0)
        self.assertEqual(q4["ci_high"], 6.0)
        self.assertEqual(rows[0]["tract_count"], 0)
        self.assertEqual(rows[0]["ci_low"], 0.0)
        self.assertTrue(np.isfinite(q4["wave_ci_high"]))


if __name__ == "__main__":
    unittest.main()
