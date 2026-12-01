# Clearing the Air

An accessible, linked-view prototype for exploring **wildfire-smoke exposure and community vulnerability in California**. It implements the scope in the project abstract: June-October, 2020-2024; EPA AQS PM2.5 monitors; NOAA HMS smoke plumes; and CDC/ATSDR SVI 2022 census-tract vulnerability.

## What the project is for

The project asks a question that a statewide average cannot answer: **which California communities experienced repeated smoke events, and how do those patterns relate to social vulnerability?** The dashboard makes three related tasks possible:

1. Locate smoke plumes, monitor readings, and selected tracts on a map.
2. See repeated high-exposure days in a calendar heatmap.
3. Compare smoke-day burden across SVI quartiles with uncertainty intervals.

The views are coordinated. Selecting a date, tract, or SVI group changes the map, calendar, and comparison chart together. The map uses a hatch pattern for tracts far from a monitor, because a plume is a possible exposure signal rather than a direct PM2.5 measurement.

## Run it

This is a dependency-free static site. Open `index.html` in a modern browser, or serve the repository root:

```powershell
python -m http.server 4173
```

Then browse to `http://localhost:4173`.

## Data status and scientific guardrails

The deployed dashboard uses a committed **analytical extract** built from the four public datasets named in the abstract: EPA AQS daily PM2.5, NOAA HMS daily smoke polygons, CDC/ATSDR SVI 2022, and 2020 Census TIGER/Line California tracts. The extract covers all 765 June-October dates from 2020 through 2024 and 9,109 tracts that joined to SVI. It is descriptive and must not be used to make health claims.

The reproducible ingestion contract, authoritative sources, field definitions, and transformation rules are in [docs/data-methodology.md](docs/data-methodology.md). The required real-data inputs are:

- EPA AQS daily PM2.5 (parameter 88101), June-October 2020-2024.
- NOAA Hazard Mapping System (HMS) daily smoke-polygon shapefiles, up to 765 days.
- CDC/ATSDR Social Vulnerability Index 2022, California census tracts.
- Census 2020 TIGER/Line California tract geometry.

## Project structure

```text
data/                  Small illustrative fixture and schema
docs/                  Methodology, limitations, and interaction specification
src/                   Dashboard implementation
scripts/               Reproducible real-data acquisition/processing tools
tests/                 Lightweight regression checks
index.html             Static application entry point
```

## Rebuilding the verified extract

The raw public files are downloaded to an ignored cache and then processed into the committed static extract:

```powershell
python -m pip install geopandas pyogrio scipy
python scripts/build_real_dataset.py
```

The processor reprojects geometry to California Albers, intersects NOAA plume polygons with tracts, calculates each tract's distance to the nearest same-day reporting AQS monitor, records all missing HMS dates, and calculates SVI-group bootstrap intervals. A smoke day requires an HMS plume intersection, a nearest same-day AQS PM2.5 reading of at least 12 µg/m³, and a monitor within 50 km. A plume polygon is never converted to a tract PM2.5 estimate.

Use [the usability-study protocol](docs/usability-study.md) to test the linked views with classmates and record revisions.

## Sources

The project design follows the supplied abstract and cites Casey et al. (2024), Rice et al. (2025), and AirNow's Fire and Smoke Map FAQ (2021). Data URLs and attribution requirements are recorded in [docs/data-methodology.md](docs/data-methodology.md).
