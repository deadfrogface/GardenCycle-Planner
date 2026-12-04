// Kern-Systeme gegen den Stand vor dem Umbau (tests/fixtures/golden.json, aus den alten modules/*.js erzeugt).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Shared = require('../modules/shared');
const Plants = require('../modules/pflanzen');
const Beds = require('../modules/beete');
const Planner = require('../modules/planung');
const Calendar = require('../modules/kalender');
const Overview = require('../modules/uebersicht');

const g = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'golden.json'), 'utf8'));
const { plants, beds, planEntries, bedHistory } = g.fixture;
const data = g.fixture;
const norm = (x) => JSON.parse(JSON.stringify(x));

test('addDays wie vorher', () => {
  g.addDays.forEach(([d, n, expected]) => assert.equal(Shared.addDays(d, n), expected));
});

test('Pflanzzyklen (computeDates) wie vorher', () => {
  assert.deepEqual(norm(planEntries.map((e) => Planner.computeDates(e, Plants.getById(plants, e.plantId)))), g.computeDates);
  assert.deepEqual(norm([Planner.computeDates({}, plants[0]), Planner.computeDates(planEntries[0], null)]), g.computeNoDate);
});

test('Fruchtfolge-Warnungen und Beet-Verlauf wie vorher', () => {
  const drafts = [{ plantId: 'p1', bedId: 'b1' }, { plantId: 'p2', bedId: 'b2' }, { plantId: 'p3', bedId: 'b1' }, { plantId: 'nope', bedId: 'b1' }];
  assert.deepEqual(drafts.map((e) => Planner.cropRotationWarnings(e, data, plants)), g.warnings);
  assert.deepEqual(Planner.getHistoryForBed(bedHistory, 'b1'), g.history);
});

test('Beete: Fläche und belegte Fläche wie vorher', () => {
  assert.deepEqual(beds.map((b) => Beds.areaM2(b)), g.area);
  assert.deepEqual(beds.map((b) => Beds.occupiedArea(b.id, planEntries, plants)), g.occupied);
  assert.deepEqual(Beds.BED_TYPES, g.consts.bed);
  assert.deepEqual(Plants.CATEGORIES, g.consts.cat);
  assert.deepEqual(Plants.SAISONS, g.consts.sais);
});

test('Kalender: Ereignisse, Filter, Monat, Datumsformat wie vorher', () => {
  const events = Calendar.buildEvents(data);
  assert.ok(events.length > 0);
  assert.deepEqual(norm(events), g.events);
  const filters = [{ plant: 'Tomate' }, { bed: 'Süd' }, { category: 'Kräuter' }, null, {}];
  assert.deepEqual(norm(filters.map((f) => Calendar.filterEvents(events, f))), g.filter);
  assert.deepEqual(norm([[2026, 4], [2026, 5], [2027, 1]].map(([y, m]) => Calendar.eventsForMonth(events, y, m))), g.month);
  assert.deepEqual(['2026-04-15', '', null, '2026-12-31'].map((d) => Calendar.formatDateDE(d)), g.fmt);
});

test('Kalender: Monatsraster beginnt am Montag', () => {
  const grid = Calendar.monthGrid(Calendar.buildEvents(data), 2026, 3);
  assert.equal(grid.days.length, 31);
  assert.equal(grid.startOffset, 6); // 1.3.2026 ist ein Sonntag
  assert.equal(grid.label, '2026 – März');
  assert.equal(grid.weekdays[0], 'Mo');
});

test('Kalender: CSV und PDF-Zeilen', () => {
  const events = Calendar.buildEvents(data);
  const csv = Calendar.toCsv(events);
  assert.ok(csv.startsWith('\uFEFFDatum;Ereignis;Pflanze;Beet;Kategorie\n'));
  assert.equal(csv.split('\n').length, events.length + 1);
  assert.equal(Calendar.pdfLines(events).length, events.length);
  assert.equal(Calendar.toCsv([{ date: 'd', type: 't', plantName: 'a"b', bedName: '', category: 'c' }]).split('\n')[1], '"d";"t";"a""b";"";"c"');
});

test('Übersicht: aktive Kulturen, nächste Ernte, freie Beete', () => {
  const s = Overview.summarize({ planEntries }, plants, beds, '2026-06-15');
  assert.ok(Array.isArray(s.active) && Array.isArray(s.nextHarvest) && Array.isArray(s.freeBeds));
  assert.ok(s.nextHarvest.every((h, i, a) => i === 0 || a[i - 1].date <= h.date));
  assert.equal(s.freeBeds.length, 0); // beide Beete haben Einträge
  assert.equal(Overview.summarize({ planEntries: [] }, plants, beds, '2026-06-15').freeBeds.length, 2);
});

test('Standard-Pflanzen aus data/defaultPlants.json', () => {
  const raw = fs.readFileSync(path.join(__dirname, '..', 'data', 'defaultPlants.json'), 'utf8');
  const list = Plants.fromSeedJson(raw);
  assert.equal(list.length, g.seedCount);
  assert.deepEqual(list.slice(0, 5).map((p) => p.id + ':' + p.name), g.seed);
  assert.deepEqual(Plants.fromSeedJson('kaputt'), []);
});

test('Listen-Helfer ändern nichts am Original', () => {
  const list = [{ id: 'a', n: 1 }];
  const r = Shared.updateById(list, 'a', { n: 2 });
  assert.equal(list[0].n, 1);
  assert.equal(r.item.n, 2);
  assert.equal(Shared.updateById(list, 'x', {}).item, null);
  assert.deepEqual(Shared.removeById(list, 'a'), []);
});
