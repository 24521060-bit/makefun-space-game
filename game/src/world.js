// The world: fuel, the mission clock, the score, the planets and the
// station, and the events a step can raise. The ship flies here; the
// scanner and the log record what it finds.
import { FIELD, FUEL, MISSION_SECONDS, PLANETS, SHIP, STATION, STEP } from './config.js';
import { createShip, resetShip, stepShip } from './ship.js';
import { cancelScan, createScanner, startScan, stepScan } from './scan.js';
import { allDiscoveries, createLog, logDiscovery, logNote } from './log.js';
import { createRandom, makeStars } from './random.js';

export const EVENT_SCAN_START = 1;
export const EVENT_SCAN_DONE = 2;
export const EVENT_LOW_FUEL = 4;
export const EVENT_REFUEL = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;
/** Raised once when the sixth scan lands: the survey is done, fly home. */
export const EVENT_RETURN_HOME = 64;

/** A fresh world from a seed: same seed, same stars. */
export function createWorld(random) {
  const world = {
    random,
    ship: createShip(),
    scanner: createScanner(),
    log: createLog(),
    planets: PLANETS.map((planet) => ({ ...planet, scanned: false })),
    station: { ...STATION },
    stars: makeStars(random, 210, FIELD.width, FIELD.height),
    fuel: FUEL.max,
    timeLeft: MISSION_SECONDS,
    elapsed: 0,
    score: 0,
    scannedCount: 0,
    over: false,
    won: false,
    warnedLow: false,
    refuelling: false,
    /** True once all six worlds are surveyed: the mission is won only by
     *  docking at Meridian Station afterwards. */
    returning: false,
    /** Discovery flash {x, y, t} drawn as an expanding ring, or null. */
    flash: null,
    time: 0,
  };
  return world;
}

/** Put everything back to launch: ship, fuel, clock, planets, log, score. */
export function resetWorld(world) {
  resetShip(world.ship);
  cancelScan(world.scanner);
  world.log = createLog();
  for (const planet of world.planets) planet.scanned = false;
  world.fuel = FUEL.max;
  world.timeLeft = MISSION_SECONDS;
  world.elapsed = 0;
  world.score = 0;
  world.scannedCount = 0;
  world.over = false;
  world.won = false;
  world.warnedLow = false;
  world.refuelling = false;
  world.returning = false;
  world.flash = null;
}

/** The nearest planet within scan reach of the ship, or null. */
export function planetInReach(world) {
  const ship = world.ship;
  let best = null;
  let bestDist = Infinity;
  for (const planet of world.planets) {
    if (planet.scanned) continue;
    const dx = planet.x - ship.x;
    const dy = planet.y - ship.y;
    const reach = planet.radius + 60;
    const dist = Math.hypot(dx, dy);
    if (dist <= reach && dist < bestDist) {
      best = planet;
      bestDist = dist;
    }
  }
  return best;
}

/** Is the ship docked at Meridian Station, slow enough to take on fuel? */
export function isDocked(world) {
  const ship = world.ship;
  const dx = world.station.x - ship.x;
  const dy = world.station.y - ship.y;
  return Math.hypot(dx, dy) <= FUEL.dockRadius && Math.hypot(ship.vx, ship.vy) <= FUEL.dockSpeed;
}

/** Ask the scanner to start on the nearest planet in reach. */
export function tryScan(world) {
  const planet = planetInReach(world);
  if (planet === null) return 'none';
  const result = startScan(world.scanner, planet, world.ship.x, world.ship.y);
  return result === 'ok' ? 'ok' : result;
}

function finishMission(world, won) {
  world.over = true;
  world.won = won;
  cancelScan(world.scanner);
  if (won) {
    const timeBonus = Math.round(world.timeLeft) * 2;
    const fuelBonus = Math.round(world.fuel);
    world.score += timeBonus + fuelBonus;
  }
  return EVENT_OVER | (won ? EVENT_WIN : 0);
}

/**
 * Advance the world one fixed step. `thrust` is a unit vector or null, and
 * `scanKey` asks to start a scan this step. Returns a bitmask of events.
 */
export function stepWorld(world, thrust, scanKey) {
  if (world.over) return 0;
  let events = 0;
  world.time += STEP;
  world.elapsed += STEP;
  world.timeLeft -= STEP;

  if (world.flash !== null) {
    world.flash.t += STEP;
    if (world.flash.t > 0.9) world.flash = null;
  }

  // No fuel, no thrust. The autopilot is dropped BEFORE the ship steps, so
  // not a single step of free thrust leaks through, and manual thrust is
  // ignored outright. Drag still applies, so the ship keeps its inertia
  // and coasts instead of stopping dead.
  if (world.fuel <= 0) world.ship.auto = null;
  const thrustArg = world.fuel > 0 ? thrust : null;
  const thrusting = stepShip(world.ship, STEP, thrustArg);
  const auto = world.ship.auto !== null;
  if (thrusting && world.fuel > 0) {
    world.fuel -= (auto ? SHIP.fuelAuto : SHIP.fuelThrust) * STEP;
    if (world.fuel < 0) world.fuel = 0;
  }
  if (world.fuel <= 0 && world.ship.auto !== null) world.ship.auto = null;

  const docked = isDocked(world);
  world.refuelling = docked && world.fuel < FUEL.max;
  if (world.refuelling) {
    const before = world.fuel;
    world.fuel = Math.min(FUEL.max, world.fuel + FUEL.refill * STEP);
    if (before < FUEL.max && world.fuel >= FUEL.max) events |= EVENT_REFUEL;
  }

  if (!world.warnedLow && world.fuel <= FUEL.low && world.fuel > 0) {
    world.warnedLow = true;
    events |= EVENT_LOW_FUEL;
  }
  if (world.fuel > FUEL.low + 10) world.warnedLow = false;

  if (scanKey) {
    const result = tryScan(world);
    if (result === 'ok') {
      events |= EVENT_SCAN_START;
      // The beam locks the ship on: kill most of its drift at once, so a
      // fast arrival does not carry it out of range mid-scan.
      world.ship.vx *= 0.3;
      world.ship.vy *= 0.3;
    }
  }
  if (world.scanner.state === 'running') {
    // Station-keeping while the beam runs: brake hard so the ship holds
    // still beside the planet instead of drifting out of the beam.
    const brake = Math.exp(-2.5 * STEP);
    world.ship.vx *= brake;
    world.ship.vy *= brake;
  }
  const found = stepScan(world.scanner, STEP, world.ship.x, world.ship.y);
  if (found !== null) {
    found.scanned = true;
    world.scannedCount += 1;
    world.score += found.value;
    world.flash = { x: found.x, y: found.y, t: 0 };
    logDiscovery(world.log, found, world.elapsed);
    events |= EVENT_SCAN_DONE;
  }

  // Six surveys do not end the mission: the findings have to come home.
  // The mission is won only by docking at Meridian Station afterwards.
  if (world.scannedCount >= world.planets.length && !world.returning) {
    world.returning = true;
    logNote(world.log, 'All 6 surveyed — fly home!', world.elapsed);
    events |= EVENT_RETURN_HOME;
  }
  if (world.returning && isDocked(world)) return finishMission(world, true);
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    return finishMission(world, false);
  }
  return events;
}

/** The results table for the end screen, in survey order. */
export function resultsTable(world) {
  const found = allDiscoveries(world.log);
  const byName = new Map(found.map((entry) => [entry.planet, entry]));
  const rows = world.planets.map((planet) => {
    const hit = byName.get(planet.name);
    return {
      name: planet.name,
      resource: planet.resource,
      value: planet.value,
      scanned: planet.scanned,
      at: hit ? hit.at : '—',
    };
  });
  const timeBonus = world.won ? Math.round(world.timeLeft) * 2 : 0;
  const fuelBonus = world.won ? Math.round(world.fuel) : 0;
  return {
    rows,
    resourceTotal: found.reduce((sum, entry) => sum + entry.value, 0),
    timeBonus,
    fuelBonus,
    total: world.score,
  };
}

/** Note the launch in the log, so the panel is never empty. */
export function noteLaunch(world) {
  logNote(world.log, 'Launched from Meridian Station', 0);
}
