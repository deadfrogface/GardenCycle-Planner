/* System „uebersicht“ (Kern): Kennzahlen für das Dashboard, rein (UMD). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../planung'));
  else root.GardenCycleOverview = factory(root.GardenCyclePlanner);
})(typeof self !== 'undefined' ? self : this, function (Planner) {
  'use strict';

  const CONFIG = Object.freeze({ HARVEST_LIMIT: 10 });

  // today = 'YYYY-MM-DD'
  function summarize(data, plants, beds, today) {
    const entries = data.planEntries || [];
    const active = entries.filter((e) => {
      const p = plants.find((x) => x.id === e.plantId);
      if (!p) return false;
      const d = Planner.computeDates(e, p);
      return d.ernteende && d.ernteende >= today && (d.erntestart || '').localeCompare(today) <= 0;
    }).map((e) => ({ plant: plants.find((x) => x.id === e.plantId), bed: beds.find((x) => x.id === e.bedId) }));
    const nextHarvest = [];
    entries.forEach((e) => {
      const p = plants.find((x) => x.id === e.plantId);
      if (!p) return;
      const d = Planner.computeDates(e, p);
      if (d.erntestart && d.erntestart >= today) nextHarvest.push({ date: d.erntestart, name: p.name, bed: (beds.find((b) => b.id === e.bedId) || {}).name });
    });
    nextHarvest.sort((a, b) => a.date.localeCompare(b.date));
    const bedIdsUsed = new Set(entries.map((e) => e.bedId));
    const freeBeds = beds.filter((b) => !bedIdsUsed.has(b.id));
    return { active, nextHarvest: nextHarvest.slice(0, CONFIG.HARVEST_LIMIT), freeBeds };
  }

  return { summarize };
});
