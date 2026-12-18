import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('gold plume ramp stays visible and the coverage split is read from the extract', async () => {
  const [access, source, page, script] = await Promise.all([
    read('../src/accessibility.css'),
    read('../src/real-app.js'),
    read('../index.html'),
    read('../scripts/build_real_dataset.py')
  ]);
  for (const gold of ['#C39A1B', '#9A6B00', '#714700', '#FFF1A8', '#F3C651', '#B7791F']) {
    assert.match(access, new RegExp(gold));
  }
  for (const unrelated of ['#005e5c', '#007C7A', '#853000', '#592000']) {
    assert.doesNotMatch(access, new RegExp(unrelated, 'i'));
  }
  assert.doesNotMatch(access, /day\.coverage-distant/);
  assert.match(source, /coverage_quartile_summary/);
  assert.match(source, /coverageSummaryNote/);
  assert.match(page, /id="coverageSummary"/);
  assert.match(page, /light gold and dashed/);
  assert.match(script, /coverage_quartile_summary/);
  assert.match(script, /MIN_NEAR_FRACTION|min_near_fraction|0\.9/);
  const styles = await read('../src/styles.css');
  assert.match(styles, /\.evidence-possible\{border-top:4px solid #B7791F\}/);
  assert.match(styles, /\.evidence-possible span\{color:#714700\}/);
  assert.doesNotMatch(styles, /\.evidence-possible\{border-top:4px solid #ee5b55\}/);
});
