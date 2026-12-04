/* System „pflanzen“ (Kern): Pflanzendatenbank-Regeln, rein, ohne DOM und Speicher (UMD). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../shared'));
  else root.GardenCyclePlants = factory(root.GardenCycleShared);
})(typeof self !== 'undefined' ? self : this, function (Shared) {
  'use strict';

  const CONFIG = Object.freeze({
    CATEGORIES: ['Gemüse', 'Obst', 'Kräuter', 'Blumen', 'Sonstige'],
    SAISONS: ['Frühjahr', 'Sommer', 'Herbst', 'Winter']
  });

  function create(plant) {
    return { id: Shared.nextId('p'), ...plant };
  }

  // Standardliste (JSON-Text) -> Pflanzen mit festen IDs p0-<n>
  function fromSeedJson(raw) {
    let list = [];
    try {
      list = JSON.parse(raw || '[]');
    } catch (_) {}
    return list.map((p, i) => ({ id: 'p0-' + i, ...p }));
  }

  function getById(plants, id) {
    return Shared.findById(plants, id);
  }

  return {
    CATEGORIES: CONFIG.CATEGORIES,
    SAISONS: CONFIG.SAISONS,
    create,
    fromSeedJson,
    getById,
    update: Shared.updateById,
    remove: Shared.removeById
  };
});
