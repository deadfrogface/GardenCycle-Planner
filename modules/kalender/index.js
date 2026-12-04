/* System „kalender“ (Kern): Ereignisse, Filter, Monatsraster, CSV/PDF-Zeilen, rein (UMD). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../planung'));
  else root.GardenCycleCalendar = factory(root.GardenCyclePlanner);
})(typeof self !== 'undefined' ? self : this, function (Planner) {
  'use strict';

  const CONFIG = Object.freeze({
    MONTHS: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    WEEKDAYS: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
    CSV_HEADERS: 'Datum;Ereignis;Pflanze;Beet;Kategorie',
    LIST_LIMIT: 100,
    PDF_LIMIT: 80
  });

  function buildEvents(data) {
    const entries = data.planEntries || [];
    const plants = data.plants || [];
    const out = [];
    entries.forEach((e) => {
      const plant = plants.find((p) => p.id === e.plantId);
      if (!plant) return;
      const dates = Planner.computeDates(e, plant);
      const plantName = plant.name || '';
      const bed = (data.beds || []).find((b) => b.id === e.bedId);
      const bedName = bed ? bed.name : '';
      if (dates.keimdatum) out.push({ type: 'Aussaat', date: dates.keimdatum, plantName, bedName, plantId: plant.id, category: plant.category });
      if (dates.umpflanzdatum) out.push({ type: 'Umpflanzung', date: dates.umpflanzdatum, plantName, bedName, plantId: plant.id, category: plant.category });
      if (dates.erntestart) out.push({ type: 'Erntebeginn', date: dates.erntestart, plantName, bedName, plantId: plant.id, category: plant.category });
      if (dates.ernteende) out.push({ type: 'Ernteende', date: dates.ernteende, plantName, bedName, plantId: plant.id, category: plant.category });
    });
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }

  function filterEvents(events, filter) {
    if (!filter || (!filter.plant && !filter.bed && !filter.category)) return events;
    return events.filter((ev) => {
      if (filter.plant && ev.plantName !== filter.plant) return false;
      if (filter.bed && ev.bedName !== filter.bed) return false;
      if (filter.category && ev.category !== filter.category) return false;
      return true;
    });
  }

  function eventsForMonth(events, year, month) {
    const prefix = year + '-' + String(month).padStart(2, '0');
    return events.filter((e) => e.date.startsWith(prefix));
  }

  function formatDateDE(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  // Monatsraster (Woche beginnt Montag): Leerfelder vorn + Tage mit ihren Ereignissen
  function monthGrid(events, year, month) {
    const monthEvents = eventsForMonth(events, year, month);
    const firstDay = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = year + '-' + String(month).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      days.push({ day: d, date: dateStr, events: monthEvents.filter((e) => e.date === dateStr) });
    }
    return { label: year + ' – ' + CONFIG.MONTHS[month - 1], weekdays: CONFIG.WEEKDAYS, startOffset: firstDay === 0 ? 6 : firstDay - 1, days };
  }

  function toCsv(events) {
    const rows = events.map((e) => [e.date, e.type, e.plantName, e.bedName, e.category].map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';'));
    return '\uFEFF' + CONFIG.CSV_HEADERS + '\n' + rows.join('\n');
  }

  function pdfLines(events) {
    return events.slice(0, CONFIG.PDF_LIMIT).map((e) => e.date + '  ' + e.type + '  ' + e.plantName + '  ' + e.bedName);
  }

  return { LIST_LIMIT: CONFIG.LIST_LIMIT, buildEvents, filterEvents, eventsForMonth, formatDateDE, monthGrid, toCsv, pdfLines };
});
