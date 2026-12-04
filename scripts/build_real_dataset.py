"""Build the real-data dashboard extract described in the project abstract.

This processor downloads only the four public source families named in the
abstract: EPA AQS daily PM2.5 (parameter 88101), NOAA HMS daily smoke
polygons, CDC/ATSDR SVI 2022, and 2020 Census TIGER/Line California tracts.
It keeps measurements, possible smoke, and monitor coverage as separate
fields, then writes a compact JSON extract for the static dashboard.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import sys
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date, timedelta
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
from scipy.spatial import cKDTree

START, END = date(2020, 6, 1), date(2024, 10, 31)
MONTHS, CRS_METERS = {6, 7, 8, 9, 10}, "EPSG:3310"
SMOKE_PM25_THRESHOLD, MAX_SUPPORTED_MONITOR_KM, BOOTSTRAP_REPLICATES = 12.0, 50.0, 300
EPA_URL = "https://aqs.epa.gov/aqsweb/airdata/daily_88101_{year}.zip"
NOAA_URL = "https://satepsanone.nesdis.noaa.gov/pub/FIRE/web/HMS/Smoke_Polygons/Shapefile/{year}/{month:02d}/hms_smoke{year}{month:02d}{day:02d}.zip"
CENSUS_URL = "https://www2.census.gov/geo/tiger/TIGER2020/TRACT/tl_2020_06_tract.zip"
SVI_URL = "https://svi2.cdc.gov/webapi/Documents/download?year=2022&type=csv&category=states&name=CALIFORNIA"
DENSITY = {"Light": 1, "Medium": 2, "Heavy": 3, "Dense": 3}


def study_dates() -> list[date]:
    current, result = START, []
    while current <= END:
        if current.month in MONTHS:
            result.append(current)
        current += timedelta(days=1)
    return result


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def download(url: str, target: Path) -> Path:
    if target.exists() and target.stat().st_size:
        return target
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(target.suffix + ".part")
    request = urllib.request.Request(url, headers={"User-Agent": "ClearingTheAir-class-project/1.0"})
    with urllib.request.urlopen(request, timeout=90) as response, temporary.open("wb") as destination:
        shutil.copyfileobj(response, destination)
    temporary.replace(target)
    return target


def source_paths(raw_dir: Path) -> dict[str, Path]:
    return {
        "tracts": raw_dir / "tl_2020_06_tract.zip",
        "svi": raw_dir / "SVI2022_CA.csv",
        **{f"aqs_{year}": raw_dir / "aqs" / f"daily_88101_{year}.zip" for year in range(2020, 2025)},
    }


def fetch_sources(raw_dir: Path, dates: list[date], workers: int) -> dict[str, Path]:
    paths = source_paths(raw_dir)
    download(CENSUS_URL, paths["tracts"])
    download(SVI_URL, paths["svi"])
    for year in range(2020, 2025):
        download(EPA_URL.format(year=year), paths[f"aqs_{year}"])
    jobs = []
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for current in dates:
            target = raw_dir / "hms" / str(current.year) / f"hms_smoke{current:%Y%m%d}.zip"
            jobs.append(pool.submit(download, NOAA_URL.format(year=current.year, month=current.month, day=current.day), target))
        for number, task in enumerate(as_completed(jobs), 1):
            task.result()
            if number % 100 == 0 or number == len(jobs):
                print(f"Downloaded/verified {number}/{len(jobs)} HMS daily files", flush=True)
    return paths


def read_tracts(paths: dict[str, Path]) -> gpd.GeoDataFrame:
    tracts = gpd.read_file(f"zip://{paths['tracts']}")[["GEOID", "NAMELSAD", "geometry"]]
    svi = pd.read_csv(paths["svi"], dtype={"FIPS": "string"}, low_memory=False)
    svi = svi[["FIPS", "COUNTY", "RPL_THEMES"]].rename(columns={"FIPS": "GEOID", "COUNTY": "county", "RPL_THEMES": "svi"})
    svi["GEOID"] = svi["GEOID"].str.zfill(11)
    svi["svi"] = pd.to_numeric(svi["svi"], errors="coerce")
    tracts = tracts.merge(svi, on="GEOID", how="inner").dropna(subset=["svi"]).to_crs(CRS_METERS)
    tracts["svi_quartile"] = pd.qcut(tracts["svi"], 4, labels=[1, 2, 3, 4]).astype(int)
    tracts["centroid"] = tracts.geometry.centroid
    return tracts


def read_aqs(paths: dict[str, Path]) -> dict[str, pd.DataFrame]:
    columns = ["State Code", "County Code", "Site Num", "Date Local", "Arithmetic Mean", "Latitude", "Longitude", "AQI", "Parameter Code"]
    result: dict[str, pd.DataFrame] = {}
    for year in range(2020, 2025):
        with zipfile.ZipFile(paths[f"aqs_{year}"]) as archive:
            name = next(item for item in archive.namelist() if item.lower().endswith(".csv"))
            frame = pd.read_csv(archive.open(name), usecols=columns, low_memory=False, dtype={"State Code": "string", "Parameter Code": "string"})
        frame = frame[(frame["State Code"] == "06") & (frame["Parameter Code"] == "88101")].copy()
        frame["date"], frame["pm25"] = pd.to_datetime(frame["Date Local"], errors="coerce"), pd.to_numeric(frame["Arithmetic Mean"], errors="coerce")
        frame = frame[frame["date"].notna() & frame["pm25"].notna() & frame["date"].dt.month.isin(MONTHS)]
        frame["monitor_id"] = frame[["State Code", "County Code", "Site Num"]].astype(str).agg("-".join, axis=1)
        frame = frame.groupby(["date", "monitor_id", "Latitude", "Longitude"], as_index=False).agg(pm25=("pm25", "mean"), aqi=("AQI", "first"))
        result.update({current.date().isoformat(): rows for current, rows in frame.groupby("date")})
    return result


def density_by_tract(tracts: gpd.GeoDataFrame, california: object, smoke_zip: Path) -> tuple[pd.Series, list[dict[str, object]]]:
    smoke = gpd.read_file(f"zip://{smoke_zip}")
    if smoke.empty:
        return pd.Series(0, index=tracts.index, dtype=int), []
    smoke["density"] = smoke["Density"].map(DENSITY).fillna(0).astype(int)
    smoke = smoke[smoke["density"] > 0].to_crs(CRS_METERS)
    smoke = smoke[smoke.intersects(california)]
    if smoke.empty:
        return pd.Series(0, index=tracts.index, dtype=int), []
    joined = gpd.sjoin(tracts[["geometry"]], smoke[["density", "geometry"]], predicate="intersects", how="left")
    values = joined.groupby(level=0)["density"].max().reindex(tracts.index).fillna(0).astype(int)
    display = smoke.to_crs(4326).copy()
    display["geometry"] = display.geometry.simplify(0.04, preserve_topology=True)
    shapes = [{"density": int(row.density), "geometry": row.geometry.__geo_interface__} for row in display.itertuples() if row.geometry and not row.geometry.is_empty]
    return values, shapes


def monitor_values(tracts: gpd.GeoDataFrame, day: pd.DataFrame) -> tuple[np.ndarray, np.ndarray, list[dict[str, float | str]]]:
    if day.empty:
        return np.full(len(tracts), np.nan), np.full(len(tracts), np.inf), []
    points = gpd.GeoSeries(gpd.points_from_xy(day["Longitude"], day["Latitude"]), crs=4326).to_crs(CRS_METERS)
    monitor_xy = np.c_[points.x.to_numpy(), points.y.to_numpy()]
    tract_xy = np.c_[tracts["centroid"].x.to_numpy(), tracts["centroid"].y.to_numpy()]
    distance, nearest = cKDTree(monitor_xy).query(tract_xy)
    monitors = [{"id": str(row.monitor_id), "pm25": round(float(row.pm25), 1), "longitude": round(float(row.Longitude), 4), "latitude": round(float(row.Latitude), 4)} for row in day.iloc[:120].itertuples()]
    return day.iloc[nearest]["pm25"].to_numpy(dtype=float), distance / 1000, monitors


def select_display_tracts(tracts: gpd.GeoDataFrame) -> list[int]:
    picks = []
    for quartile in (1, 2, 3, 4):
        group = tracts[tracts["svi_quartile"] == quartile]
        picks.append(group["svi"].sub(group["svi"].median()).abs().idxmin())
    picks.extend([tracts["centroid"].y.idxmax(), tracts["centroid"].y.idxmin()])
    return list(dict.fromkeys(picks))[:6]


def bootstrap_interval(values: np.ndarray, rng: np.random.Generator) -> tuple[float, float]:
    if len(values) < 2:
        value = float(values[0]) if len(values) else 0.0
        return value, value
    samples = rng.choice(values, size=(BOOTSTRAP_REPLICATES, len(values)), replace=True).mean(axis=1)
    return tuple(float(value) for value in np.quantile(samples, [0.025, 0.975]))


def build_dashboard(paths: dict[str, Path], raw_dir: Path, output: Path) -> None:
    print("Loading 2020 Census tracts and CDC/ATSDR SVI 2022", flush=True)
    dates, tracts = study_dates(), read_tracts(paths)
    print(f"Loaded {len(tracts):,} matched California tracts; reading EPA daily records", flush=True)
    monitor_days = read_aqs(paths)
    print(f"Loaded EPA monitor records for {len(monitor_days):,} study dates; starting NOAA spatial joins", flush=True)
    sample_index, sample_positions = select_display_tracts(tracts), {}
    california = tracts.geometry.union_all().convex_hull.buffer(40_000)
    sample_positions = {idx: position for position, idx in enumerate(sample_index)}
    samples = tracts.loc[sample_index].copy()
    sample_wgs84 = samples.to_crs(4326)
    records: list[list[dict[str, object]]] = [[] for _ in sample_index]
    counts = np.zeros(len(tracts), dtype=np.int16)
    repeated_runs = np.zeros(len(tracts), dtype=np.int16)
    current_run = np.zeros(len(tracts), dtype=np.int16)
    plumes, monitor_map, missing_hms, previous_date = {}, {}, [], None
    for number, current in enumerate(dates, 1):
        key, smoke_path = current.isoformat(), raw_dir / "hms" / str(current.year) / f"hms_smoke{current:%Y%m%d}.zip"
        try:
            plume, shapes = density_by_tract(tracts, california, smoke_path)
        except Exception as error:
            print(f"HMS unavailable {key}: {error}", file=sys.stderr)
            plume, shapes, missing_hms = pd.Series(0, index=tracts.index, dtype=int), [], [*missing_hms, key]
        pm25, distance, monitors = monitor_values(tracts, monitor_days.get(key, pd.DataFrame()))
        supported = np.isfinite(distance) & (distance <= MAX_SUPPORTED_MONITOR_KM)
        smoke_day = (plume.to_numpy() > 0) & supported & (pm25 >= SMOKE_PM25_THRESHOLD)
        if previous_date and (current - previous_date).days != 1:
            repeated_runs += current_run >= 2
            current_run.fill(0)
        repeated_runs += (~smoke_day) & (current_run >= 2)
        current_run = np.where(smoke_day, current_run + 1, 0)
        counts, plumes[key], monitor_map[key], previous_date = counts + smoke_day, shapes, monitors, current
        for tract_idx, position in sample_positions.items():
            loc = tracts.index.get_loc(tract_idx)
            records[position].append({"date": key, "plume_density": int(plume.iloc[loc]), "nearest_monitor_km": None if not np.isfinite(distance[loc]) else round(float(distance[loc]), 1), "nearest_monitor_pm25": None if not np.isfinite(pm25[loc]) else round(float(pm25[loc]), 1), "coverage_flag": "near" if supported[loc] else ("distant" if np.isfinite(distance[loc]) else "none"), "smoke_day": bool(smoke_day[loc])})
        if number % 10 == 0 or number == len(dates):
            print(f"Processed {number}/{len(dates)} study dates", flush=True)
    repeated_runs += current_run >= 2
    rng, quartiles = np.random.default_rng(20261118), []
    for quartile in (1, 2, 3, 4):
        values = counts[tracts["svi_quartile"].to_numpy() == quartile].astype(float)
        waves = repeated_runs[tracts["svi_quartile"].to_numpy() == quartile].astype(float)
        low, high = bootstrap_interval(values, rng)
        wave_low, wave_high = bootstrap_interval(waves, rng)
        quartiles.append({"quartile": quartile, "mean_smoke_days": round(float(values.mean()), 1), "ci_low": round(low, 1), "ci_high": round(high, 1), "mean_smoke_waves": round(float(waves.mean()), 1), "wave_ci_low": round(wave_low, 1), "wave_ci_high": round(wave_high, 1), "tract_count": int(len(values))})
    display_tracts = []
    for position, (_, row) in enumerate(samples.iterrows()):
        centroid = sample_wgs84.iloc[position].geometry.centroid
        display_tracts.append({"id": row.GEOID, "name": row.NAMELSAD, "county": row.county, "svi": round(float(row.svi), 4), "svi_quartile": int(row.svi_quartile), "longitude": round(float(centroid.x), 4), "latitude": round(float(centroid.y), 4), "records": records[position]})
    payload = {"status": "analytical extract built from the four abstract-specified public sources", "scope": {"state": "California", "start": START.isoformat(), "end": END.isoformat(), "dates": len(dates), "tracts": int(len(tracts))}, "method": {"smoke_day_rule": f"HMS plume intersects tract AND nearest same-day AQS PM2.5 is at least {SMOKE_PM25_THRESHOLD} ug/m3 AND monitor is within {MAX_SUPPORTED_MONITOR_KM} km", "interval": f"95% bootstrap percentile interval ({BOOTSTRAP_REPLICATES} tract resamples)", "limits": "HMS means possible smoke aloft; AQS PM2.5 belongs to monitors, not tracts. Distant/no-monitor tracts are not counted as supported smoke days."}, "sources": {name: {"path": str(path.relative_to(raw_dir.parent)), "sha256": sha256(path)} for name, path in paths.items()}, "missing_hms_dates": missing_hms, "quartile_summary": quartiles, "tracts": display_tracts, "plumes": plumes, "monitors": monitor_map}
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {output} ({output.stat().st_size / 1024 / 1024:.1f} MB)")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--raw-dir", type=Path, default=Path("data/raw"))
    parser.add_argument("--output", type=Path, default=Path("data/processed/dashboard-data.json"))
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--skip-download", action="store_true")
    args = parser.parse_args()
    paths = source_paths(args.raw_dir)
    if not args.skip_download:
        paths = fetch_sources(args.raw_dir, study_dates(), max(1, args.workers))
    missing = [str(path) for path in paths.values() if not path.exists()]
    if missing:
        raise SystemExit("Missing required source files: " + ", ".join(missing))
    build_dashboard(paths, args.raw_dir, args.output)


if __name__ == "__main__":
    main()
