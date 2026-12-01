"""Create an auditable source manifest and normalized AQS monitor-day extract.

This deliberately does not manufacture tract exposure from a plume polygon. Spatial
intersections and nearest-monitor distances must be performed in an equal-distance CRS
with a documented GIS workflow before values are shown as analytical results.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
from datetime import date
from pathlib import Path

START = date(2020, 6, 1)
END = date(2024, 10, 31)


def digest(path: Path) -> str:
    hasher = hashlib.sha256()
    with path.open("rb") as source:
        for block in iter(lambda: source.read(1024 * 1024), b""):
            hasher.update(block)
    return hasher.hexdigest()


def first(row: dict[str, str], *names: str) -> str:
    for name in names:
        if row.get(name):
            return row[name].strip()
    return ""


def aqs_days(path: Path) -> list[dict[str, object]]:
    kept: list[dict[str, object]] = []
    with path.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            if first(row, "State Code") != "06" or first(row, "Parameter Code") != "88101":
                continue
            try:
                observed = date.fromisoformat(first(row, "Date Local"))
                value = float(first(row, "Arithmetic Mean"))
                latitude = float(first(row, "Latitude"))
                longitude = float(first(row, "Longitude"))
            except ValueError:
                continue
            if not START <= observed <= END or observed.month not in {6, 7, 8, 9, 10}:
                continue
            kept.append({
                "date": observed.isoformat(),
                "monitor_id": "-".join([first(row, "State Code"), first(row, "County Code"), first(row, "Site Num")]),
                "pm25_ug_m3": value,
                "latitude": latitude,
                "longitude": longitude,
                "aqi": first(row, "AQI"),
            })
    return kept


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--aqs", required=True, type=Path, help="EPA AQS daily_88101 CSV (one year at a time)")
    parser.add_argument("--hms-dir", required=True, type=Path, help="Directory of unmodified NOAA HMS daily shapefiles")
    parser.add_argument("--svi", required=True, type=Path, help="CDC/ATSDR SVI 2022 California CSV")
    parser.add_argument("--tracts", required=True, type=Path, help="Census 2020 California tract GeoJSON after conversion from TIGER/Line")
    parser.add_argument("--output", type=Path, default=Path("data/processed/source-manifest.json"))
    args = parser.parse_args()
    required = [args.aqs, args.hms_dir, args.svi, args.tracts]
    missing = [str(path) for path in required if not path.exists()]
    if missing:
        raise SystemExit("Missing required input(s): " + ", ".join(missing))
    hms_files = sorted(path for path in args.hms_dir.rglob("*") if path.suffix.lower() in {".shp", ".dbf", ".shx", ".prj"})
    output = {
        "schema_version": "0.1",
        "status": "source extract only - spatial joins not yet performed",
        "scope": {"state_fips": "06", "start": START.isoformat(), "end": END.isoformat(), "months": [6, 7, 8, 9, 10]},
        "aqs_monitor_days": aqs_days(args.aqs),
        "source_files": {
            "aqs": {"path": str(args.aqs), "sha256": digest(args.aqs)},
            "svi": {"path": str(args.svi), "sha256": digest(args.svi)},
            "tracts": {"path": str(args.tracts), "sha256": digest(args.tracts)},
            "hms_components": [{"path": str(path), "sha256": digest(path)} for path in hms_files],
        },
        "next_step": "Reproject source geometry, intersect HMS plumes with tracts, calculate daily nearest-monitor distance, and validate missing dates before replacing the illustrative fixture.",
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(output['aqs_monitor_days'])} AQS monitor-day rows to {args.output}")


if __name__ == "__main__":
    main()
