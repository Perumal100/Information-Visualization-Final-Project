// Dashboard records are derived from the EPA AQS, NOAA HMS, CDC/ATSDR SVI,
// and 2020 Census files named in the approved abstract. See data methodology.
let DATA;
let TRACTS = [];
let dates = [];
let calendarSummaries = {};
const SVI_COLORS = ['#467A91', '#356D87', '#245A75', '#123F5D'];
const state = { dateIndex: 0, tractId: null, group: 'all', playing: false, timer: null, story: 'smoke' };
const calendarState = { tractId: null, dateIndex: null };
const MAX_MONITOR_DISTANCE_KM = 50;
const $ = (selector) => document.querySelector(selector);
const range = $('#dateRange');
const prettyDate = (date) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(date);
const selectedTract = () => TRACTS.find((tract) => tract.id === state.tractId);
const activeTracts = () => state.group === 'all' ? TRACTS : TRACTS.filter((tract) => tract.sviQuartile === Number(state.group));
const record = (dateIndex, tract) => tract.records[dateIndex];
const plumeName = (density) => ['No HMS plume', 'Light HMS plume', 'Medium HMS plume', 'Dense HMS plume'][density] || 'No HMS plume';
const coverageBucket = (item) => item.nearest_monitor_km === null ? 'none' : item.nearest_monitor_km <= MAX_MONITOR_DISTANCE_KM ? 'within' : 'beyond';
const coverageName = (item) => coverageBucket(item) === 'within' ? 'Within 50 km' : coverageBucket(item) === 'beyond' ? 'Beyond 50 km' : 'No reporting monitor';
const coverageText = (item) => coverageBucket(item) === 'within' ? `Nearest reporting monitor: ${item.nearest_monitor_km} km, within the 50 km statewide rule` : coverageBucket(item) === 'beyond' ? `Nearest reporting monitor: ${item.nearest_monitor_km} km, beyond the 50 km rule and excluded from statewide smoke-day counts` : 'No reporting monitor on this date, excluded from statewide smoke-day counts';
const mapX = (longitude) => 30 + (longitude + 125) / 11 * 385;
const mapY = (latitude) => 585 - (latitude - 32) / 11 * 545;
const CALIFORNIA_BOUNDARY = [[-124.42, 42.0], [-120.0, 42.0], [-114.13, 34.9], [-114.48, 34.5], [-114.62, 34.1], [-114.62, 33.4], [-114.72, 32.72], [-117.13, 32.53], [-117.27, 33.0], [-118.38, 33.72], [-119.5, 34.08], [-120.52, 34.45], [-120.78, 35.1], [-121.38, 36.02], [-121.97, 36.88], [-122.36, 37.76], [-122.62, 38.4], [-123.15, 39.25], [-123.74, 40.15], [-124.25, 41.02], [-124.42, 42.0]];

function calendarPmColor(pm25) {
  if (pm25 === null) return '#eef0f4';
  const bounded = Math.min(55, Math.max(0, pm25));
  return `hsl(273 42% ${95 - bounded / 55 * 50}%)`;
}
function repeatedSmokeStats(tract) {
  let repeatedRuns = 0; let longestRun = 0; let currentRun = 0; let previousDate = null;
  const closeRun = () => { if (currentRun >= 2) repeatedRuns += 1; longestRun = Math.max(longestRun, currentRun); currentRun = 0; };
  tract.records.forEach((item) => {
    const date = new Date(`${item.date}T00:00:00Z`);
    const contiguous = previousDate && date - previousDate === 86400000;
    if (!contiguous) closeRun();
    if (item.smoke_day) currentRun += 1; else closeRun();
    previousDate = date;
  });
  closeRun();
  return { repeatedRuns, longestRun };
}
function setPlaying(playing) {
  state.playing = playing;
  const button = $('#playButton'); button.setAttribute('aria-pressed', String(playing)); button.innerHTML = playing ? '<span aria-hidden="true">Ⅱ</span> Pause' : '<span aria-hidden="true">▶</span> Play';
  window.clearInterval(state.timer);
  if (playing) state.timer = window.setInterval(() => update({ dateIndex: (state.dateIndex + 1) % dates.length }), 520);
}
function update(change) {
  Object.assign(state, change);
  if ('group' in change && !('tractId' in change) && state.group !== 'all') state.tractId = TRACTS.find((tract) => tract.sviQuartile === Number(state.group)).id;
  if ('tractId' in change && !('group' in change)) state.group = String(selectedTract().sviQuartile);
  range.value = String(state.dateIndex); $('#tractSelect').value = state.tractId; $('#groupSelect').value = state.group; render();
}
function setStory(story) {
  setPlaying(false); state.story = story;
  const distant = TRACTS.find((tract) => tract.records.some((item) => coverageBucket(item) !== 'within')) || TRACTS[0];
  const high = TRACTS.find((tract) => tract.sviQuartile === 4) || TRACTS[0];
  const smokyDate = Math.max(...dates.map((_, index) => record(index, TRACTS[0]).plume_density));
  const changes = { smoke: { dateIndex: Math.max(0, TRACTS[0].records.findIndex((item) => item.plume_density === smokyDate)), tractId: TRACTS[0].id, group: 'all' }, coverage: { dateIndex: Math.max(0, distant.records.findIndex((item) => item.coverage_flag !== 'near')), tractId: distant.id, group: 'all' }, vulnerability: { dateIndex: 0, tractId: high.id, group: '4' } };
  document.querySelectorAll('[data-story]').forEach((button) => button.classList.toggle('is-active', button.dataset.story === story)); update(changes[story]);
}
function setupControls() {
  $('#tractSelect').innerHTML = TRACTS.map((tract) => `<option value="${tract.id}">${tract.name} · ${tract.county}</option>`).join('');
  range.addEventListener('input', (event) => update({ dateIndex: Number(event.target.value) }));
  $('#previousDate').addEventListener('click', () => update({ dateIndex: Math.max(0, state.dateIndex - 1) }));
  $('#nextDate').addEventListener('click', () => update({ dateIndex: Math.min(dates.length - 1, state.dateIndex + 1) }));
  $('#playButton').addEventListener('click', () => setPlaying(!state.playing));
  $('#tractSelect').addEventListener('change', (event) => update({ tractId: event.target.value }));
  $('#groupSelect').addEventListener('change', (event) => update({ group: event.target.value }));
  $('#chartReset').addEventListener('click', () => update({ group: 'all' }));
  document.querySelectorAll('[data-story]').forEach((button) => button.addEventListener('click', () => setStory(button.dataset.story)));
  const openGuide = () => { const guide = $('#guide'); guide.hidden = false; guide.tabIndex = -1; $('#guideButton').setAttribute('aria-expanded', 'true'); $('#guideButton').textContent = 'Guide opened below'; guide.scrollIntoView({ behavior: 'smooth', block: 'start' }); window.setTimeout(() => guide.focus({ preventScroll: true }), 350); };
  $('#guideButton').addEventListener('click', openGuide); $('#navGuide').addEventListener('click', openGuide);
  const help = { map: ['The map separates evidence types', 'Light-to-dark gold, patterned outlines are NOAA HMS smoke polygons: possible smoke aloft, not ground-level PM2.5. Dark navy dots are EPA AQS monitors. Six real Census tract centroids appear as blue squares, with light-to-dark blue showing ordered CDC/ATSDR SVI quartiles. The map is explicitly an example view; the statewide charts summarize all 9,109 matched tracts.'], calendar: ['The timeline keeps measurements separate', 'Each square is one study date for the selected real tract. Its sequential purple color encodes only the nearest reporting EPA AQS PM2.5 value. The ordered gold border indicates NOAA HMS plume density. Monitor coverage is moved into the separate aligned strip below, so the cell does not overload several meanings. This is not a tract-level PM2.5 estimate.'], chart: ['The comparisons answer two statewide questions', 'The upper bars summarize monitor-supported smoke days, and the lower bars summarize repeated runs of two or more consecutive smoke days, across all 9,109 matched California tracts. A day counts only when an HMS plume intersects a tract, the nearest AQS monitor is within 50 km, and that monitor reports PM2.5 at or above 12 µg/m³. The visible interval marks are 95% bootstrap confidence intervals for the mean. A separate table repeats those means for tracts with a monitor within 50 km on at least 90% of dates. These are descriptive group comparisons, not an equity-effect estimate.'] };
  document.querySelectorAll('[data-help]').forEach((button) => button.addEventListener('click', () => { const [title, text] = help[button.dataset.help]; $('#helpTitle').textContent = title; $('#helpText').textContent = text; $('#helpDialog').hidden = false; $('#closeHelp').focus(); }));
  const closeHelp = () => { $('#helpDialog').hidden = true; }; $('#closeHelp').addEventListener('click', closeHelp); $('#helpAction').addEventListener('click', closeHelp); $('#helpDialog').addEventListener('click', (event) => { if (event.target === $('#helpDialog')) closeHelp(); });
}
function renderMetrics() {
  const tract = selectedTract(); const r = record(state.dateIndex, tract);
  $('#dateOutput').textContent = prettyDate(dates[state.dateIndex]); $('#selectionSummary').textContent = `${tract.county.replace(' County', '')} County · ${prettyDate(dates[state.dateIndex])}`;
  $('#plumeMetric').textContent = plumeName(r.plume_density); $('#plumeDetail').textContent = r.plume_density ? 'Possible smoke aloft from NOAA HMS' : 'No NOAA HMS plume intersected this tract';
  $('#pmMetric').textContent = r.nearest_monitor_pm25 === null ? 'No reading' : `${r.nearest_monitor_pm25} µg/m³`; $('#pmDetail').textContent = 'Nearest reporting EPA AQS monitor, not a tract estimate';
  $('#coverageMetric').textContent = r.nearest_monitor_km === null ? 'No monitor' : `${r.nearest_monitor_km} km`; $('#coverageDetail').textContent = coverageText(r);
  $('#sviMetric').textContent = `SVI Q${tract.sviQuartile}`; $('#sviDetail').textContent = tract.sviQuartile === 4 ? 'Higher statewide vulnerability group' : tract.sviQuartile === 1 ? 'Lower statewide vulnerability group' : 'Middle statewide vulnerability group';
  $('#mapCaption').textContent = `${tract.name}, ${tract.county}, is selected. Its tract centroid is one of six readable map examples; coverage is ${coverageName(r).toLowerCase()} on this date.`; $('#timelineContext').textContent = `Nearest-monitor PM2.5 reading by day for ${tract.name}`;
  const plume = plumeName(r.plume_density); const monitor = r.nearest_monitor_pm25 === null ? 'Not reported' : `${r.nearest_monitor_pm25} µg/m³`;
  $('#placeEvidenceTitle').textContent = `${tract.name}, ${tract.county}`; $('#placeEvidenceDate').textContent = prettyDate(dates[state.dateIndex]);
  $('#placeEvidencePlume').textContent = plume; $('#placeEvidencePm').textContent = monitor; $('#placeEvidenceCoverage').textContent = r.nearest_monitor_km === null ? 'No reporting monitor' : `${r.nearest_monitor_km} km`;
  const persistence = repeatedSmokeStats(tract);
  $('#placeEvidenceRuns').textContent = `${persistence.repeatedRuns} repeated run${persistence.repeatedRuns === 1 ? '' : 's'}`;
  $('#placeEvidenceRunDetail').textContent = persistence.longestRun ? `Longest run: ${persistence.longestRun} consecutive day${persistence.longestRun === 1 ? '' : 's'}; runs require 2+ days` : 'No consecutive monitor-supported smoke days';
  $('#placeEvidenceSummary').textContent = r.plume_density > 0 ? `${plume} is the possible smoke signal for this date. Compare it with the reporting monitor and distance before interpreting conditions near this tract.` : `No NOAA HMS plume intersects this tract on this date. The monitor and coverage cues remain visible so absence of a plume is not mistaken for a complete exposure estimate.`;
}
function svgPath(geometry) {
  const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
  return rings.map((ring) => ring.map(([lon, lat], index) => `${index ? 'L' : 'M'}${mapX(lon).toFixed(1)} ${mapY(lat).toFixed(1)}`).join(' ') + 'Z').join(' ');
}
function renderMap() {
  const map = $('#map'); const tract = selectedTract(); const active = activeTracts(); const dayPlumes = DATA.plumes[tract.records[state.dateIndex].date] || []; const dayMonitors = DATA.monitors[tract.records[state.dateIndex].date] || [];
  const plumeColors = ['#FFF1A8', '#F3C651', '#B7791F'];
  const plumeStrokes = ['8 4', '3 3', 'none'];
  const stateBoundary = svgPath({ type: 'Polygon', coordinates: [CALIFORNIA_BOUNDARY] });
  const plumes = dayPlumes.map((item) => `<path class="plume plume-${item.density}" fill="${plumeColors[item.density - 1]}" stroke-dasharray="${plumeStrokes[item.density - 1]}" d="${svgPath(item.geometry)}"/>`).join('');
  const nodes = TRACTS.map((item) => { const r = record(state.dateIndex, item); const distant = coverageBucket(r) !== 'within'; const classes = `tract ${item.id === tract.id ? 'selected' : ''} ${!active.includes(item) ? 'dimmed' : ''}`; return `<g><rect class="${classes}" data-tract="${item.id}" x="${mapX(item.longitude) - 9}" y="${mapY(item.latitude) - 9}" width="18" height="18" rx="4" fill="${SVI_COLORS[item.sviQuartile - 1]}"><title>${item.name}: SVI quartile ${item.sviQuartile}; ${coverageText(r)}</title></rect>${distant ? `<rect pointer-events="none" x="${mapX(item.longitude) - 9}" y="${mapY(item.latitude) - 9}" width="18" height="18" rx="4" fill="url(#hatch)"/>` : ''}</g>`; }).join('');
  const monitors = dayMonitors.map((item) => `<g><circle class="monitor" cx="${mapX(item.longitude)}" cy="${mapY(item.latitude)}" r="4" fill="#243B53"><title>${item.id}: ${item.pm25} µg/m³</title></circle></g>`).join('');
  map.innerHTML = `<title id="mapTitle">California smoke explorer map</title><desc id="mapDesc">A geographic map of California. The state boundary provides orientation. Light-to-dark gold, dashed, dotted, and solid smoke outlines distinguish ordered light, medium, and dense NOAA HMS possible-smoke polygons. Dark navy monitor dots show EPA AQS observations. Six blue squares are selected real Census tract centroids, ordered from lower to higher CDC and ATSDR SVI quartiles. Hatched tract squares are beyond the 50 km monitor rule or have no reporting monitor.</desc><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y2="0" x2="0" y1="6" stroke="#344054" stroke-width="2"/></pattern><clipPath id="california-clip"><path d="${stateBoundary}"/></clipPath></defs><rect x="15" y="15" width="410" height="580" rx="18" fill="#eaf5fb"/><text x="52" y="325" class="map-water-label">PACIFIC</text><text x="52" y="342" class="map-water-label">OCEAN</text><path class="state-land" d="${stateBoundary}"/><g clip-path="url(#california-clip)"><g aria-label="Possible NOAA HMS smoke plumes">${plumes}</g><g aria-label="Six selected real Census tract centroids colored by SVI group">${nodes}</g><g aria-label="EPA AQS monitors">${monitors}</g></g><path class="state-boundary" d="${stateBoundary}"/><text x="227" y="250" class="map-state-label">CALIFORNIA</text><text x="20" y="584" class="chart-label">California study boundary, geographic longitude and latitude</text>`;
  map.querySelectorAll('[data-tract]').forEach((node) => node.addEventListener('click', () => update({ tractId: node.dataset.tract })));
}
function renderCalendar() {
  const container = $('#calendar'); const tract = selectedTract();
  if (!container.children.length) {
    container.innerHTML = dates.map((date, index) => `<button class="day" type="button" data-day="${index}" data-month-start="${date.getUTCDate() === 1}"></button>`).join('');
    $('#coverageStrip').innerHTML = dates.map((date, index) => `<span class="coverage-mark" data-coverage-day="${index}" aria-hidden="true"></span>`).join('');
    const move = (index) => { const next = Math.max(0, Math.min(dates.length - 1, index)); update({ dateIndex: next }); window.requestAnimationFrame(() => container.querySelector(`[data-day="${next}"]`).focus()); };
    container.querySelectorAll('[data-day]').forEach((node) => {
      node.addEventListener('click', () => update({ dateIndex: Number(node.dataset.day) }));
      node.addEventListener('keydown', (event) => {
        const index = Number(node.dataset.day); const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -31, ArrowDown: 31 }[event.key];
        if (step !== undefined) { event.preventDefault(); move(index + step); }
        if (event.key === 'Home') { event.preventDefault(); move(0); }
        if (event.key === 'End') { event.preventDefault(); move(dates.length - 1); }
      });
    });
  }
  const tiles = container.querySelectorAll('[data-day]'); const coverageMarks = $('#coverageStrip').querySelectorAll('[data-coverage-day]');
  const updateTile = (tile, index) => { const item = calendarSummaries[tract.id][index]; const label = `${prettyDate(dates[index])}: ${tract.name}; nearest EPA AQS PM2.5 ${item.nearest_monitor_pm25 === null ? 'not reported' : `${item.nearest_monitor_pm25} µg/m³`}; ${plumeName(item.plume_density)}; ${coverageText(item)}; ${item.smoke_day ? 'meets the documented monitor-supported smoke-day rule.' : 'does not meet the documented monitor-supported smoke-day rule.'}`; tile.className = `day plume-${item.plume_density}`; tile.style.background = calendarPmColor(item.nearest_monitor_pm25); tile.style.backgroundImage = 'none'; tile.title = label; tile.setAttribute('aria-label', label); };
  const updateCoverageMark = (mark, index) => { const item = calendarSummaries[tract.id][index]; const bucket = coverageBucket(item); mark.className = `coverage-mark coverage-${bucket}`; mark.title = `${prettyDate(dates[index])}: ${coverageText(item)}`; };
  const changed = calendarState.tractId !== tract.id; if (changed) { tiles.forEach(updateTile); coverageMarks.forEach(updateCoverageMark); }
  if (changed || calendarState.dateIndex === null) { tiles.forEach((tile, index) => { const selected = index === state.dateIndex; tile.classList.toggle('is-selected', selected); tile.setAttribute('aria-pressed', String(selected)); coverageMarks[index].classList.toggle('is-selected', selected); }); }
  else if (calendarState.dateIndex !== state.dateIndex) { const previous = tiles[calendarState.dateIndex]; const next = tiles[state.dateIndex]; previous.classList.remove('is-selected'); previous.setAttribute('aria-pressed', 'false'); next.classList.add('is-selected'); next.setAttribute('aria-pressed', 'true'); coverageMarks[calendarState.dateIndex].classList.remove('is-selected'); coverageMarks[state.dateIndex].classList.add('is-selected'); }
  calendarState.tractId = tract.id; calendarState.dateIndex = state.dateIndex;
}
function renderComparisonChart(svg, values, metric) {
  const plot = { left: 86, right: 640, top: 72, bottom: metric === 'days' ? 266 : 226 };
  const rawCeiling = Math.max(...values.map((value) => value.high));
  const step = rawCeiling > 50 ? 50 : rawCeiling > 10 ? 10 : rawCeiling > 2 ? 2 : 1;
  const ceiling = Math.max(step, Math.ceil(rawCeiling / step) * step);
  const y = (value) => plot.bottom - value / ceiling * (plot.bottom - plot.top);
  const ticks = Array.from({ length: 5 }, (_, index) => Number((ceiling / 4 * index).toFixed(1)));
  const x = (quartile) => 110 + (quartile - 1) * 137;
  const title = metric === 'days' ? 'Mean monitor-supported smoke days (of 765)' : 'Mean repeated smoke runs (2+ consecutive days)';
  const noun = metric === 'days' ? 'monitor-supported smoke days' : 'repeated smoke runs';
  const grids = ticks.map((tick) => `<line class="gridline" x1="${plot.left}" x2="${plot.right}" y1="${y(tick)}" y2="${y(tick)}"/><text class="chart-label" x="${plot.left - 14}" y="${y(tick) + 5}" text-anchor="end">${tick}</text>`).join('');
  const bars = values.map((value) => { const focused = state.group === 'all' || Number(state.group) === value.quartile; const selected = Number(state.group) === value.quartile; const barY = y(value.mean); const labelY = Math.max(56, y(value.high) - 14); return `<g class="comparison-bar ${selected ? 'selected' : ''}" data-quartile="${value.quartile}" role="button" tabindex="0" aria-label="Focus on SVI quartile ${value.quartile}: ${value.mean} ${noun} across ${value.n} tracts; visible 95% bootstrap interval ${value.low} to ${value.high}" opacity="${focused ? 1 : .22}"><title>SVI Q${value.quartile}: mean ${value.mean}; 95% bootstrap interval ${value.low} to ${value.high}</title><rect x="${x(value.quartile)}" y="${barY}" width="84" height="${plot.bottom - barY}" rx="10" fill="${SVI_COLORS[value.quartile - 1]}"/><rect class="bar-outline" x="${x(value.quartile)}" y="${barY}" width="84" height="${plot.bottom - barY}" rx="10" fill="none"/><line class="confidence-line" x1="${x(value.quartile) + 42}" x2="${x(value.quartile) + 42}" y1="${y(value.low)}" y2="${y(value.high)}"/><line class="confidence-cap" x1="${x(value.quartile) + 30}" x2="${x(value.quartile) + 54}" y1="${y(value.low)}" y2="${y(value.low)}"/><line class="confidence-cap" x1="${x(value.quartile) + 30}" x2="${x(value.quartile) + 54}" y1="${y(value.high)}" y2="${y(value.high)}"/><rect class="value-backplate" x="${x(value.quartile) + 15}" y="${labelY - 17}" width="54" height="22" rx="11"/><text class="chart-value" x="${x(value.quartile) + 42}" y="${labelY}" text-anchor="middle">${value.mean}</text><text class="chart-label chart-category" x="${x(value.quartile) + 42}" y="${plot.bottom + 30}" text-anchor="middle">SVI Q${value.quartile}</text></g>`; }).join('');
  svg.innerHTML = `<text class="chart-axis-title" x="${plot.left}" y="34">${title}</text>${grids}<line class="axis" x1="${plot.left}" x2="${plot.right}" y1="${plot.bottom}" y2="${plot.bottom}"/>${bars}`;
  svg.querySelectorAll('[data-quartile]').forEach((bar) => { const choose = () => { const group = Number(bar.dataset.quartile); update({ group: String(group), tractId: TRACTS.find((tract) => tract.sviQuartile === group).id }); }; bar.addEventListener('click', choose); bar.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(); } }); });
}
function formatInterval(mean, low, high) {
  return `${Number(mean).toFixed(1)} (${Number(low).toFixed(1)}–${Number(high).toFixed(1)})`;
}
function intervalsOverlap(aLow, aHigh, bLow, bHigh) {
  return Number(aLow) <= Number(bHigh) && Number(bLow) <= Number(aHigh);
}
function renderCoverageSummary() {
  const note = $('#coverageSummaryNote');
  const body = $('#coverageSummaryBody');
  const summary = DATA.coverage_quartile_summary;
  if (!summary || !Array.isArray(summary.groups)) {
    note.textContent = 'This extract does not yet include the separate well-covered tract summary.';
    body.innerHTML = '';
    return;
  }
  const groups = summary.groups;
  const q1 = groups.find((group) => group.quartile === 1);
  const q4 = groups.find((group) => group.quartile === 4);
  let comparison = '';
  if (q1 && q4 && q1.well_covered_tracts && q4.well_covered_tracts) {
    const daysOverlap = intervalsOverlap(q1.well_covered_ci_low, q1.well_covered_ci_high, q4.well_covered_ci_low, q4.well_covered_ci_high);
    const runsOverlap = intervalsOverlap(q1.well_covered_wave_ci_low, q1.well_covered_wave_ci_high, q4.well_covered_wave_ci_low, q4.well_covered_wave_ci_high);
    const days = (group) => `<span class="coverage-interval">${formatInterval(group.well_covered_mean_smoke_days, group.well_covered_ci_low, group.well_covered_ci_high)}</span>`;
    const runs = (group) => `<span class="coverage-interval">${formatInterval(group.well_covered_mean_smoke_waves, group.well_covered_wave_ci_low, group.well_covered_wave_ci_high)}</span>`;
    comparison = ` Among these tracts, SVI Q4 averages ${days(q4)} smoke days and ${runs(q4)} repeated runs, compared with ${days(q1)} days and ${runs(q1)} runs in SVI Q1. The smoke-day intervals ${daysOverlap ? 'overlap' : 'do not overlap'}, and the repeated-run intervals ${runsOverlap ? 'overlap' : 'do not overlap'}.`;
  }
  note.innerHTML = `${summary.rule}${comparison}`;
  const cards = groups.map((group) => `<article class="coverage-group"><h5>SVI Q${group.quartile}</h5><p><strong>${group.well_covered_tracts.toLocaleString()}</strong> well-covered tracts, <strong>${group.low_coverage_tracts.toLocaleString()}</strong> low-coverage tracts</p><p>Smoke days <span class="coverage-interval">${formatInterval(group.well_covered_mean_smoke_days, group.well_covered_ci_low, group.well_covered_ci_high)}</span></p><p>Repeated runs <span class="coverage-interval">${formatInterval(group.well_covered_mean_smoke_waves, group.well_covered_wave_ci_low, group.well_covered_wave_ci_high)}</span></p><p>Low-coverage mean smoke days <span class="coverage-interval">${Number(group.low_coverage_mean_smoke_days).toFixed(1)}</span></p></article>`).join('');
  body.innerHTML = `<div class="coverage-groups">${cards}</div>`;
}
function renderComparison() {
  const values = DATA.quartile_summary.map((value) => ({ quartile: value.quartile, mean: value.mean_smoke_days, low: value.ci_low, high: value.ci_high, n: value.tract_count }));
  const waves = DATA.quartile_summary.map((value) => ({ quartile: value.quartile, mean: value.mean_smoke_waves, low: value.wave_ci_low, high: value.wave_ci_high, n: value.tract_count }));
  renderComparisonChart($('#comparison'), values, 'days'); renderComparisonChart($('#waveComparison'), waves, 'waves');
  const lower = values[0]; const higher = values[values.length - 1]; const lowerWave = waves[0]; const higherWave = waves[waves.length - 1];
  $('#chartFinding').textContent = `Observed statewide difference: SVI Q${higher.quartile} averages ${higher.mean.toFixed(1)} smoke days and ${higherWave.mean.toFixed(1)} repeated runs per tract, compared with ${lower.mean.toFixed(1)} days and ${lowerWave.mean.toFixed(1)} runs in SVI Q${lower.quartile}. Read the visible intervals before comparing groups. This is not a causal or equity-effect estimate.`;
  const filtered = state.group !== 'all'; $('#chartFocus').textContent = filtered ? `Focused on SVI Q${state.group}. Both statewide charts and the six mapped examples now share that filter.` : `Bars summarize ${DATA.scope.tracts.toLocaleString()} matched California tracts after applying the 50 km monitor rule; select a bar to focus an example group.`; $('#chartReset').hidden = !filtered;
  renderCoverageSummary();
}
function render() { renderMetrics(); renderMap(); renderCalendar(); renderComparison(); }
async function loadDashboardData() {
  const parts = await Promise.all([
    fetch('data/processed/dashboard-data.part1'),
    fetch('data/processed/dashboard-data.part2'),
    fetch('data/processed/dashboard-data.part3'),
  ]);
  if (parts.every((response) => response.ok)) {
    const chunks = await Promise.all(parts.map((response) => response.text()));
    return JSON.parse(chunks.join(''));
  }
  const response = await fetch('data/processed/dashboard-data.json');
  if (!response.ok) throw new Error(`data request failed (${response.status})`);
  return response.json();
}
async function boot() {
  try {
    DATA = await loadDashboardData();
    dates = DATA.tracts[0].records.map((item) => new Date(`${item.date}T00:00:00Z`));
    TRACTS = DATA.tracts.map((tract) => ({ ...tract, sviQuartile: tract.svi_quartile }));
    calendarSummaries = Object.fromEntries(TRACTS.map((tract) => [tract.id, tract.records])); state.tractId = TRACTS[0].id; range.max = String(dates.length - 1);
    $('#dataStatus').textContent = 'Verified public data'; $('#dataCallout').innerHTML = '<strong>Data note:</strong> EPA AQS readings stay at monitors; HMS plumes indicate possible smoke aloft. The dashboard makes monitor coverage visible instead of estimating unmeasured tract PM2.5.';
    $('#scopeDates').textContent = DATA.scope.dates.toLocaleString(); $('#scopeTracts').textContent = DATA.scope.tracts.toLocaleString(); $('#scopeGroups').textContent = DATA.quartile_summary.length; $('#scopeRule').textContent = '12 µg/m³';
    $('#chartSummary').textContent = `Mean monitor-supported smoke days across ${DATA.scope.tracts.toLocaleString()} matched California tracts, June-October 2020-2024.`;
    setupControls(); render();
  } catch (error) { $('#dataStatus').textContent = 'Data load error'; $('#dataCallout').textContent = `The verified analytical extract could not load: ${error.message}`; console.error(error); }
}
boot();
