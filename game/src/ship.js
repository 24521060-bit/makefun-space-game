// The survey ship: thrust, drift and the autopilot that flies a clicked
// destination. Position and velocity live here; the world owns fuel and time.
import { SHIP } from './config.js';

/** A fresh ship, parked beside Meridian Station. */
export function createShip() {
  return {
    x: SHIP.startX,
    y: SHIP.startY,
    vx: 0,
    vy: 0,
    angle: 0,
    thrusting: false,
    auto: null,
    trail: [],
  };
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
}

/**
 * Steer one fixed step. `thrust` is {x, y} of unit length (or null); when
 * the autopilot has a destination it steers there instead. Returns true
 * while any thrust is applied, so the world knows to burn fuel.
 */
export function stepShip(ship, dt, thrust, field) {
  let ax = 0;
  let ay = 0;
  ship.thrusting = false;
  if (ship.auto !== null) {
    const dx = ship.auto.x - ship.x;
    const dy = ship.auto.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 14 || (dist < 60 && speed < 24)) {
      ship.auto = null;
    } else {
      const want = Math.min(SHIP.maxSpeed, 90 + dist * 0.9);
      const tx = (dx / dist) * want - ship.vx;
      const ty = (dy / dist) * want - ship.vy;
      const len = Math.hypot(tx, ty);
      if (len > 0.001) {
        ax = (tx / len) * SHIP.accel;
        ay = (ty / len) * SHIP.accel;
        ship.thrusting = true;
      }
    }
  } else if (thrust !== null) {
    ax = thrust.x * SHIP.accel;
    ay = thrust.y * SHIP.accel;
    ship.thrusting = true;
  }
  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  if (ship.x < 16) { ship.x = 16; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > field.width - 16) { ship.x = field.width - 16; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 16) { ship.y = 16; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > field.height - 16) { ship.y = field.height - 16; ship.vy = -Math.abs(ship.vy) * 0.4; }
  if (Math.hypot(ship.vx, ship.vy) > 12) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  if (ship.thrusting) {
    ship.trail.push({ x: ship.x, y: ship.y, life: 0.5 });
  }
  for (let i = ship.trail.length - 1; i >= 0; i -= 1) {
    ship.trail[i].life -= dt;
    if (ship.trail[i].life <= 0) ship.trail.splice(i, 1);
  }
  if (ship.trail.length > 90) ship.trail.splice(0, ship.trail.length - 90);
  return ship.thrusting;
}

/** Point the autopilot at a map position, or clear it. */
export function setAutopilot(ship, point) {
  ship.auto = point === null ? null : { x: point.x, y: point.y };
}

/** Put the ship back beside the station, cold and still. */
export function resetShip(ship) {
  const fresh = createShip();
  ship.x = fresh.x;
  ship.y = fresh.y;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = 0;
  ship.thrusting = false;
  ship.auto = null;
  ship.trail.length = 0;
}
