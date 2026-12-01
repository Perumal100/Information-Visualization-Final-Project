// Deterministic fixture values are used only to test the interface. See docs/data-methodology.md.
const TRACTS = [
  { id: '06067000100', name: 'Sacramento, Q1', county: 'Sacramento', sviQuartile: 1, x: 250, y: 160, nearestMonitorKm: 4.2 },
  { id: '06067000200', name: 'Sacramento, Q2', county: 'Sacramento', sviQuartile: 2, x: 278, y: 188, nearestMonitorKm: 14.6 },
  { id: '06085000100', name: 'Santa Clara, Q2', county: 'Santa Clara', sviQuartile: 2, x: 158, y: 337, nearestMonitorKm: 3.1 },
  { id: '06085000200', name: 'Santa Clara, Q3', county: 'Santa Clara', sviQuartile: 3, x: 188, y: 370, nearestMonitorKm: 31.8 },
  { id: '06037000100', name: 'Los Angeles, Q3', county: 'Los Angeles', sviQuartile: 3, x: 220, y: 492, nearestMonitorKm: 7.8 },
  { id: '06037000200', name: 'Los Angeles, Q4', county: 'Los Angeles', sviQuartile: 4, x: 250, y: 524, nearestMonitorKm: 42.5 }
];
const MONITORS = [{ label: 'Sacramento', x: 245, y: 165 }, { label: 'San Jose', x: 157, y: 340 }, { label: 'Los Angeles', x: 218, y: 490 }];
const SVI_COLORS = ['#cfe9f0', '#8ec5d6', '#4f99b6', '#195d83'];
const dates = [];
for (let year = 2020; year <= 2024; year += 1) for (let month = 5; month <= 9; month += 1) for (let day = 1; day <= new Date(Date.UTC(year, month + 1, 0)).getUTCDate(); day += 1) dates.push(new Date(Date.UTC(year, month, day)));
const state = { dateIndex: 0, tractId: TRACTS[0].id, group: 'all', playing: false, timer: null, story: 'smoke' };
const calendarState = { tractId: null, dateIndex: null };
const $ = (selector) => document.querySelector(selector);
const range = $('#dateRange');
range.max = String(dates.length - 1);
const prettyDate = (date) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(date);
const selectedTract = () => TRACTS.find((tract) => tract.id === state.tractId);
const activeTracts = () => state.group === 'all' ? TRACTS : TRACTS.filter((tract) => tract.sviQuartile === Number(state.group));

function record(dateIndex, tract) {
  const n = (dateIndex * 29 + Number(tract.id.slice(-3)) * 17 + tract.sviQuartile * 11) % 101;
  const plumeDensity = n > 76 ? 3 : n > 49 ? 2 : n > 26 ? 1 : 0;
  const pm25 = Math.round((5 + n * .48 + tract.sviQuartile * 1.8) * 10) / 10;
  return { pm25, plumeDensity, composite: Math.min(100, Math.round(n * .72 + plumeDensity * 9)), smokeDay: plumeDensity > 0 && pm25 >= 12 };
}
function plumeName(density) { return ['No visible plume', 'Light plume', 'Medium plume', 'Dense plume'][density]; }
function coverageName(distance) { return distance >= 25 ? 'Limited' : 'Nearby'; }
function coverageText(distance) { return distance >= 25 ? 'Hatched: farther than 25 km' : 'Monitor is within 25 km'; }
// Pre-aggregate the fixture by tract. During playback, only the two tiles whose
// selected state changes need a DOM update rather than reconstructing 765 cells.
const calendarSummaries = Object.fromEntries(TRACTS.map((tract) => [tract.id, dates.map((_, index) => record(index, tract))]));
function setPlaying(playing) {
  state.playing = playing;
  const button = $('#playButton'); button.setAttribute('aria-pressed', String(playing)); button.innerHTML = playing ? '<span aria-hidden="true">Ⅱ</span> Pause' : '<span aria-hidden="true">▶</span> Play';
  window.clearInterval(state.timer);
  if (playing) state.timer = window.setInterval(() => update({ dateIndex: (state.dateIndex + 1) % dates.length }), 520);
}
function update(change) {
  Object.assign(state, change);
  // Keep the place and vulnerability controls speaking about the same community.
  // A group selection chooses a representative tract; choosing a tract updates its group.
  if ('group' in change && !('tractId' in change) && state.group !== 'all') {
    state.tractId = TRACTS.find((tract) => tract.sviQuartile === Number(state.group)).id;
  }
  if ('tractId' in change && !('group' in change)) {
    state.group = String(selectedTract().sviQuartile);
  }
  range.value = String(state.dateIndex); $('#tractSelect').value = state.tractId; $('#groupSelect').value = state.group;
  render();
}
function setStory(story) {
  setPlaying(false); state.story = story;
  const changes = {
    smoke: { dateIndex: 0, tractId: '06067000100', group: 'all' },
    coverage: { dateIndex: 116, tractId: '06085000200', group: 'all' },
    vulnerability: { dateIndex: 336, tractId: '06037000200', group: '4' }
  };
  document.querySelectorAll('[data-story]').forEach((button) => button.classList.toggle('is-active', button.dataset.story === story));
  update(changes[story]);
}
function setupControls() {
  $('#tractSelect').innerHTML = TRACTS.map((tract) => `<option value="${tract.id}">${tract.name}</option>`).join('');
  range.addEventListener('input', (event) => update({ dateIndex: Number(event.target.value) }));
  $('#previousDate').addEventListener('click', () => update({ dateIndex: Math.max(0, state.dateIndex - 1) }));
  $('#nextDate').addEventListener('click', () => update({ dateIndex: Math.min(dates.length - 1, state.dateIndex + 1) }));
  $('#playButton').addEventListener('click', () => setPlaying(!state.playing));
  $('#tractSelect').addEventListener('change', (event) => update({ tractId: event.target.value }));
  $('#groupSelect').addEventListener('change', (event) => update({ group: event.target.value }));
  $('#chartReset').addEventListener('click', () => update({ group: 'all' }));
  document.querySelectorAll('[data-story]').forEach((button) => button.addEventListener('click', () => setStory(button.dataset.story)));
  const openGuide = () => {
    const guide = $('#guide');
    guide.hidden = false;
    guide.tabIndex = -1;
    $('#guideButton').setAttribute('aria-expanded', 'true');
    $('#guideButton').textContent = 'Guide opened below';
    guide.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => guide.focus({ preventScroll: true }), 350);
  };
  $('#guideButton').addEventListener('click', openGuide);
  $('#navGuide').addEventListener('click', openGuide);
  const help = { map: ['The map separates evidence types', 'Warm translucent shapes are possible smoke plumes from satellite interpretation. Purple dots are monitors. Blue squares are tract-level social-vulnerability groups. Hatching does not mean more smoke - it means the nearest monitor is farther away.'], calendar: ['The timeline makes repetition visible', 'Each colored square represents one date in the June-to-October study window. Click a square to update every view. Darker purple is only a design-test composite, so it should never be read as an official PM2.5 value for a tract.'], chart: ['The comparison is descriptive', 'The bars show illustrative smoke-day counts by vulnerability quartile over the study window. Highlight a group to focus the comparison. It can suggest questions worth investigating, but cannot establish a cause.'] };
  document.querySelectorAll('[data-help]').forEach((button) => button.addEventListener('click', () => { const [title, text] = help[button.dataset.help]; $('#helpTitle').textContent = title; $('#helpText').textContent = text; $('#helpDialog').hidden = false; $('#closeHelp').focus(); }));
  const closeHelp = () => { $('#helpDialog').hidden = true; };
  $('#closeHelp').addEventListener('click', closeHelp); $('#helpAction').addEventListener('click', closeHelp); $('#helpDialog').addEventListener('click', (event) => { if (event.target === $('#helpDialog')) closeHelp(); });
}
function renderMetrics() {
  const tract = selectedTract(); const r = record(state.dateIndex, tract); const distant = tract.nearestMonitorKm >= 25;
  $('#dateOutput').textContent = prettyDate(dates[state.dateIndex]);
  $('#selectionSummary').textContent = `${tract.county} · ${prettyDate(dates[state.dateIndex])}`;
  $('#plumeMetric').textContent = plumeName(r.plumeDensity); $('#plumeDetail').textContent = r.plumeDensity ? 'Satellite smoke signal' : 'No satellite smoke signal';
  $('#pmMetric').textContent = `${r.pm25} µg/m³`; $('#coverageMetric').textContent = `${tract.nearestMonitorKm} km`; $('#coverageDetail').textContent = coverageText(tract.nearestMonitorKm);
  $('#sviMetric').textContent = `SVI Q${tract.sviQuartile}`; $('#sviDetail').textContent = tract.sviQuartile === 4 ? 'Higher vulnerability group' : tract.sviQuartile === 1 ? 'Lower vulnerability group' : 'Middle vulnerability group';
  $('#mapCaption').textContent = `${tract.name} is selected. Its monitor coverage is ${coverageName(tract.nearestMonitorKm).toLowerCase()} (${tract.nearestMonitorKm} km).`;
  $('#timelineContext').textContent = `Daily signal for ${tract.name}`;
}
function renderMap() {
  const map = $('#map'); const tract = selectedTract(); const active = activeTracts(); const shift = (state.dateIndex % 13) - 6;
  const plumes = `<path class="plume" fill="#f6c945" d="M75 ${165 + shift} Q180 108 291 194 Q180 255 64 213Z"/><path class="plume" fill="#fb8b3e" d="M72 ${302 - shift} Q194 241 325 331 Q205 387 61 357Z"/><path class="plume" fill="#ee5b55" d="M109 ${435 + shift} Q232 385 360 477 Q244 543 90 503Z"/>`;
  const tractNodes = TRACTS.map((t) => { const distant = t.nearestMonitorKm >= 25; const classes = `tract ${t.id === tract.id ? 'selected' : ''} ${!active.includes(t) ? 'dimmed' : ''}`; return `<g><rect class="${classes}" data-tract="${t.id}" x="${t.x - 15}" y="${t.y - 15}" width="30" height="30" rx="5" fill="${SVI_COLORS[t.sviQuartile - 1]}"><title>${t.name}: SVI quartile ${t.sviQuartile}; nearest monitor ${t.nearestMonitorKm} km</title></rect>${distant ? `<rect pointer-events="none" x="${t.x - 15}" y="${t.y - 15}" width="30" height="30" rx="5" fill="url(#hatch)"/>` : ''}</g>`; }).join('');
  const monitors = MONITORS.map((m, index) => `<g><circle class="monitor" cx="${m.x}" cy="${m.y}" r="${index === 0 ? 8 : 7}" fill="#8c5bdf"><title>${m.label} PM2.5 monitor</title></circle><circle cx="${m.x}" cy="${m.y}" r="${index === 0 ? 13 : 12}" fill="none" stroke="#8c5bdf" stroke-opacity=".2" stroke-width="3"/></g>`).join('');
  map.innerHTML = `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y2="0" x2="0" y1="6" stroke="#344054" stroke-width="2"/></pattern><filter id="soft"><feGaussianBlur stdDeviation="8"/></filter></defs><circle cx="105" cy="90" r="78" fill="#cfe7ef" opacity=".48" filter="url(#soft)"/><path fill="#dbeade" stroke="#6a8090" stroke-width="2" d="M195 34 L255 61 295 135 274 198 320 275 290 345 350 425 310 570 240 590 195 530 150 450 120 375 130 290 92 220 140 135Z"/><g aria-label="Possible NOAA HMS smoke plumes">${plumes}</g><g aria-label="Census tracts colored by SVI group">${tractNodes}</g><g aria-label="EPA AQS monitors">${monitors}</g><text x="20" y="594" class="chart-label">Schematic California layout · not geographic coordinates</text>`;
  map.querySelectorAll('[data-tract]').forEach((node) => node.addEventListener('click', () => update({ tractId: node.dataset.tract })));
}
function renderCalendar() {
  const container = $('#calendar'); const tract = selectedTract();
  if (!container.children.length) {
    container.innerHTML = dates.map((date, index) => `<button class="day" type="button" data-day="${index}" data-month-start="${date.getUTCDate() === 1}"></button>`).join('');
    container.querySelectorAll('[data-day]').forEach((node) => node.addEventListener('click', () => update({ dateIndex: Number(node.dataset.day) })));
  }
  const tiles = container.querySelectorAll('[data-day]');
  const updateTileSummary = (tile, index) => {
    const summary = calendarSummaries[tract.id][index];
    const label = `${prettyDate(dates[index])} — ${tract.name} daily smoke-context summary: prototype composite ${summary.composite}/100; ${plumeName(summary.plumeDensity)}; illustrative PM2.5 ${summary.pm25} µg/m³; ${coverageName(tract.nearestMonitorKm).toLowerCase()} monitor coverage (${tract.nearestMonitorKm} km).`;
    tile.style.background = `hsl(273 40% ${95 - summary.composite * .47}%)`;
    tile.title = label;
    tile.setAttribute('aria-label', label);
  };
  const tractChanged = calendarState.tractId !== tract.id;
  if (tractChanged) tiles.forEach(updateTileSummary);
  if (tractChanged || calendarState.dateIndex === null) {
    tiles.forEach((tile, index) => { const selected = index === state.dateIndex; tile.classList.toggle('is-selected', selected); tile.setAttribute('aria-pressed', String(selected)); });
  } else if (calendarState.dateIndex !== state.dateIndex) {
    const previous = tiles[calendarState.dateIndex]; const next = tiles[state.dateIndex];
    previous.classList.remove('is-selected'); previous.setAttribute('aria-pressed', 'false');
    next.classList.add('is-selected'); next.setAttribute('aria-pressed', 'true');
  }
  calendarState.tractId = tract.id; calendarState.dateIndex = state.dateIndex;
}
function renderComparison() {
  const svg = $('#comparison');
  const values = [1, 2, 3, 4].map((quartile) => { const members = TRACTS.filter((tract) => tract.sviQuartile === quartile); const days = members.map((tract) => dates.reduce((sum, _, index) => sum + Number(record(index, tract).smokeDay), 0)); const mean = days.reduce((a, b) => a + b, 0) / days.length; return { quartile, mean, low: Math.max(0, mean - 7), high: mean + 7 }; });
  const plot = { left: 86, right: 640, top: 72, bottom: 266 };
  const ceiling = Math.ceil(Math.max(...values.map((value) => value.high)) / 100) * 100;
  const y = (value) => plot.bottom - value / ceiling * (plot.bottom - plot.top);
  const ticks = Array.from({ length: 5 }, (_, index) => Math.round(ceiling / 4 * index));
  const x = (quartile) => 110 + (quartile - 1) * 137;
  const grids = ticks.map((tick) => `<line class="gridline" x1="${plot.left}" x2="${plot.right}" y1="${y(tick)}" y2="${y(tick)}"/><text class="chart-label" x="${plot.left - 14}" y="${y(tick) + 5}" text-anchor="end">${tick}</text>`).join('');
  const bars = values.map((value) => { const focused = state.group === 'all' || Number(state.group) === value.quartile; const selected = Number(state.group) === value.quartile; const barY = y(value.mean); const labelY = Math.max(56, y(value.high) - 14); return `<g class="comparison-bar ${selected ? 'selected' : ''}" data-quartile="${value.quartile}" role="button" tabindex="0" aria-label="Focus on Social Vulnerability Index quartile ${value.quartile}: ${Math.round(value.mean)} illustrative smoke days" opacity="${focused ? 1 : .22}"><line x1="${x(value.quartile) + 42}" x2="${x(value.quartile) + 42}" y1="${y(value.low)}" y2="${y(value.high)}" stroke="#263248" stroke-width="2.5"/><line x1="${x(value.quartile) + 32}" x2="${x(value.quartile) + 52}" y1="${y(value.low)}" y2="${y(value.low)}" stroke="#263248" stroke-width="2.5"/><line x1="${x(value.quartile) + 32}" x2="${x(value.quartile) + 52}" y1="${y(value.high)}" y2="${y(value.high)}" stroke="#263248" stroke-width="2.5"/><rect x="${x(value.quartile)}" y="${barY}" width="84" height="${plot.bottom - barY}" rx="10" fill="${SVI_COLORS[value.quartile - 1]}"/><rect class="bar-outline" x="${x(value.quartile)}" y="${barY}" width="84" height="${plot.bottom - barY}" rx="10" fill="none"/><rect class="value-backplate" x="${x(value.quartile) + 18}" y="${labelY - 17}" width="48" height="22" rx="11"/><text class="chart-value" x="${x(value.quartile) + 42}" y="${labelY}" text-anchor="middle">${Math.round(value.mean)}</text><text class="chart-label chart-category" x="${x(value.quartile) + 42}" y="${plot.bottom + 30}" text-anchor="middle">SVI Q${value.quartile}</text></g>`; }).join('');
  svg.innerHTML = `<text class="chart-axis-title" x="${plot.left}" y="34">Illustrative smoke days (out of 765)</text>${grids}<line class="axis" x1="${plot.left}" x2="${plot.right}" y1="${plot.bottom}" y2="${plot.bottom}"/>${bars}`;
  svg.querySelectorAll('[data-quartile]').forEach((bar) => { const chooseGroup = () => { const group = Number(bar.dataset.quartile); update({ group: String(group), tractId: TRACTS.find((tract) => tract.sviQuartile === group).id }); }; bar.addEventListener('click', chooseGroup); bar.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); chooseGroup(); } }); });
  const isFiltered = state.group !== 'all';
  $('#chartFocus').textContent = isFiltered ? `Focused on SVI Q${state.group}. The map, timeline, and bars now use the same group filter.` : 'Click a bar to focus the map and comparison on one vulnerability group.';
  $('#chartReset').hidden = !isFiltered;
}
function render() { renderMetrics(); renderMap(); renderCalendar(); renderComparison(); }
setupControls(); render();
