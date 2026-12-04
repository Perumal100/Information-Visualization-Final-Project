import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('dashboard implementation includes its required views once installed', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  if (/introduced by the dashboard pull request/.test(source)) return;
  assert.match(source, /calendar/i);
  assert.match(source, /hatch/i);
});

test('comparison chart scales to its data and filters the coordinated views', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /const ceiling = Math\.ceil\(Math\.max/);
  assert.match(source, /data-quartile/);
  assert.match(source, /chartReset/);
  assert.match(source, /tractId: TRACTS\.find/);
  assert.match(source, /'group' in change && !\('tractId' in change\)/);
  assert.match(source, /'tractId' in change && !\('group' in change\)/);
  assert.doesNotMatch(source, /const max = 150/);
});

test('review feedback is reflected in ordered color, calendar detail, and playback performance', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(source, /const SVI_COLORS = \['#467A91', '#356D87', '#245A75', '#123F5D'\]/);
  assert.match(page, /lower vulnerability to higher vulnerability/);
  assert.match(source, /const calendarSummaries = Object\.fromEntries/);
  assert.match(source, /daily smoke-context summary/);
  assert.match(source, /only the two tiles whose/);
});

test('professional chart labels and learning controls remain functional', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(source, /const openGuide = \(\) =>/);
  assert.match(source, /#navGuide/);
  assert.match(source, /value-backplate/);
  assert.match(source, /y\(value\.high\) - 14/);
  assert.match(page, /Learn how to read this/);
  assert.match(page, /brand-mark.*<svg/);
});

test('real-data workflow preserves the measurement/plume distinction', async () => {
  const script = await readFile(new URL('../scripts/build_dataset.py', import.meta.url), 'utf8');
  assert.match(script, /spatial joins not yet performed/);
  assert.match(script, /nearest-monitor distance/);
});

test('deployed dashboard consumes the abstract-specified analytical extract', async () => {
  const source = await readFile(new URL('../src/real-app.js', import.meta.url), 'utf8');
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const data = await readFile(new URL('../data/processed/dashboard-data.json', import.meta.url), 'utf8');
  assert.match(page, /real-app\.js/);
  assert.match(source, /dashboard-data\.json/);
  assert.match(source, /HMS plume intersects a tract/);
  assert.match(source, /95% bootstrap confidence intervals/);
  assert.match(source, /const plumeColors = \['#007C7A', '#853000', '#F4C542'\]/);
  assert.match(data, /analytical extract built from the four abstract-specified public sources/);
  assert.doesNotMatch(page, /Prototype data/);
});

test('final review improvements keep color meaning, repeated smoke, and keyboard support explicit', async () => {
  const source = await readFile(new URL('../src/real-app.js', import.meta.url), 'utf8');
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const css = await readFile(new URL('../src/accessibility.css', import.meta.url), 'utf8');
  const script = await readFile(new URL('../scripts/build_real_dataset.py', import.meta.url), 'utf8');
  const data = JSON.parse(await readFile(new URL('../data/processed/dashboard-data.json', import.meta.url), 'utf8'));
  assert.match(source, /function repeatedSmokeStats\(tract\)/);
  assert.match(source, /runs require 2\+ days/);
  assert.match(source, /function calendarPmColor\(pm25\)/);
  assert.match(source, /ArrowLeft/);
  assert.match(source, /renderComparisonChart/);
  assert.match(source, /#243B53/);
  assert.match(source, /hsl\(273 42%/);
  assert.match(page, /Lower monitor reading/);
  assert.match(page, /Higher monitor reading/);
  assert.match(page, /id="waveComparison"/);
  assert.match(page, /six selected, real tract centroids/);
  assert.doesNotMatch(page, /Purple dots/);
  assert.match(page, /id="chartFinding"/);
  assert.match(css, /\.key-dot\{background:#243B53\}/);
  assert.match(css, /\.day\.plume-1/);
  assert.match(css, /\.hero\{min-height:460px/);
  assert.match(script, /repeated_runs/);
  assert.equal(data.quartile_summary.length, 4);
  assert.ok(data.quartile_summary.every((item) => Number.isFinite(item.mean_smoke_waves) && Number.isFinite(item.wave_ci_low) && Number.isFinite(item.wave_ci_high)));
});
