/* System „shared“ (Kern): kleine Hilfen ohne Abhängigkeiten – Datum, Listen, IDs, Verbindung (UMD). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GardenCycleShared = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function nextId(prefix) {
    return prefix + Date.now() + '-' + Math.round(Math.random() * 9999);
  }

  function addDays(isoStr, days) {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return null;
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function findById(list, id) {
    return (list || []).find((x) => x.id === id) || null;
  }

  // Liefert { list, item }; item ist null, wenn die ID fehlt (Liste bleibt dann unverändert).
  function updateById(list, id, updates) {
    const idx = (list || []).findIndex((x) => x.id === id);
    if (idx === -1) return { list: list || [], item: null };
    const next = list.slice();
    next[idx] = { ...next[idx], ...updates };
    return { list: next, item: next[idx] };
  }

  function removeById(list, id) {
    return (list || []).filter((x) => x.id !== id);
  }

  function emptyData() {
    return { plants: [], beds: [], planEntries: [], bedHistory: [] };
  }

  return { nextId, addDays, findById, updateById, removeById, emptyData };
});
