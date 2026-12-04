// Dienst „daten“ mit einem Speicher-Testdouble: kein Fenster, keine Dateien.
const test = require('node:test');
const assert = require('node:assert/strict');
const Data = require('../modules/daten');
const createStorage = require('../modules/speicher');

function fakeStorage(initial) {
  const s = { writes: [], read: async () => initial, write: async (d) => { s.writes.push(JSON.parse(JSON.stringify(d))); return true; }, getDefaultPlantsJson: async () => '[{"name":"Möhre"}]' };
  return s;
}

test('load legt Standard-Pflanzen an und speichert', async () => {
  const st = fakeStorage({ plants: [], beds: [], planEntries: [], bedHistory: [] });
  const r = await Data.createService(st).load();
  assert.equal(r.plants[0].id, 'p0-0');
  assert.equal(st.writes.length, 1);
});

test('load ohne Stand liefert leeren Stand', async () => {
  const r = await Data.createService(fakeStorage(null)).load();
  assert.deepEqual(r.beds, []);
});

test('Beet löschen entfernt auch seine Planungen', async () => {
  const st = fakeStorage();
  const svc = Data.createService(st);
  const data = { plants: [{ id: 'p1' }], beds: [], planEntries: [], bedHistory: [] };
  const bed = await svc.addBed(data, { name: 'Nord', length: 2, width: 1 });
  assert.equal(bed.type, 'Freiland');
  await svc.addEntry(data, { plantId: 'p1', bedId: bed.id, pflanzdatum: '2026-04-01' });
  assert.equal(data.planEntries.length, 1);
  await svc.removeBed(data, bed.id);
  assert.equal(data.beds.length, 0);
  assert.equal(data.planEntries.length, 0);
  assert.equal(st.writes.length, 3);
});

test('Pflanze ändern: unbekannte ID gibt null und schreibt nicht', async () => {
  const st = fakeStorage();
  const svc = Data.createService(st);
  const data = { plants: [{ id: 'p1', name: 'A' }] };
  assert.equal(await svc.updatePlant(data, 'zz', { name: 'B' }), null);
  assert.equal(st.writes.length, 0);
  assert.equal((await svc.updatePlant(data, 'p1', { name: 'B' })).name, 'B');
  assert.equal(data.plants[0].name, 'B');
});

test('Beet-Verlauf wird mit Datum gespeichert', async () => {
  const data = {};
  await Data.createService(fakeStorage()).recordBedHistory(data, 'b1', 'p1', 'Kohl');
  assert.equal(data.bedHistory[0].family, 'Kohl');
  assert.match(data.bedHistory[0].at, /^\d{4}-\d{2}-\d{2}$/);
});

test('Speicher-Adapter ohne Electron-Brücke fällt auf Leerwerte zurück', async () => {
  const Shared = require('../modules/shared');
  const st = createStorage(undefined, Shared);
  assert.deepEqual(await st.read(), Shared.emptyData());
  assert.equal(await st.write({}), false);
  assert.equal(await st.getDefaultPlantsJson(), '[]');
  assert.deepEqual(await st.saveFile('x', 'y.csv'), { ok: false });
});
