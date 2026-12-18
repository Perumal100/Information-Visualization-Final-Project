import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('deployed dashboard uses the verified analytical extract', async () => {
  const [source, page, data] = await Promise.all([
    read('../src/real-app.js'),
    read('../index.html'),
    read('../data/processed/dashboard-data.json')
  ]);
  assert.match(page, /real-app\.js/);
  assert.match(source, /dashboard-data\.json/);
  assert.match(source, /HMS plume intersects a tract/);
  assert.match(data, /analytical extract built from the four abstract-specified public sources/);
  assert.doesNotMatch(page, /Prototype data/);
});

test('calendar keeps PM2.5, plume density, and monitor coverage distinct', async () => {
  const [source, page] = await Promise.all([read('../src/real-app.js'), read('../index.html')]);
  assert.match(source, /function calendarPmColor\(pm25\)/);
  assert.match(source, /coverageBucket/);
  assert.match(source, /coverageStrip/);
  assert.match(source, /tile\.style\.backgroundImage = 'none'/);
  assert.match(page, /Separate monitor-coverage strip/);
  assert.match(page, /Each calendar cell summarizes one date/);
  assert.match(source, /ArrowLeft/);
});

test('ordered plume density uses one gold ramp with noncolor cues', async () => {
  const [source, css] = await Promise.all([read('../src/real-app.js'), read('../src/styles.css')]);
  assert.match(source, /const plumeColors = \['#FFF1A8', '#F3C651', '#B7791F'\]/);
  assert.match(css, /\.plume-1\{stroke:#C39A1B\}/);
  assert.match(css, /\.plume-2\{stroke:#9A6B00\}/);
  assert.match(css, /\.plume-3\{stroke:#714700\}/);
  assert.match(css, /border:2px dashed #C39A1B/);
  assert.match(css, /border:2px dotted #9A6B00/);
});

test('statewide comparisons make scope, uncertainty, and distance rule explicit', async () => {
  const [source, page] = await Promise.all([read('../src/real-app.js'), read('../index.html')]);
  assert.match(source, /const MAX_MONITOR_DISTANCE_KM = 50/);
  assert.match(source, /confidence-line/);
  assert.match(source, /95% bootstrap interval/);
  assert.ok(source.indexOf('class="confidence-line"') > source.indexOf('height="${plot.bottom - barY}"'));
  assert.match(page, /all 9,109 matched California tracts/);
  assert.match(page, /Uncertainty is visible/);
  assert.match(page, /Records beyond 50 km or with no reporting monitor are excluded/);
  assert.match(page, /do not establish causation or an equity effect/);
});

test('interaction, related research, and preaggregation remain available', async () => {
  const [source, page, script, dataText] = await Promise.all([
    read('../src/real-app.js'),
    read('../index.html'),
    read('../scripts/build_real_dataset.py'),
    read('../data/processed/dashboard-data.json')
  ]);
  const data = JSON.parse(dataText);
  assert.match(source, /function repeatedSmokeStats\(tract\)/);
  assert.match(source, /renderComparisonChart/);
  assert.match(source, /calendarSummaries = Object\.fromEntries/);
  assert.match(page, /Why examine smoke and vulnerability together/);
  assert.match(page, /Vargo et al\. \(2023\)/);
  assert.match(script, /repeated_runs/);
  assert.equal(data.quartile_summary.length, 4);
});

test('possible smoke stays gold in the evidence panel and hero art', async () => {
  const css = await read('../src/styles.css');
  assert.match(css, /\.place-evidence-item\.smoke::before\{background:#C39A1B\}/);
  assert.match(css, /\.art-card i\{[^}]*linear-gradient\(90deg,#FFF1A8,#B7791F\)\}/);
  assert.doesNotMatch(css, /\.place-evidence-item\.smoke::before\{background:#ee8a45\}/i);
  assert.doesNotMatch(css, /\.orb-three\{[^}]*rgba\(238,91,85/);
});

test('community panel uses the blue context color, not orange', async () => {
  const css = await read('../src/styles.css');
  assert.match(css, /\.section-community\{border-top:4px solid #4b8cff\}/);
  assert.doesNotMatch(css, /\.section-community\{[^}]*#fb8b3e/i);
});
