// NOVA DRIFT — every tuning number, colour and place in one file.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Mission length in seconds: the clock the whole route is planned against. */
export const MISSION_SECONDS = 150;

/** How far the ship can see a planet's scan ring, and how long a scan takes. */
export const SCAN_RANGE = 60;
export const SCAN_SECONDS = 2;

export const SHIP = {
  radius: 13,
  accel: 340,
  maxSpeed: 285,
  drag: 0.45,
  /** Fuel burned per second of manual thrust, and of autopilot thrust. */
  fuelThrust: 5,
  fuelAuto: 3.5,
  startX: 110,
  startY: 380,
};

export const FUEL = {
  max: 100,
  /** Below this the HUD flashes and the warning tone sounds. */
  low: 22,
  /** Refuel per second while docked at Meridian Station, slow and still. */
  refill: 30,
  dockRadius: 85,
  dockSpeed: 120,
};

/** The right-hand panel: log entries, resource figures and mission totals. */
export const PANEL = { x: 980, width: 300 };
export const TOPBAR = { height: 46 };
export const BOTTOMBAR = { height: 30 };

/** The visible map area: clear of the Discovery Log panel (x >= 980), the
 *  top bar and the bottom bar. The ship and every autopilot destination
 *  live inside it, so nothing ever hides behind the interface. */
export const PLAY = { x: 0, y: TOPBAR.height, width: PANEL.x, height: FIELD.height - TOPBAR.height - BOTTOMBAR.height };

/** Ship-centre clamp inside the visible map (radius 13 + 3 margin). */
export const SHIP_BOUNDS = {
  minX: 16,
  maxX: PANEL.x - 16,
  minY: TOPBAR.height + 16,
  maxY: FIELD.height - BOTTOMBAR.height - 16,
};

/** Planets and sites worth reaching, in the order the survey lists them. */
export const PLANETS = [
  {
    id: 'vesk',
    name: 'VESK PRIME',
    x: 150, y: 132, radius: 46,
    body: '#d99a3d', glow: '#f7c46a', ring: true,
    resource: 'Helium-3', value: 120,
    blurb: 'A banded gas giant bleeding light gas from its storms.',
  },
  {
    id: 'caldara',
    name: 'CALDARA',
    x: 420, y: 112, radius: 34,
    body: '#8a5fd0', glow: '#b78cff', ring: false,
    resource: 'Xenocrystal', value: 200,
    blurb: 'A violet shard-world; its canyons glitter with grown crystal.',
  },
  {
    id: 'nimbus',
    name: 'NIMBUS MINOR',
    x: 680, y: 142, radius: 30,
    body: '#7ec8e3', glow: '#c4ecff', ring: false,
    resource: 'Water Ice', value: 90,
    blurb: 'A frozen moonlet, its craters packed with clean ice.',
  },
  {
    id: 'ferros',
    name: 'FERROS',
    x: 900, y: 132, radius: 38,
    body: '#c65a3a', glow: '#ff8a5c', ring: false,
    resource: 'Titanium Ore', value: 140,
    blurb: 'A rust-red forge world, scarred by old strip mines.',
  },
  {
    id: 'mycelia',
    name: 'MYCELIA',
    x: 920, y: 520, radius: 32,
    body: '#5da85c', glow: '#9be07e', ring: false,
    resource: 'Bio Spores', value: 160,
    blurb: 'A green spore world; its forests breathe in slow waves.',
  },
  {
    id: 'umbra',
    name: 'UMBRA GATE',
    x: 560, y: 580, radius: 40,
    body: '#4a3a6e', glow: '#9a7ee0', ring: true,
    resource: 'Dark Matter Shards', value: 260,
    blurb: 'A dark ringed world at the edge; its shards bend starlight.',
  },
];

export const STATION = {
  name: 'MERIDIAN STATION',
  x: 110, y: 380, radius: 26,
  body: '#9fb4c8', glow: '#d7e6f2',
};

export const COLOURS = {
  space0: '#05070f',
  space1: '#0b1230',
  hud: '#dfe9f5',
  hudDim: '#8fa3bd',
  accent: '#ffd166',
  good: '#7ee787',
  warn: '#ff9f43',
  bad: '#ff6b6b',
  panel: 'rgba(8, 14, 30, 0.82)',
  panelEdge: '#2b3d5c',
  scan: '#59d6ff',
};
