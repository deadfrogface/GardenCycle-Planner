// Schutz gegen Rückfall: Schichten und erlaubte Abhängigkeiten (siehe ARCHITECTURE.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const MODULES = path.join(__dirname, '..', 'modules');
// System -> erlaubte Systeme (nur nach innen)
const ALLOWED = {
  shared: [],
  pflanzen: ['shared'],
  beete: ['shared'],
  planung: ['shared'],
  kalender: ['planung'],
  uebersicht: ['planung'],
  speicher: [],
  daten: ['shared', 'pflanzen', 'beete', 'planung']
};
const PURE = ['shared', 'pflanzen', 'beete', 'planung', 'kalender', 'uebersicht'];
const FORBIDDEN_IN_CORE = /\b(document|window|localStorage|fetch|XMLHttpRequest|ipcRenderer|gardenCycleAPI)\b|require\(\s*['"](electron|fs|path|child_process|net|http)/;

function files(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(path.join(dir, d.name)) : [path.join(dir, d.name)]));
}

test('jedes Systemverzeichnis hat einen Einstieg index.js und ist erfasst', () => {
  const dirs = fs.readdirSync(MODULES, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  assert.deepEqual(dirs, Object.keys(ALLOWED).sort());
  dirs.forEach((d) => assert.ok(fs.existsSync(path.join(MODULES, d, 'index.js')), d + '/index.js fehlt'));
});

test('Systeme importieren nur erlaubte Systeme, nur über deren Einstieg', () => {
  Object.keys(ALLOWED).forEach((sys) => {
    files(path.join(MODULES, sys)).filter((f) => f.endsWith('.js')).forEach((f) => {
      const src = fs.readFileSync(f, 'utf8');
      for (const m of src.matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
        const target = m[1];
        assert.ok(target.startsWith('../'), f + ': nur Importe anderer Systeme erlaubt, gefunden ' + target);
        const parts = target.split('/').filter((x) => x !== '..');
        assert.equal(parts.length, 1, f + ': Zugriff nur auf den Einstieg, nicht in die Innereien: ' + target);
        assert.ok(ALLOWED[sys].includes(parts[0]), f + ': ' + sys + ' darf ' + parts[0] + ' nicht nutzen');
      }
    });
  });
});

test('Kern-Systeme kennen weder DOM noch Dateien noch Electron', () => {
  PURE.forEach((sys) => {
    files(path.join(MODULES, sys)).forEach((f) => {
      const src = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      assert.ok(!FORBIDDEN_IN_CORE.test(src), f + ' greift auf Umgebung zu');
    });
  });
});

test('Browser-Globale der Systeme stimmen mit den Importen überein (UMD)', () => {
  // factory(root.X, ...) in der Browser-Zeile muss genau die erlaubten Systeme nutzen
  assert.ok(fs.readFileSync(path.join(MODULES, 'kalender', 'index.js'), 'utf8').includes('root.GardenCyclePlanner'));
  assert.ok(fs.readFileSync(path.join(MODULES, 'daten', 'index.js'), 'utf8').includes('root.GardenCycleShared'));
});

test('Oberfläche (app.js, index.html) lädt jedes System genau einmal in der richtigen Reihenfolge', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const order = [...html.matchAll(/modules\/([a-z]+)\/index\.js/g)].map((m) => m[1]);
  assert.deepEqual([...order].sort(), Object.keys(ALLOWED).sort());
  order.forEach((sys, i) => ALLOWED[sys].forEach((dep) => assert.ok(order.indexOf(dep) < i, dep + ' muss vor ' + sys + ' geladen werden')));
});

test('Electron-Grundschutz in main.js', () => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  ['contextIsolation: true', 'nodeIntegration: false', 'sandbox: true', 'will-navigate', 'setWindowOpenHandler'].forEach((s) => assert.ok(main.includes(s), s));
});

test('Browser-Modus: Skripte in index.html-Reihenfolge laden und verbinden (ohne module/require)', async () => {
  const vm = require('node:vm');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const order = [...html.matchAll(/modules\/([a-z]+)\/index\.js/g)].map((m) => m[1]);
  const written = [];
  const win = { gardenCycleAPI: { storageRead: async () => ({}), storageWrite: async (d) => { written.push(d); return true; }, getDefaultPlantsJson: async () => '[{"name":"X"}]' } };
  const ctx = vm.createContext({ self: win, window: win, Promise, JSON, Date, Math, Number, Set });
  order.forEach((sys) => vm.runInContext(fs.readFileSync(path.join(MODULES, sys, 'index.js'), 'utf8'), ctx));
  ['GardenCycleShared', 'GardenCyclePlants', 'GardenCycleBeds', 'GardenCyclePlanner', 'GardenCycleCalendar', 'GardenCycleOverview', 'GardenCycleStorage', 'GardenCycleData']
    .forEach((n) => assert.ok(win[n], n + ' fehlt'));
  const r = await win.GardenCycleData.createService(win.GardenCycleStorage).load();
  assert.equal(r.plants[0].name, 'X');
  assert.equal(written.length, 1);
});
