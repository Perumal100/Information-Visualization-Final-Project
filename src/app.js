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
function setPlaying(playing) {
  state.playing = playing;
  const button = $('#playButton'); button.setAttribute('aria-pressed', String(playing)); button.innerHTML = playing ? '<span aria-hidden="true">Ⅱ</span> Pause' : '<span aria-hidden="true">▶</span> Play';
  window.clearInterval(state.timer);
  if (playing) state.timer = window.setInterval(() => update({ dateIndex: (state.dateIndex + 1) % dates.length }), 520);
}
function update(change) {
  Object.assign(state, change);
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
  document.querySelectorAll('[data-story]').forEach((button) => button.addEventListener('click', () => setStory(button.dataset.story)));
  $('#guideButton').addEventListener('click', () => { const guide = $('#guide'); const next = guide.hidden; guide.hidden = !next; $('#guideButton').setAttribute('aria-expanded', String(next)); if (next) guide.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); });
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
  container.innerHTML = dates.map((date, index) => { const r = record(index, tract); const selected = index === state.dateIndex; return `<button class="day ${selected ? 'is-selected' : ''}" type="button" data-day="${index}" data-month-start="${date.getUTCDate() === 1}" style="background:hsl(273 40% ${95 - r.composite * .47}%)" aria-label="${prettyDate(date)}: prototype signal ${r.composite}${selected ? ', selected' : ''}" aria-pressed="${selected}"></button>`; }).join('');
  container.querySelectorAll('[data-day]').forEach((node) => node.addEventListener('click', () => update({ dateIndex: Number(node.dataset.day) })));
}
function renderComparison() {
  const svg = $('#comparison');
  const values = [1, 2, 3, 4].map((quartile) => { const members = TRACTS.filter((tract) => tract.sviQuartile === quartile); const days = members.map((tract) => dates.reduce((sum, _, index) => sum + Number(record(index, tract).smokeDay), 0)); const mean = days.reduce((a, b) => a + b, 0) / days.length; return { quartile, mean, low: Math.max(0, mean - 7), high: mean + 7 }; });
  const max = 150; const x = (quartile) => 80 + (quartile - 1) * 132; const y = (value) => 248 - value / max * 195;
  const grids = [0, 50, 100, 150].map((tick) => `<line class="gridline" x1="65" x2="585" y1="${y(tick)}" y2="${y(tick)}"/><text class="chart-label" x="54" y="${y(tick) + 4}" text-anchor="end">${tick}</text>`).join('');
  const bars = values.map((value) => { const focused = state.group === 'all' || Number(state.group) === value.quartile; const barY = y(value.mean); return `<g opacity="${focused ? 1 : .2}"><line x1="${x(value.quartile) + 38}" x2="${x(value.quartile) + 38}" y1="${y(value.low)}" y2="${y(value.high)}" stroke="#263248" stroke-width="2"/><line x1="${x(value.quartile) + 30}" x2="${x(value.quartile) + 46}" y1="${y(value.low)}" y2="${y(value.low)}" stroke="#263248"/><line x1="${x(value.quartile) + 30}" x2="${x(value.quartile) + 46}" y1="${y(value.high)}" y2="${y(value.high)}" stroke="#263248"/><rect x="${x(value.quartile)}" y="${barY}" width="76" height="${248 - barY}" rx="8" fill="${SVI_COLORS[value.quartile - 1]}"/><text class="chart-value" x="${x(value.quartile) + 38}" y="${barY - 10}" text-anchor="middle">${Math.round(value.mean)}</text><text class="chart-label" x="${x(value.quartile) + 38}" y="272" text-anchor="middle">SVI Q${value.quartile}</text></g>`; }).join('');
  svg.innerHTML = `${grids}<line class="axis" x1="65" x2="585" y1="248" y2="248"/><text class="chart-label" x="65" y="18">Illustrative smoke days · out of 765</text>${bars}`;
}
function render() { renderMetrics(); renderMap(); renderCalendar(); renderComparison(); }
setupControls(); render();
