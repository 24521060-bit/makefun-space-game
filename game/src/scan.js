// The scanner: hold still near a planet, run the beam, and the find lands.
// One scan at a time; a planet already surveyed cannot be scanned again.
import { SCAN_SECONDS } from './config.js';

export const SCAN_IDLE = 'idle';
export const SCAN_RUNNING = 'running';

/** A fresh scanner, beam cold. */
export function createScanner() {
  return { state: SCAN_IDLE, planet: null, progress: 0 };
}

/**
 * Try to start a scan of `planet` from the ship's position.
 * Returns 'ok', 'too-far', 'done' or 'busy'.
 */
export function startScan(scanner, planet, shipX, shipY) {
  if (scanner.state === SCAN_RUNNING) return 'busy';
  if (planet.scanned) return 'done';
  const dx = planet.x - shipX;
  const dy = planet.y - shipY;
  const reach = planet.radius + 60;
  if (dx * dx + dy * dy > reach * reach) return 'too-far';
  scanner.state = SCAN_RUNNING;
  scanner.planet = planet;
  scanner.progress = 0;
  return 'ok';
}

/**
 * Advance a running scan. Returns the planet when the beam finishes, or
 * null. Moving out of range, or the ship leaving, aborts the scan.
 */
export function stepScan(scanner, dt, shipX, shipY) {
  if (scanner.state !== SCAN_RUNNING || scanner.planet === null) return null;
  const planet = scanner.planet;
  const dx = planet.x - shipX;
  const dy = planet.y - shipY;
  const reach = planet.radius + 60;
  if (dx * dx + dy * dy > reach * reach) {
    scanner.state = SCAN_IDLE;
    scanner.planet = null;
    scanner.progress = 0;
    return null;
  }
  scanner.progress += dt / SCAN_SECONDS;
  if (scanner.progress >= 1) {
    scanner.state = SCAN_IDLE;
    scanner.planet = null;
    scanner.progress = 0;
    return planet;
  }
  return null;
}

/** Stop any scan in progress (mission over, restart, pause). */
export function cancelScan(scanner) {
  scanner.state = SCAN_IDLE;
  scanner.planet = null;
  scanner.progress = 0;
}
