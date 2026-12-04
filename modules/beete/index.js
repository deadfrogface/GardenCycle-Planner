/* System „beete“ (Kern): Beete und Flächen, rein, ohne DOM und Speicher (UMD). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../shared'));
  else root.GardenCycleBeds = factory(root.GardenCycleShared);
})(typeof self !== 'undefined' ? self : this, function (Shared) {
  'use strict';

  const CONFIG = Object.freeze({ BED_TYPES: ['Freiland', 'Gewächshaus', 'Hochbeet'] });

  function create(bed) {
    return { id: Shared.nextId('b'), name: bed.name, length: bed.length, width: bed.width, type: bed.type || CONFIG.BED_TYPES[0] };
  }

  function areaM2(bed) {
    const l = Number(bed.length) || 0;
    const w = Number(bed.width) || 0;
    return l * w;
  }

  function occupiedArea(bedId, planEntries, plants) {
    let area = 0;
    (planEntries || []).filter((e) => e.bedId === bedId).forEach((e) => {
      const p = (plants || []).find((x) => x.id === e.plantId);
      if (!p) return;
      const ap = (Number(p.abstandPflanze) || 0) / 100;
      const ar = (Number(p.abstandReihe) || 0) / 100;
      if (ap && ar) area += ap * ar;
    });
    return area;
  }

  return {
    BED_TYPES: CONFIG.BED_TYPES,
    create,
    areaM2,
    occupiedArea,
    update: Shared.updateById,
    remove: Shared.removeById
  };
});
