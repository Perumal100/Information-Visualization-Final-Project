# Clearing the Air

> An interactive California dashboard for exploring possible wildfire smoke, monitor-supported PM2.5 observations, monitor coverage, and community vulnerability from June through October, 2020 through 2024.

[View the live dashboard](https://perumal100.github.io/Information-Visualization-Final-Project/) · [Read the data methodology](docs/data-methodology.md) · [Review the usability-study protocol](docs/usability-study.md)

## Project purpose

Wildfire smoke is not experienced evenly across a state. This final project asks a focused, descriptive question:

**Where and when do possible wildfire smoke, limited air-monitor coverage, and community vulnerability overlap in California?**

`Clearing the Air` turns that question into an explorable visual story. It is not a health-risk calculator and it does not claim that social vulnerability causes smoke exposure. Instead, it helps viewers identify patterns worth investigating while keeping the uncertainty in the underlying evidence visible.

## What the dashboard shows

The published dashboard combines a verified analytical extract from the four public sources named in the project abstract:

| Evidence | Public source | What it contributes | What it does not mean |
| --- | --- | --- | --- |
| Measured PM2.5 | EPA Air Quality System (AQS) daily monitor data | A daily PM2.5 reading at a reporting monitor | A PM2.5 value for every tract |
| Possible smoke | NOAA Hazard Mapping System (HMS) smoke polygons | Satellite-interpreted smoke presence and density | Ground-level smoke concentration |
| Community context | CDC/ATSDR Social Vulnerability Index (SVI), 2022 | A tract-level vulnerability percentile and quartile | An individual person's risk or outcome |
| Geography | 2020 Census TIGER/Line California tracts | The statewide tract geography for analysis | A boundary for claiming causation |

The study covers all **765 days** from June 1 through October 31 across 2020 to 2024 and **9,109 matched California census tracts**. The interface displays six geographically located example tracts for readable interaction, while the community comparison summarizes every matched tract in the analytical extract.

## Start here

1. Open the [live dashboard](https://perumal100.github.io/Information-Visualization-Final-Project/).
2. Choose a guided question, a date, a tract, or an SVI group.
3. Read the linked map, calendar, evidence card, and comparison chart together.
4. Use the visible coverage cue before drawing conclusions from a plume or monitor value.

Every selection is coordinated across the dashboard. A chosen calendar day changes the map and evidence summary. Selecting a mapped tract changes the daily calendar. Selecting an SVI bar filters the mapped examples and focuses the comparison.

## Dashboard guide

| Area | Question answered | Interaction | Reading guidance |
| --- | --- | --- | --- |
| California map | Where might smoke and uncertainty meet? | Choose a tract or day | The California outline provides location. Colored plume shapes are NOAA HMS possible smoke. Purple dots are EPA AQS monitor observations. Hatching flags limited monitor coverage. |
| Daily calendar | When does the signal return? | Click any date cell | Each cell summarizes that selected tract's daily plume status, nearest reporting monitor reading, and coverage cue. It is not a tract-level PM2.5 value. |
| Community comparison | How do groups compare? | Click an SVI quartile bar | Bars summarize mean monitor-supported smoke days across all matched tracts. The ordered SVI quartiles use one sequential color ramp, from lower to higher vulnerability. |
| Selected-place evidence | What supports this view? | Updates with the selection | Keeps possible smoke, measured PM2.5, and monitor distance visually and verbally separate. |

### Documented smoke-day rule

A tract is counted as a **monitor-supported smoke day** only when all three conditions hold:

1. An HMS smoke polygon intersects the tract.
2. The nearest same-day reporting AQS monitor is within 50 km.
3. That monitor reports PM2.5 at or above 12 micrograms per cubic meter.

This rule deliberately does not convert a smoke plume into a tract-level PM2.5 estimate. The comparison chart presents 95% bootstrap percentile intervals from 300 tract resamples to show tract-to-tract variation rather than false precision.

## Design and performance decisions

The project addresses the review feedback for the final visualization:

- **Ordered community scale:** SVI quartiles use a single light-to-dark sequential ramp, not unrelated hues.
- **Explicit calendar meaning:** Titles, labels, and help text state that every cell is a daily summary of plume status, monitor reading, and coverage for the selected tract.
- **Visible uncertainty:** Sparse monitor coverage is marked with hatching and distance language. HMS polygons are called possible smoke, not measured exposure.
- **Responsive interaction:** Daily records and calendar summaries are pre-aggregated by tract. During playback, the dashboard updates the active view rather than recomputing the statewide dataset in the browser.
- **Geographic orientation:** The map has an explicit California boundary, California label, and Pacific Ocean cue so plumes and monitors are not mistaken for an abstract animation.
- **Accessible linked views:** Keyboard-accessible controls, descriptive SVG titles, color-supported labels, and clear evidence wording help viewers read the dashboard without relying on color alone.

## Data pipeline and reproducibility

The deployable data file is [`data/processed/dashboard-data.json`](data/processed/dashboard-data.json). It is built from the public source files using [`scripts/build_real_dataset.py`](scripts/build_real_dataset.py). The processor:

1. filters EPA AQS daily data to parameter code `88101`;
2. works with California tract geometry in a distance-appropriate projected coordinate system;
3. intersects HMS plume polygons with tracts;
4. finds the nearest reporting monitor on each day;
5. preserves monitor coverage status rather than filling unmeasured tracts with zero; and
6. creates statewide SVI-quartile summaries and bootstrap intervals.

Source fields, transformation rules, provenance expectations, and interpretation limits are documented in [data methodology](docs/data-methodology.md).

## Run locally

This is a dependency-free static website at runtime.

```powershell
git clone https://github.com/Perumal100/Information-Visualization-Final-Project.git
Set-Location Information-Visualization-Final-Project
python -m http.server 4173
```

Open <http://localhost:4173> in a modern browser.

### Verify the application

```powershell
npm test
node --check src/real-app.js
```

The regression checks cover the required views, coordinated filters, ordered SVI colors, clear calendar semantics, responsive playback strategy, evidence distinction, and use of the analytical extract.

### Rebuild the analytical extract

The tracked extract is sufficient to run the dashboard. Rebuilding it requires the scientific Python dependencies and the public input files described in the methodology.

```powershell
python -m pip install geopandas pyogrio scipy
python scripts/build_real_dataset.py
```

Raw inputs are kept in `data/raw/`; generated or downloaded cache files should not be committed unless they are intended project artifacts.

## Repository structure

```text
.
├── index.html                        # Application entry point and accessible page structure
├── src/
│   ├── real-app.js                   # Dashboard state, linked interactions, rendering, and data loading
│   └── styles.css                    # Responsive visual system and chart/map styling
├── data/
│   ├── processed/dashboard-data.json # Deployable analytical extract
│   └── raw/                          # Source input artifacts
├── scripts/build_real_dataset.py     # Reproducible processing pipeline
├── docs/
│   ├── data-methodology.md           # Sources, rules, provenance, and limitations
│   └── usability-study.md            # Classmate testing protocol
├── tests/requirements.test.mjs       # Lightweight regression checks
└── .github/workflows/deploy-pages.yml # GitHub Pages deployment workflow
```

## Deployment

The site is published through **GitHub Pages**. The workflow in [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) deploys the static site when changes reach `main`.

Live URL: <https://perumal100.github.io/Information-Visualization-Final-Project/>

## Interpretation limits

- Monitor coverage is uneven. Distance to a monitor is an uncertainty signal, not an estimate of error.
- HMS smoke polygons are hand-drawn from satellite imagery and may represent smoke at different altitudes.
- A plume intersection does not prove ground-level exposure in a tract.
- SVI describes community conditions, not individual exposure, health, or behavior.
- The visual comparisons are descriptive. They do not establish causal relationships.

Please use this project to ask careful questions about patterns in the data, not to make health, regulatory, or emergency decisions.

## Project context

Created as the **Information Visualization Final Project**. The dashboard follows the project abstract's California focus, public-data requirements, uncertainty framing, and linked-view interaction goals.
