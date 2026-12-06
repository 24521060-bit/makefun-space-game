// The discovery log: every finding in the order it happened, kept short
// enough to read on one panel, newest first for the eye, oldest first for
// the record the end screen prints.

/** A fresh, empty log. */
export function createLog() {
  return { entries: [] };
}

/** Add one finding: planet, resource, value and the mission clock. */
export function logDiscovery(log, planet, clockSeconds) {
  const mm = String(Math.floor(clockSeconds / 60)).padStart(2, '0');
  const ss = String(Math.floor(clockSeconds % 60)).padStart(2, '0');
  log.entries.push({
    planet: planet.name,
    resource: planet.resource,
    value: planet.value,
    at: `${mm}:${ss}`,
  });
}

/** Add a free-form note (launch, refuel, warnings) without a value. */
export function logNote(log, text, clockSeconds) {
  const mm = String(Math.floor(clockSeconds / 60)).padStart(2, '0');
  const ss = String(Math.floor(clockSeconds % 60)).padStart(2, '0');
  log.entries.push({ planet: text, resource: '', value: null, at: `${mm}:${ss}` });
}

/** The newest entries first, for the side panel. */
export function recentEntries(log, count) {
  return log.entries.slice(-count).reverse();
}

/** Every discovery in the order it happened, for the results table. */
export function allDiscoveries(log) {
  return log.entries.filter((entry) => entry.value !== null);
}
