/* System „speicher“ (Adapter): Brücke zur Electron-Schnittstelle (preload). Kein anderes System kennt window.gardenCycleAPI. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.GardenCycleStorage = factory(root.gardenCycleAPI, root.GardenCycleShared);
})(typeof self !== 'undefined' ? self : this, function createStorage(API, Shared) {
  'use strict';

  function read() {
    if (!API || !API.storageRead) return Promise.resolve(Shared.emptyData());
    return API.storageRead();
  }

  function write(data) {
    if (!API || !API.storageWrite) return Promise.resolve(false);
    return API.storageWrite(data);
  }

  function saveFile(content, defaultName) {
    if (!API || !API.exportSaveFile) return Promise.resolve({ ok: false });
    return API.exportSaveFile(content, defaultName);
  }

  function getDefaultPlantsJson() {
    if (!API || !API.getDefaultPlantsJson) return Promise.resolve('[]');
    return API.getDefaultPlantsJson();
  }

  return { read, write, saveFile, getDefaultPlantsJson };
});
