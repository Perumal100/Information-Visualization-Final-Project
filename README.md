# Clearing the Air

> An interactive California dashboard for exploring possible wildfire smoke, monitor supported PM2.5 observations, monitor coverage, and community vulnerability from June through October, 2020 through 2024.

[View the live dashboard](https://perumal100.github.io/Information-Visualization-Final-Project/)

[Read the data methodology](docs/data%2Dmethodology.md)

## Dashboard highlights

![Dashboard overview showing the project question, evidence types, study scale, and guided questions](assets/screenshots/dashboard-overview.png)

*The opening view introduces the California study, distinguishes the four evidence types, and gives viewers a clear way into the analysis.*

![Linked explorer showing California map, daily calendar, selected place evidence, and community comparison charts](assets/screenshots/linked-explorer.png)

*The linked explorer keeps place, time, community comparison, and uncertainty cues visible together. Selecting a date, tract, or vulnerability group updates the coordinated views.*

## Project purpose

Wildfire smoke is not experienced evenly across a state. This final project asks a focused, descriptive question.

**Where and when do possible wildfire smoke, limited air monitor coverage, and community vulnerability overlap in California?**

`Clearing the Air` turns that question into an explorable visual story. It is not a health risk calculator and it does not claim that social vulnerability causes smoke exposure. Instead, it helps viewers identify patterns worth investigating while keeping uncertainty in the underlying evidence visible.

## What the dashboard shows

The published dashboard combines a verified analytical extract from four public sources named in the project abstract.

### Measured PM2.5

EPA Air Quality System daily monitor data provides a daily PM2.5 reading at a reporting monitor. It does not provide a PM2.5 value for every census tract.

### Possible smoke

NOAA Hazard Mapping System smoke polygons provide satellite interpreted smoke presence and density. They do not represent ground level smoke concentration.

### Community context

CDC and ATSDR Social Vulnerability Index data from 2022 provides a tract level vulnerability percentile and quartile. It does not represent an individual person’s risk or outcome.

### Geography

2020 Census TIGER Line California tract data provides the statewide geographic frame for analysis. A geographic boundary does not establish causation.

The study covers all **765 days** from June 1 through October 31 across 2020 to 2024 and **9,109 matched California census tracts**. The map displays six selected, real tract centroids for readable interaction, while both community comparisons summarize every matched tract in the analytical extract.

## Start here

1. Open the live dashboard.
2. Choose a guided question, a date, a tract, or an SVI group.
3. Read the linked map, calendar, evidence card, and comparison chart together.
4. Use the visible coverage cue before drawing conclusions from a plume or monitor value.

Every selection is coordinated across the dashboard. A chosen calendar day changes the map and evidence summary. Selecting a mapped tract changes the daily calendar. Selecting an SVI bar filters the mapped examples and focuses the comparison.

## Dashboard guide

### California map

The map answers the question, “Where might smoke and uncertainty meet?” Choose a tract or a day. The California outline provides location. Light-to-dark gold, patterned plume shapes are NOAA HMS possible smoke, ordered from light to dense. Dark navy dots are EPA AQS monitor observations. Hatching flags a tract that is beyond the 50 km statewide rule or has no reporting monitor. Light-to-dark blue tract squares encode SVI quartiles from lower to higher vulnerability.

The map is an explicitly labeled interaction view with six selected real tract examples. The statewide charts use all 9,109 matched California tracts, so the examples are not presented as representative of the statewide distribution.

### Daily calendar

The calendar answers the question, “When does the signal return?” Click any date cell. Each cell’s sequential purple color shows only the nearest reporting monitor PM2.5 reading. Its ordered gold border shows possible plume density. Monitor coverage is separated into an aligned strip below the calendar: navy is within 50 km, slate is beyond 50 km, and gray has no reporting monitor. It is not a tract level PM2.5 value. After focusing a tile, use the arrow keys to move across the calendar.

### Community comparison

The paired charts answer the questions, “How do groups compare?” and “Which groups experience repeated smoke runs?” Click an SVI quartile bar. The upper chart summarizes mean monitor supported smoke days and the lower chart summarizes mean repeated smoke runs across all matched tracts. The ordered SVI quartiles use one sequential color ramp from lower to higher vulnerability. High-contrast 95% bootstrap confidence intervals are visible on every bar by default, and the dashboard states that the comparisons are descriptive rather than causal or equity-effect estimates.

### Selected place evidence

This panel answers the question, “What supports this view?” It updates with the current selection and keeps possible smoke, measured PM2.5, and monitor distance visually and verbally separate.

## Smoke day definition

A tract is counted as a **monitor supported smoke day** only when all three conditions hold.

1. An HMS smoke polygon intersects the tract.
2. The nearest same day reporting AQS monitor is within 50 km.
3. That monitor reports PM2.5 at or above 12 micrograms per cubic meter.

This rule deliberately does not convert a smoke plume into a tract level PM2.5 estimate. A record with no reporting monitor or a monitor farther than 50 km is excluded from the statewide smoke-day count. Both comparison charts present visible 95% bootstrap percentile confidence intervals for the statewide mean from 300 tract resamples.

## Design and performance decisions

The project addresses the review feedback for the final visualization.

1. **Ordered community scale:** SVI quartiles use one light to dark sequential ramp rather than unrelated hues.
2. **Ordered plume density:** Possible smoke uses one light-to-dark gold ramp, with dashed, dotted, and solid outlines as a noncolor backup. Denser smoke reads as darker rather than as an unrelated category.
3. **Explicit calendar meaning:** Color encodes only nearest-monitor PM2.5. Plume density uses the ordered border, while monitor coverage is moved into a separate aligned strip so the calendar cell is not overloaded.
4. **Visible uncertainty:** High-contrast confidence intervals are visible on every statewide bar. Sparse monitor coverage is shown separately with distance language. HMS polygons are called possible smoke, not measured exposure.
5. **Distance rule:** Records beyond 50 km from a reporting monitor, or with no reporting monitor, are excluded from statewide smoke-day counts and identified clearly in the selected-place and time views.
6. **Responsive interaction:** Daily records and calendar summaries are preaggregated by tract. During playback, the dashboard updates the active view rather than recomputing the statewide dataset in the browser.
7. **Geographic orientation:** The map has an explicit California boundary, California label, Pacific Ocean cue, and prominent note that it shows six examples while the charts summarize all 9,109 matched tracts.
8. **Accessible linked views:** Keyboard accessible controls, calendar arrow-key navigation, descriptive SVG titles, color-supported labels, line patterns, hatching, and clear evidence wording help viewers read the dashboard without relying on color alone.

## Data pipeline and reproducibility

The deployable [analytical extract](data/processed/dashboard-data.json) is built from the public source files using [`scripts/build_real_dataset.py`](scripts/build_real_dataset.py). The processor performs six steps.

1. It filters EPA AQS daily data to parameter code `88101`.
2. It works with California tract geometry in a distance appropriate projected coordinate system.
3. It intersects HMS plume polygons with tracts.
4. It finds the nearest reporting monitor on each day.
5. It preserves monitor coverage status rather than filling unmeasured tracts with zero.
6. It creates statewide SVI quartile summaries for both smoke days and repeated smoke runs, with bootstrap intervals.

Source fields, transformation rules, provenance expectations, and interpretation limits are documented in the [data methodology](docs/data%2Dmethodology.md).

## Run locally

The dashboard is a static website. It needs no runtime package installation, but it must be opened through a local web server because the application fetches its analytical data file.

### Windows quick start

1. Download the final ZIP or clone the repository, then open PowerShell in the project folder.
2. Confirm that Python is installed with `py --version`.
3. Start a local server from the project root:

   ```powershell
   py -m http.server 8000
   ```

4. Open `http://localhost:8000` in a modern browser.
5. Keep the PowerShell window open while using the dashboard. Press `Ctrl+C` there when you are finished to stop the server.

Do not double-click `index.html` or open it with a `file:///` address. Browsers can block the dashboard's data request in that mode.

### If Python is unavailable

If Node.js is installed, run this command from the project root instead:

```powershell
npx serve . -l 8000
```

Then open `http://localhost:8000`. The first use of `npx serve` may download the small server utility.

### Verify the application

Node.js is required only for these checks. From the project root, run:

```powershell
npm test
node --check src\real-app.js
```

The regression checks cover the required views, coordinated filters, ordered SVI colors, clear calendar semantics, responsive playback strategy, evidence distinction, and use of the analytical extract.

### Rebuild the analytical extract

The tracked extract is sufficient to run the dashboard. Rebuilding it requires the scientific Python dependencies and the public input files described in the methodology.

Install the rebuild dependencies listed in `requirements.txt`, then run the processing script:

```powershell
py -m pip install -r requirements.txt
py scripts\build_real_dataset.py
```

The `requirements.txt` file applies only to rebuilding the analytical extract. It is not needed to view the deployed or local static dashboard.

Raw inputs are downloaded into `data/raw/`, which is git-ignored because the source files are large. The script fetches them from the official EPA, NOAA, CDC/ATSDR, and Census URLs listed at the top of `scripts/build_real_dataset.py`.

### Dependencies

Viewing the dashboard needs a modern browser and a local static server. Python or Node can provide that server.

Rebuilding `data/processed/dashboard-data.json` needs the packages in `requirements.txt`:

- `geopandas` for tract and plume geometry
- `pandas` for the EPA and SVI tables
- `numpy` for tract arrays and the bootstrap
- `scipy` for the nearest-monitor k-d tree
- `pyogrio` for reading the shapefiles

Node.js is required only for `npm test`. The Python unit tests use the standard library `unittest` module plus `numpy`.

### Example usage

**Exploring the dashboard.** With the local server running (or on the live site):

1. In **Explore one day**, drag the slider to **Sep 10, 2020**. The evidence cards show a dense HMS plume and a nearest-monitor reading of 122.1 µg/m³ for Census Tract 9821.
2. In **Focus on a place**, choose **Census Tract 2.01 · Del Norte County**. Its nearest monitor is about 119 km away, so the coverage strip shows that no day meets the 50 km rule: 335 plume days, but zero supported smoke days.
3. Choose **Census Tract 27.01 · San Joaquin County**, then click calendar cells or use the arrow keys to step through repeated smoke runs.
4. Click the **SVI Q4** bar to compare it with Q1 (116.7 vs 97.0 mean smoke days), and read the well-covered summary in the community panel (117.8 vs 98.2).
5. Press **Play** to animate the study window day by day.

**Rebuilding and checking the data.** From the project root, after the raw files are already in `data/raw`:

```powershell
py -m pip install -r requirements.txt
py scripts\build_real_dataset.py --skip-download
py -m unittest discover -s tests
npm test
py -m http.server 8000
```

Then open `http://localhost:8000`. Omit `--skip-download` when the raw Census, SVI, EPA, and HMS files still need to be fetched. The smoke-day rule stays an HMS intersection, a same-day monitor within 50 km, and PM2.5 at or above 12 µg/m³.

### Coverage summary

`quartile_summary` still includes every matched tract. Dates farther than 50 km cannot count as smoke days. `coverage_quartile_summary` reports, for each SVI quartile, how many tracts have a monitor within 50 km on at least 90% of study dates and how many do not. Smoke-day and repeated-run means in that object, with 95% bootstrap intervals, use only the well-covered tracts. The community panel reads this object from the extract. The wording stays descriptive.

The published page joins `data/processed/dashboard-data.part1`, `data/processed/dashboard-data.part2`, and `data/processed/dashboard-data.part3`. Together they are the same extract as `data/processed/dashboard-data.json`. A local rebuild still writes the single JSON file, and the page falls back to that file when the three parts are absent. After a rebuild, split the JSON again so the published parts stay identical to it.

On the rebuilt extract, with `quartile_summary` unchanged, the well-covered counts are 2,239 / 2,207 / 2,199 / 2,244 tracts in Q1 through Q4. The low-coverage counts are 39 / 71 / 77 / 33. Well-covered mean smoke days are Q1 98.2 (96.9–99.6) and Q4 117.8 (116.3–119.4). Well-covered repeated runs are Q1 17.8 (17.5–18.1) and Q4 21.6 (21.4–21.9). Q4 remains higher than Q1, and those intervals do not overlap. Low-coverage tracts are not all zeros: their mean smoke days are 27.3, 28.9, 28.8, and 47.5.

### Performance

On headless Chrome with 2 cores, against a local server, the data file loaded in about 60 ms and the page finished drawing in 0.4–0.7 s. A date change took a median of 33 ms. A tract change took a median of 100 ms, with a maximum of 175 ms. The page held about 2,400 DOM elements and 26 MB of heap.

### Python tests

`python -m unittest discover -s tests` runs the four unit tests in `tests/test_quartile_summaries.py`. They check the bootstrap interval, the quartile means, the 90% coverage threshold, and a one-tract group. They do not download data and they do not change the published smoke-day rule. `npm test` runs the dashboard regression checks, including the gold plume ramp and the coverage-summary markup.

## Repository structure

The `index.html` file contains the application entry point and accessible page structure.

The `src` folder contains dashboard state, linked interactions, rendering, data loading, and responsive styles.

The `data/processed` folder contains the deployable analytical extract, both as one JSON file and as the three published parts. Raw source files are downloaded into the git-ignored `data/raw` folder.

The `scripts/build_real_dataset.py` file contains the reproducible processing pipeline. `scripts/quartile_summaries.py` turns the finished tract counts into the all-tract and well-covered quartile summaries.

The `docs` folder contains source, rule, provenance, and limitation documentation.

The `tests` folder contains the Node regression checks and the Python unit tests.

The `legacy` folder holds the earlier demo script, demo page logic, and demo tract fixture. The published dashboard does not load them.

The [GitHub Pages workflow](.github/workflows/deploy%2Dpages.yml) publishes the static site.

## Deployment

The site is published through **GitHub Pages**. The deployment workflow runs when changes reach `main`.

Live URL: <https://perumal100.github.io/Information-Visualization-Final-Project/>

## Related research

The dashboard is motivated by research on wildfire smoke and social vulnerability, but it is a descriptive visualization rather than a causal replication of that work.

1. Vargo et al. (2023), [Social Vulnerability in US Communities Affected by Wildfire Smoke, 2011 to 2021](https://pubmed.ncbi.nlm.nih.gov/37285572/).
2. [Spatial Heterogeneity of the Respiratory Health Impacts of Wildfire Smoke PM2.5 in California](https://pmc.ncbi.nlm.nih.gov/articles/PMC10978801/) (2024).

## Interpretation limits

1. Monitor coverage is uneven. Distance to a monitor is an uncertainty signal, not an estimate of error.
2. HMS smoke polygons are hand drawn from satellite imagery and may represent smoke at different altitudes.
3. A plume intersection does not prove ground level exposure in a tract.
4. SVI describes community conditions, not individual exposure, health, or behavior.
5. The visual comparisons are descriptive. They do not establish causal relationships.

Please use this project to ask careful questions about patterns in the data, not to make health, regulatory, or emergency decisions.

## Project context

This is my **Information Visualization Final Project**. The dashboard follows the project abstract’s California focus, public data requirements, uncertainty framing, and linked view interaction goals.
