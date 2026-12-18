# Data methodology and limits

## Scope

Analysis is limited to California, 1 June-31 October, for 2020-2024. The unit of place is the 2020 Census tract. The unit of time is the local calendar day in Pacific Time. A full study window has 765 dates (153 per year).

## Source inputs

| Source | Role | Key fields |
| --- | --- | --- |
| EPA AQS daily files | Measured PM2.5 at monitors | `Date Local`, `Arithmetic Mean`, `Latitude`, `Longitude`, `AQI` |
| NOAA HMS smoke polygons | Satellite-interpreted smoke presence/density | valid date, density, polygon geometry |
| CDC/ATSDR SVI 2022 | Tract-level social vulnerability | tract GEOID, overall SVI percentile/rank |
| Census TIGER/Line 2020 | California tract geometry | GEOID, polygon geometry |

Authoritative locations are EPA AQS AirData downloads, NOAA's HMS Smoke Polygon archive, CDC/ATSDR SVI data downloads, and Census TIGER/Line `tl_2020_06_tract.zip`.

## Derived fields

- `pm25_ug_m3`: daily monitor arithmetic mean, in micrograms per cubic meter. Do not infer this from a plume.
- `plume_density`: HMS category (light, medium, dense) assigned only where a tract intersects a smoke polygon. It describes possible smoke aloft, not measured ground-level concentration.
- `nearest_monitor_km`: tract-centroid distance to the nearest reporting monitor for that date.
- `coverage_flag`: `near`, `distant`, or `none`; the dashboard uses the numeric nearest-monitor distance to show whether a record is within the 50 km statewide rule, beyond it, or has no reporting monitor.
- `svi_quartile`: California tract SVI percentile ranked into four equal-sized groups. Keep the raw SVI field alongside the quartile.
- `smoke_day`: a transparent, documented threshold rule using both a plume intersection and monitor data when available. The production threshold must be stated in the UI and analysis report.
- `smoke_wave`: a repeated-smoke run of two or more consecutive monitor-supported smoke days within one study season. The dashboard reports both the selected-place count and the statewide mean number of runs by SVI quartile.

## Required processing decisions

1. Filter AQS to parameter code 88101 and valid daily records; keep monitor identifier and QA metadata.
2. Reproject all geometry to a distance-appropriate CRS before computing distances/intersections.
3. Join observations to tracts by spatial operation; preserve one-to-many monitor/tract relationships instead of filling missing tracts with zero.
4. Convert date boundaries consistently to Pacific Time and record missing HMS/AQS days.
5. Store separate `measured_pm25`, `plume_presence`, and `coverage_flag` columns. No blended "exposure" value should obscure their different evidentiary status.
6. Report the number of monitored and unmonitored tracts for each comparison. Error bars in both statewide charts show bootstrap confidence intervals for the mean, not individual risk or tract-to-tract spread.

## Interpretation limits

Monitor spacing is uneven; distance is an uncertainty cue, not an estimate of error. HMS polygons are hand-drawn from satellite imagery, can be at any altitude, and indicate possible smoke rather than ground-level concentration. SVI describes community vulnerability, not an individual's exposure or health outcome. Associations in this project are descriptive and do not establish causation.

## Analytical extract used by the dashboard

`data/processed/dashboard-data.json` is the deployable analytical extract. It covers all 765 June-October dates in 2020-2024, joins 9,109 California 2020 Census tracts to CDC/ATSDR SVI 2022, and retains source-file SHA-256 hashes. The map displays six real, selected tract centroids for readable interaction; both SVI comparison charts summarize every matched tract.

The documented smoke-day rule is: an HMS plume intersects the tract, the nearest same-day reporting AQS monitor is within 50 km, and that monitor reports PM2.5 at or above 12 µg/m³. Tracts farther than 50 km from a reporting monitor, or without one, are not treated as supported smoke days. The chart intervals are 95% bootstrap percentile intervals from 300 tract resamples, seed 20261118. This does not turn monitor PM2.5 into a tract-level measurement.

`quartile_summary` averages every matched tract. Tracts that rarely have a monitor within 50 km still contribute zeros on the dates they cannot support. `coverage_quartile_summary` repeats the smoke-day and repeated-run means, with the same bootstrap settings, only for tracts that have a reporting monitor within 50 km on at least 90% of the 765 study dates. The other tracts in each quartile are counted as low coverage and are left out of those means. That split is descriptive. It uses the same smoke-day rule and does not assign exposure to an unmonitored tract.
