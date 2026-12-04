/* System „planung“ (Kern): Pflanzzyklen, Einträge, Fruchtfolge, rein (UMD). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../shared'));
  else root.GardenCyclePlanner = factory(root.GardenCycleShared);
})(typeof self !== 'undefined' ? self : this, function (Shared) {
  'use strict';

  const addDays = Shared.addDays;

  function computeDates(entry, plant) {
    if (!plant || !entry.pflanzdatum) return {};
    const pd = entry.pflanzdatum;
    const keim = addDays(pd, plant.keimdauer || 0);
    const vorkultur = plant.vorkultur === true;
    const umpflanz = vorkultur ? addDays(pd, plant.keimdauer || 0) : null;
    const wachstum = Number(plant.wachstumsdauer) || 0;
    const pflanzTag = vorkultur ? (plant.keimdauer || 0) : 0;
    const erntestart = addDays(pd, pflanzTag + wachstum);
    const erntezeit = Number(plant.erntezeitraum) || 0;
    const ernteende = erntestart ? addDays(erntestart, erntezeit) : null;
    return { keimdatum: keim, umpflanzdatum: umpflanz, erntestart, ernteende };
  }

  function createEntry(entry) {
    return { id: Shared.nextId('e'), plantId: entry.plantId, bedId: entry.bedId, pflanzdatum: entry.pflanzdatum };
  }

  function removeByBed(planEntries, bedId) {
    return (planEntries || []).filter((e) => e.bedId !== bedId);
  }

  function createHistoryRecord(bedId, plantId, plantFamily, now) {
    return { bedId, plantId, family: plantFamily, at: (now || new Date()).toISOString().slice(0, 10) };
  }

  function getHistoryForBed(bedHistory, bedId) {
    return (bedHistory || []).filter((h) => h.bedId === bedId).sort((a, b) => b.at.localeCompare(a.at));
  }

  function cropRotationWarnings(entry, data, plants) {
    const plant = (plants || []).find((p) => p.id === entry.plantId);
    if (!plant) return [];
    const history = getHistoryForBed(data.bedHistory || [], entry.bedId);
    const samePlant = history.filter((h) => h.plantId === entry.plantId).length;
    const sameFamily = history.filter((h) => h.family && h.family === (plant.family || '')).length;
    const warnings = [];
    if (samePlant >= 1) warnings.push('Gleiche Pflanze mehrfach hintereinander im selben Beet.');
    if (sameFamily >= 2) warnings.push('Gleiche Pflanzenfamilie zu oft hintereinander.');
    return warnings;
  }

  return {
    computeDates,
    createEntry,
    removeByBed,
    createHistoryRecord,
    getHistoryForBed,
    cropRotationWarnings,
    addDays,
    update: Shared.updateById,
    remove: Shared.removeById
  };
});
