/* System „daten“ (Dienst): verbindet Kern-Systeme mit einem Speicher-Adapter. Alle Schreibzugriffe laufen hier durch.
   createService(storage) – storage braucht read, write, getDefaultPlantsJson (Adapter „speicher“ oder ein Testdouble). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../shared'), require('../pflanzen'), require('../beete'), require('../planung'));
  else root.GardenCycleData = factory(root.GardenCycleShared, root.GardenCyclePlants, root.GardenCycleBeds, root.GardenCyclePlanner);
})(typeof self !== 'undefined' ? self : this, function (Shared, Plants, Beds, Planner) {
  'use strict';

  function createService(storage) {
    function ensureSeed(data) {
      if (data.plants && data.plants.length > 0) return Promise.resolve(data);
      return storage.getDefaultPlantsJson().then((raw) => {
        data.plants = Plants.fromSeedJson(raw);
        return storage.write(data).then(() => data);
      });
    }

    // Liest den Stand, legt bei Bedarf die Standard-Pflanzen an und liefert { data, plants, beds }
    function load() {
      return storage.read().then((raw) => {
        const data = raw || Shared.emptyData();
        return ensureSeed(data).then((d) => ({ data, plants: d.plants || [], beds: data.beds || [] }));
      });
    }

    function save(data, result) {
      return storage.write(data).then(() => result);
    }

    function addPlant(data, plant) {
      const p = Plants.create(plant);
      data.plants = (data.plants || []).concat([p]);
      return save(data, p);
    }

    function updatePlant(data, id, updates) {
      const r = Plants.update(data.plants, id, updates);
      if (!r.item) return Promise.resolve(null);
      data.plants = r.list;
      return save(data, r.item);
    }

    function removePlant(data, id) {
      data.plants = Plants.remove(data.plants, id);
      return save(data);
    }

    function addBed(data, bed) {
      const b = Beds.create(bed);
      data.beds = (data.beds || []).concat([b]);
      return save(data, b);
    }

    function updateBed(data, id, updates) {
      const r = Beds.update(data.beds, id, updates);
      if (!r.item) return Promise.resolve(null);
      data.beds = r.list;
      return save(data, r.item);
    }

    function removeBed(data, id) {
      data.beds = Beds.remove(data.beds, id);
      data.planEntries = Planner.removeByBed(data.planEntries, id);
      return save(data);
    }

    function addEntry(data, entry) {
      const e = Planner.createEntry(entry);
      data.planEntries = (data.planEntries || []).concat([e]);
      return save(data, e);
    }

    function removeEntry(data, id) {
      data.planEntries = Planner.remove(data.planEntries, id);
      return save(data);
    }

    function recordBedHistory(data, bedId, plantId, plantFamily) {
      data.bedHistory = (data.bedHistory || []).concat([Planner.createHistoryRecord(bedId, plantId, plantFamily)]);
      return save(data);
    }

    return { load, addPlant, updatePlant, removePlant, addBed, updateBed, removeBed, addEntry, removeEntry, recordBedHistory };
  }

  return { createService };
});
