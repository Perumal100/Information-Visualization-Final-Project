"""Statewide SVI quartile summaries for the dashboard extract.

The smoke-day rule, 50 km monitor limit, 12 µg/m³ threshold, bootstrap seed,
and replicate count stay in the dataset builder. This module only averages
tract-level counts that the builder has already computed. Published
``quartile_summary`` rows use every matched tract. ``coverage_quartile_summary``
repeats the same summaries for tracts that have a reporting monitor within
50 km on at least 90% of study dates, and keeps the remaining tracts in a
separate low-coverage count.
"""
from __future__ import annotations

import numpy as np

BOOTSTRAP_REPLICATES = 300
MIN_NEAR_FRACTION = 0.9


def bootstrap_interval(values: np.ndarray, rng: np.random.Generator) -> tuple[float, float]:
    values = np.asarray(values, dtype=float)
    if values.size < 2:
        value = float(values[0]) if values.size else 0.0
        return value, value
    samples = rng.choice(values, size=(BOOTSTRAP_REPLICATES, values.size), replace=True).mean(axis=1)
    low, high = np.quantile(samples, [0.025, 0.975])
    return float(low), float(high)


def _rounded_mean(values: np.ndarray) -> float:
    if values.size == 0:
        return 0.0
    return round(float(values.mean()), 1)


def quartile_summary(counts: np.ndarray, runs: np.ndarray, quartiles: np.ndarray, rng: np.random.Generator) -> list[dict[str, float | int]]:
    counts = np.asarray(counts)
    runs = np.asarray(runs)
    quartiles = np.asarray(quartiles)
    rows: list[dict[str, float | int]] = []
    for quartile in (1, 2, 3, 4):
        mask = quartiles == quartile
        values = counts[mask].astype(float)
        waves = runs[mask].astype(float)
        low, high = bootstrap_interval(values, rng)
        wave_low, wave_high = bootstrap_interval(waves, rng)
        rows.append({
            "quartile": quartile,
            "mean_smoke_days": _rounded_mean(values),
            "ci_low": round(low, 1),
            "ci_high": round(high, 1),
            "mean_smoke_waves": _rounded_mean(waves),
            "wave_ci_low": round(wave_low, 1),
            "wave_ci_high": round(wave_high, 1),
            "tract_count": int(values.size),
        })
    return rows


def _well_covered(near_days: np.ndarray, n_dates: int) -> np.ndarray:
    # Integer comparison for "at least 90% of study dates" without a float cutoff.
    return np.asarray(near_days) * 10 >= int(n_dates) * 9


def coverage_quartile_summary(
    counts: np.ndarray,
    runs: np.ndarray,
    quartiles: np.ndarray,
    near_days: np.ndarray,
    n_dates: int,
    rng: np.random.Generator,
) -> dict[str, object]:
    counts = np.asarray(counts)
    runs = np.asarray(runs)
    quartiles = np.asarray(quartiles)
    well = _well_covered(near_days, n_dates)
    groups: list[dict[str, float | int]] = []
    for quartile in (1, 2, 3, 4):
        mask = quartiles == quartile
        well_mask = mask & well
        low_mask = mask & ~well
        values = counts[well_mask].astype(float)
        waves = runs[well_mask].astype(float)
        low, high = bootstrap_interval(values, rng)
        wave_low, wave_high = bootstrap_interval(waves, rng)
        low_values = counts[low_mask].astype(float)
        low_waves = runs[low_mask].astype(float)
        groups.append({
            "quartile": quartile,
            "well_covered_tracts": int(well_mask.sum()),
            "low_coverage_tracts": int(low_mask.sum()),
            "well_covered_mean_smoke_days": _rounded_mean(values),
            "well_covered_ci_low": round(low, 1),
            "well_covered_ci_high": round(high, 1),
            "well_covered_mean_smoke_waves": _rounded_mean(waves),
            "well_covered_wave_ci_low": round(wave_low, 1),
            "well_covered_wave_ci_high": round(wave_high, 1),
            "low_coverage_mean_smoke_days": _rounded_mean(low_values),
            "low_coverage_mean_smoke_waves": _rounded_mean(low_waves),
        })
    return {
        "rule": (
            "A tract is well covered when a reporting monitor is within 50 km on at least 90% of study dates. "
            "Smoke-day and repeated-run means, and their 95% bootstrap intervals, use only those tracts. "
            "Low-coverage tracts are counted separately and stay out of those means. "
            "A date beyond 50 km still cannot count as a smoke day. The comparison is descriptive."
        ),
        "min_near_fraction": MIN_NEAR_FRACTION,
        "dates": int(n_dates),
        "groups": groups,
    }
