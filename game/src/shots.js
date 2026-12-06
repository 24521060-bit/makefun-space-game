// The screenshot scenes behind ?shot=cover|play|scan|end. Each one plays the
// real rules forward from a fresh world for a fixed time, steered by a
// simple autopilot (fly to the nearest unsurveyed planet, scan it, refuel
// at the station when low), so every frame is what a real game looks like
// and the same seed always gives the same frame.
import { STEP } from './config.js';
import { isDocked, planetInReach, resetWorld, stepWorld } from './world.js';
import { setAutopilot } from './ship.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 14;
const PLAY_SECONDS = 32;
const SCAN_WAIT_SECONDS = 120;
const END_LIMIT_SECONDS = 600;

/**
 * Where the autopilot wants to go next: home once the survey is done, the
 * station when fuel is low, else the nearest unsurveyed planet. Null when
 * there is nowhere to go.
 */
function autopilotTarget(world) {
  const ship = world.ship;
  if (world.returning === true) return { x: world.station.x, y: world.station.y };
  if (world.fuel < 26) return { x: world.station.x, y: world.station.y };
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.scanned) continue;
    const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (dist < bestDist) {
      best = planet;
      bestDist = dist;
    }
  }
  if (best === null) return null;
  return { x: best.x, y: best.y };
}

/** One simulated step: point the autopilot, ask for a scan when in reach. */
function autoStep(world) {
  const ship = world.ship;
  if (ship.auto === null && world.scanner.state !== 'running') {
    const target = autopilotTarget(world);
    if (target !== null) setAutopilot(ship, target);
  }
  const scanKey = planetInReach(world) !== null;
  return stepWorld(world, null, scanKey);
}

/** Run the autopilot for `seconds` of game time, or until `stop` says so. */
function simulate(world, seconds, stop) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    autoStep(world);
    if (stop !== undefined && stop(world)) break;
  }
}

/**
 * Set `world` to the named scene (cover, play, scan or end; any other name
 * is cover) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  resetWorld(world);
  if (name === 'play') {
    simulate(world, PLAY_SECONDS, (w) => w.scannedCount >= 2);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'scan') {
    // Finish one survey first, so the log already holds a finding when the
    // beam runs on the next world: the shot is a discovery in progress,
    // not a cold start.
    simulate(world, SCAN_WAIT_SECONDS, (w) => w.scannedCount >= 1);
    simulate(world, SCAN_WAIT_SECONDS, (w) => w.scanner.state === 'running' && w.scanner.progress >= 0.5);
    if (world.scanner.state !== 'running') {
      // The autopilot finished its scan before the shot: fly to the next
      // planet and hold the beam halfway through instead.
      const target = autopilotTarget(world);
      if (target !== null) setAutopilot(world.ship, target);
      simulate(world, SCAN_WAIT_SECONDS, (w) => w.scanner.state === 'running' && w.scanner.progress >= 0.5);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    simulate(world, END_LIMIT_SECONDS, (w) => w.over);
    return { screen: SCREEN_OVER };
  }
  simulate(world, COVER_SECONDS, (w) => w.scannedCount >= 1);
  return { screen: SCREEN_TITLE };
}
