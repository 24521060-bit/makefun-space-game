// Every pixel of NOVA DRIFT: the star map, the ship, the planets, the HUD
// and the screens. One canvas, one logical field (1280x720) scaled to the
// window, so the same frame reads at desktop size and when shrunk.
import { BOTTOMBAR, COLOURS, FIELD, FUEL, PANEL, TOPBAR } from './config.js';
import { recentEntries } from './log.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Make a renderer for `canvas`; call draw() every frame. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const renderer = { canvas, ctx, scale: 1, offsetX: 0, offsetY: 0, dpr: 1 };
  return renderer;
}

/** Fit the logical field into the window, letterboxed, honouring DPR. */
export function resizeRenderer(renderer) {
  const canvas = renderer.canvas;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.dpr = dpr;
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height) * dpr;
  renderer.scale = scale;
  renderer.offsetX = (rect.width * dpr - FIELD.width * scale) / 2;
  renderer.offsetY = (rect.height * dpr - FIELD.height * scale) / 2;
}

function font(size, weight = 600) {
  return `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
}

function drawStars(renderer, world, time) {
  const { ctx } = renderer;
  for (const star of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe9c4' : '#dfe9f5';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebula(renderer) {
  const { ctx } = renderer;
  const blobs = [
    { x: 260, y: 300, r: 260, colour: 'rgba(64, 48, 140, 0.20)' },
    { x: 820, y: 480, r: 300, colour: 'rgba(20, 90, 110, 0.16)' },
    { x: 640, y: 120, r: 220, colour: 'rgba(140, 60, 90, 0.12)' },
  ];
  for (const blob of blobs) {
    const grad = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
    grad.addColorStop(0, blob.colour);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(blob.x - blob.r, blob.y - blob.r, blob.r * 2, blob.r * 2);
  }
}

function drawPlanet(renderer, planet, time) {
  const { ctx } = renderer;
  const glow = ctx.createRadialGradient(planet.x, planet.y, planet.radius * 0.4, planet.x, planet.y, planet.radius * 2.1);
  glow.addColorStop(0, planet.glow + '33');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(planet.x - planet.radius * 2.2, planet.y - planet.radius * 2.2, planet.radius * 4.4, planet.radius * 4.4);
  const body = ctx.createRadialGradient(
    planet.x - planet.radius * 0.35, planet.y - planet.radius * 0.4, planet.radius * 0.1,
    planet.x, planet.y, planet.radius,
  );
  body.addColorStop(0, planet.glow);
  body.addColorStop(0.55, planet.body);
  body.addColorStop(1, '#1a1430');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  if (planet.ring) {
    ctx.save();
    ctx.translate(planet.x, planet.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = planet.glow + 'aa';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.55, planet.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.beginPath();
  ctx.ellipse(planet.x - planet.radius * 0.3, planet.y - planet.radius * 0.45, planet.radius * 0.42, planet.radius * 0.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = font(13);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hud;
  ctx.fillText(planet.name, planet.x, planet.y + planet.radius + 20);
  if (planet.scanned) {
    ctx.fillStyle = COLOURS.good;
    ctx.font = font(13);
    ctx.fillText(`✓ ${planet.resource}`, planet.x, planet.y + planet.radius + 38);
  } else {
    ctx.fillStyle = COLOURS.hudDim;
    ctx.font = font(12);
    ctx.fillText('unsurveyed', planet.x, planet.y + planet.radius + 38);
  }
  if (planet.pulse) {
    ctx.strokeStyle = `rgba(89, 214, 255, ${0.5 + 0.3 * Math.sin(time * 4)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, planet.radius + 60, 0, Math.PI * 2);
    ctx.stroke();
    // The ring is the scan range, said in words too: the planet is in reach.
    ctx.fillStyle = COLOURS.accent;
    ctx.font = font(12, 700);
    ctx.textAlign = 'center';
    ctx.fillText('E — SCAN READY', planet.x, planet.y + planet.radius + 56);
  }
}

function drawStation(renderer, station) {
  const { ctx } = renderer;
  const glow = ctx.createRadialGradient(station.x, station.y, 4, station.x, station.y, station.radius * 2.4);
  glow.addColorStop(0, station.glow + '44');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(station.x - 70, station.y - 70, 140, 140);
  ctx.strokeStyle = station.body;
  ctx.lineWidth = 3;
  ctx.strokeRect(station.x - station.radius, station.y - 8, station.radius * 2, 16);
  ctx.fillStyle = station.body;
  ctx.fillRect(station.x - 6, station.y - station.radius, 12, station.radius * 2);
  ctx.beginPath();
  ctx.arc(station.x, station.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = COLOURS.accent;
  ctx.fill();
  ctx.font = font(13);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hud;
  ctx.fillText(station.name, station.x, station.y + station.radius + 20);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(12);
  ctx.fillText('refuel dock', station.x, station.y + station.radius + 38);
}

function drawShip(renderer, ship, showAuto = true) {
  const { ctx } = renderer;
  for (const dot of ship.trail) {
    ctx.globalAlpha = Math.max(0, dot.life * 1.4);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (showAuto && ship.auto !== null) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.auto.x, ship.auto.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(ship.auto.x, ship.auto.y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLOURS.accent;
    ctx.font = font(11);
    ctx.textAlign = 'center';
    ctx.fillText('AUTO', ship.auto.x, ship.auto.y - 14);
  }
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 10 + Math.random() * 8;
    ctx.fillStyle = '#ff9f43';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f1fb';
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#59d6ff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScanBeam(renderer, world) {
  const { ctx } = renderer;
  const scanner = world.scanner;
  if (scanner.state !== 'running' || scanner.planet === null) return;
  const planet = scanner.planet;
  const ship = world.ship;
  ctx.strokeStyle = 'rgba(89, 214, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(planet.x, planet.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = COLOURS.scan;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(planet.x, planet.y, planet.radius + 14, -Math.PI / 2, -Math.PI / 2 + scanner.progress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLOURS.scan;
  ctx.font = font(14);
  ctx.textAlign = 'center';
  // The label sits above the planet, but never under the top bar: high
  // planets used to have it clipped by the HUD.
  const labelY = Math.max(TOPBAR.height + 18, planet.y - planet.radius - 24);
  ctx.fillText(`SCANNING ${planet.name}… ${Math.round(scanner.progress * 100)}%`, planet.x, labelY);
}

/** The discovery flash: an expanding ring where a scan just landed. */
function drawFlash(renderer, world) {
  const { ctx } = renderer;
  const flash = world.flash;
  if (flash === null || flash === undefined) return;
  const k = flash.t / 0.9;
  const radius = 24 + k * 70;
  ctx.strokeStyle = `rgba(126, 231, 135, ${Math.max(0, 0.9 - k)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function drawTopBar(renderer, world) {
  const { ctx } = renderer;
  ctx.fillStyle = COLOURS.panel;
  ctx.fillRect(0, 0, FIELD.width, TOPBAR.height);
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, TOPBAR.height + 0.5);
  ctx.lineTo(FIELD.width, TOPBAR.height + 0.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.accent;
  ctx.font = font(19, 800);
  ctx.fillText('NOVA DRIFT', 14, 30);
  const minutes = Math.floor(Math.max(0, world.timeLeft) / 60);
  const seconds = Math.floor(Math.max(0, world.timeLeft) % 60);
  const timeText = `${minutes}:${String(seconds).padStart(2, '0')}`;
  ctx.fillStyle = world.timeLeft < 30 ? COLOURS.bad : COLOURS.hud;
  ctx.font = font(19, 800);
  ctx.fillText(`TIME ${timeText}`, 250, 30);
  const fuelX = 430;
  const fuelW = 170;
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(14);
  ctx.fillText('FUEL', fuelX, 30);
  ctx.fillStyle = '#1c2a44';
  ctx.fillRect(fuelX + 46, 16, fuelW, 15);
  const fuelFrac = world.fuel / FUEL.max;
  ctx.fillStyle = fuelFrac <= FUEL.low / FUEL.max ? COLOURS.bad : fuelFrac < 0.5 ? COLOURS.warn : COLOURS.good;
  ctx.fillRect(fuelX + 46, 16, fuelW * fuelFrac, 15);
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.strokeRect(fuelX + 46, 16, fuelW, 15);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = font(14);
  ctx.fillText(`${Math.round(world.fuel)}%`, fuelX + 46 + fuelW + 8, 30);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = font(17, 800);
  ctx.fillText(`⬢ ${world.score} CR`, 700, 30);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(14);
  ctx.fillText(`SURVEY ${world.scannedCount}/6`, 850, 30);
}

function drawLogPanel(renderer, world) {
  const { ctx } = renderer;
  ctx.fillStyle = COLOURS.panel;
  ctx.fillRect(PANEL.x, TOPBAR.height, PANEL.width, FIELD.height - TOPBAR.height - BOTTOMBAR.height);
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PANEL.x + 0.5, TOPBAR.height);
  ctx.lineTo(PANEL.x + 0.5, FIELD.height - BOTTOMBAR.height);
  ctx.stroke();
  let y = TOPBAR.height + 26;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.accent;
  ctx.font = font(15, 800);
  ctx.fillText('DISCOVERY LOG', PANEL.x + 14, y);
  y += 26;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(PANEL.x + 14, y);
  ctx.lineTo(PANEL.x + PANEL.width - 14, y);
  ctx.stroke();
  y += 22;
  const entries = recentEntries(world.log, 5);
  if (entries.length === 0) {
    ctx.fillStyle = COLOURS.hudDim;
    ctx.font = font(13);
    ctx.fillText('No findings yet.', PANEL.x + 14, y);
    ctx.fillText('Fly to a planet and', PANEL.x + 14, y + 20);
    ctx.fillText('press E to scan it.', PANEL.x + 14, y + 40);
    y += 70;
  } else {
    for (const entry of entries) {
      ctx.fillStyle = COLOURS.hudDim;
      ctx.font = font(12);
      ctx.fillText(entry.at, PANEL.x + 14, y);
      ctx.fillStyle = COLOURS.hud;
      ctx.font = font(13, 700);
      ctx.fillText(entry.planet, PANEL.x + 58, y);
      y += 18;
      if (entry.value !== null) {
        ctx.fillStyle = COLOURS.good;
        ctx.font = font(13);
        ctx.fillText(`${entry.resource}  +${entry.value} CR`, PANEL.x + 58, y);
      } else {
        ctx.fillStyle = COLOURS.hudDim;
        ctx.font = font(13);
        ctx.fillText(entry.resource, PANEL.x + 58, y);
      }
      y += 26;
    }
  }
  const listTop = 500;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(PANEL.x + 14, listTop);
  ctx.lineTo(PANEL.x + PANEL.width - 14, listTop);
  ctx.stroke();
  ctx.fillStyle = COLOURS.accent;
  ctx.font = font(15, 800);
  ctx.fillText('SURVEY LIST', PANEL.x + 14, listTop + 24);
  let rowY = listTop + 48;
  for (const planet of world.planets) {
    ctx.fillStyle = planet.scanned ? COLOURS.good : COLOURS.hudDim;
    ctx.font = font(13);
    const mark = planet.scanned ? '✓' : '○';
    ctx.fillText(`${mark} ${planet.name} — ${planet.resource} ${planet.value}`, PANEL.x + 14, rowY);
    rowY += 17;
  }
}

function drawBottomBar(renderer, world, buttons) {
  const { ctx } = renderer;
  ctx.fillStyle = COLOURS.panel;
  ctx.fillRect(0, FIELD.height - BOTTOMBAR.height, FIELD.width, BOTTOMBAR.height);
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height - BOTTOMBAR.height + 0.5);
  ctx.lineTo(FIELD.width, FIELD.height - BOTTOMBAR.height + 0.5);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(13);
  const near = world.scanner.state === 'running' ? 'SCANNING…' : 'WASD / arrows: thrust   •   click map: autopilot   •   E: scan   •   P: pause   •   M: sound';
  ctx.fillText(near, 14, FIELD.height - 10);
  for (const key of Object.keys(buttons)) {
    const button = buttons[key];
    ctx.fillStyle = button.active ? '#2b4a6e' : '#1c2a44';
    ctx.fillRect(button.x, button.y, button.width, button.height);
    ctx.strokeStyle = COLOURS.panelEdge;
    ctx.strokeRect(button.x, button.y, button.width, button.height);
    ctx.fillStyle = COLOURS.hud;
    ctx.font = font(13, 700);
    ctx.textAlign = 'center';
    ctx.fillText(button.label, button.x + button.width / 2, button.y + 17);
  }
}

function drawTitle(renderer, world) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.62)';
  ctx.fillRect(0, TOPBAR.height, PANEL.x, FIELD.height - TOPBAR.height - BOTTOMBAR.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.accent;
  ctx.font = font(64, 800);
  ctx.fillText('NOVA DRIFT', PANEL.x / 2, 285);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = font(20);
  ctx.fillText('A 150-second survey of the Meridian Reach', PANEL.x / 2, 327);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(16);
  ctx.fillText('Scan all six worlds, then fly home to Meridian Station.', PANEL.x / 2, 372);
  ctx.fillText('Mind your fuel — the station is the only place to refuel.', PANEL.x / 2, 396);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = font(16);
  ctx.fillText('WASD / arrows to thrust  •  click the map for autopilot', PANEL.x / 2, 440);
  ctx.fillText('E to scan near a planet  •  P to pause  •  M for sound', PANEL.x / 2, 466);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLOURS.good;
  ctx.font = font(22, 800);
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', PANEL.x / 2, 520);
  ctx.globalAlpha = 1;
}

function drawPaused(renderer) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.66)';
  ctx.fillRect(0, TOPBAR.height, FIELD.width, FIELD.height - TOPBAR.height - BOTTOMBAR.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hud;
  ctx.font = font(40, 800);
  ctx.fillText('PAUSED', FIELD.width / 2, 330);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(18);
  ctx.fillText('Press P or click Resume to keep flying', FIELD.width / 2, 372);
}

function drawEnd(renderer, world, results) {
  const { ctx } = renderer;
  ctx.fillStyle = 'rgba(4, 7, 16, 0.78)';
  ctx.fillRect(0, TOPBAR.height, FIELD.width, FIELD.height - TOPBAR.height - BOTTOMBAR.height);
  const cx = FIELD.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = world.won ? COLOURS.good : COLOURS.warn;
  ctx.font = font(44, 800);
  ctx.fillText(world.won ? 'SURVEY COMPLETE' : 'TIME UP — SURVEY ENDED', cx, 140);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(17);
  ctx.fillText(
    world.won
      ? `All six worlds surveyed — home safe with ${Math.round(world.timeLeft)}s to spare.`
      : world.scannedCount >= 6
        ? 'All six worlds surveyed, but the ship did not make it home in time.'
        : `${world.scannedCount} of 6 worlds surveyed before the clock ran out.`,
    cx, 176,
  );
  const tableX = 330;
  const tableW = 620;
  let y = 216;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLOURS.accent;
  ctx.font = font(15, 800);
  ctx.fillText('WORLD', tableX, y);
  ctx.fillText('RESOURCE', tableX + 200, y);
  ctx.fillText('VALUE', tableX + 400, y);
  ctx.fillText('SCANNED AT', tableX + 490, y);
  y += 10;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(tableX, y);
  ctx.lineTo(tableX + tableW, y);
  ctx.stroke();
  y += 26;
  for (const row of results.rows) {
    ctx.fillStyle = row.scanned ? COLOURS.hud : COLOURS.hudDim;
    ctx.font = font(15, row.scanned ? 700 : 400);
    ctx.fillText(row.scanned ? `✓ ${row.name}` : `○ ${row.name}`, tableX, y);
    ctx.fillText(row.resource, tableX + 200, y);
    ctx.fillText(row.scanned ? `+${row.value}` : `${row.value}`, tableX + 400, y);
    ctx.fillText(row.at, tableX + 490, y);
    y += 28;
  }
  y += 6;
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.beginPath();
  ctx.moveTo(tableX, y);
  ctx.lineTo(tableX + tableW, y);
  ctx.stroke();
  y += 28;
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = font(15);
  ctx.fillText('Resources', tableX, y);
  ctx.fillStyle = COLOURS.hud;
  ctx.fillText(`+${results.resourceTotal} CR`, tableX + 400, y);
  y += 26;
  if (world.won) {
    ctx.fillStyle = COLOURS.hudDim;
    ctx.fillText(`Time bonus (${Math.round(world.timeLeft)}s × 2)`, tableX, y);
    ctx.fillStyle = COLOURS.hud;
    ctx.fillText(`+${results.timeBonus} CR`, tableX + 400, y);
    y += 26;
    ctx.fillStyle = COLOURS.hudDim;
    ctx.fillText('Fuel bonus', tableX, y);
    ctx.fillStyle = COLOURS.hud;
    ctx.fillText(`+${results.fuelBonus} CR`, tableX + 400, y);
    y += 26;
  }
  ctx.fillStyle = COLOURS.accent;
  ctx.font = font(20, 800);
  ctx.fillText('TOTAL', tableX, y);
  ctx.fillText(`${results.total} CR`, tableX + 400, y);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLOURS.good;
  ctx.font = font(19, 800);
  ctx.textAlign = 'center';
  ctx.fillText('PRESS ENTER TO FLY AGAIN', cx, 600);
  ctx.globalAlpha = 1;
}

/**
 * Paint one frame. Returns the clickable button rectangles (logical
 * coordinates) so the game loop can route pointer clicks.
 */
export function draw(renderer, world, screen, results, muted) {
  const { ctx } = renderer;
  resizeRenderer(renderer);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COLOURS.space0;
  ctx.fillRect(0, 0, renderer.canvas.width, renderer.canvas.height);
  ctx.setTransform(renderer.scale, 0, 0, renderer.scale, renderer.offsetX, renderer.offsetY);
  const bg = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  bg.addColorStop(0, COLOURS.space1);
  bg.addColorStop(1, COLOURS.space0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawStars(renderer, world, world.time);
  drawNebula(renderer);
  for (const planet of world.planets) {
    planet.pulse = screen === SCREEN_PLAY && world.scanner.state !== 'running' && planetInReachHint(world, planet);
    drawPlanet(renderer, planet, world.time);
  }
  drawStation(renderer, world.station);
  drawShip(renderer, world.ship);
  drawScanBeam(renderer, world);
  drawFlash(renderer, world);
  const buttons = {
    scan: { x: FIELD.width - 296, y: FIELD.height - 26, width: 86, height: 22, label: 'SCAN [E]', active: world.scanner.state === 'running' },
    mute: { x: FIELD.width - 202, y: FIELD.height - 26, width: 86, height: 22, label: muted ? 'SOUND OFF' : 'SOUND ON', active: false },
    pause: { x: FIELD.width - 108, y: FIELD.height - 26, width: 96, height: 22, label: screen === SCREEN_PAUSED ? 'RESUME' : 'PAUSE [P]', active: screen === SCREEN_PAUSED },
  };
  drawTopBar(renderer, world);
  drawLogPanel(renderer, world);
  drawBottomBar(renderer, world, buttons);
  if (screen === SCREEN_TITLE) drawTitle(renderer, world);
  if (screen === SCREEN_TITLE) {
    // The title overlay dims the map, and the ship used to vanish under it:
    // paint the ship once more on top (no autopilot line) so the cover
    // shows the ship as well as the title.
    drawShip(renderer, world.ship, false);
  }
  if (screen === SCREEN_PAUSED) drawPaused(renderer);
  if (screen === SCREEN_OVER && results !== null) drawEnd(renderer, world, results);
  return { buttons };
}

function planetInReachHint(world, planet) {
  if (planet.scanned) return false;
  const dx = planet.x - world.ship.x;
  const dy = planet.y - world.ship.y;
  const reach = planet.radius + 60;
  return dx * dx + dy * dy <= reach * reach;
}
