// GLOAM — Lantern Moth: every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2600,
  maxSpeed: 340,
  drag: 4.2,
  pulseCost: 25,
  pulseRadius: 170,
  pulseCooldown: 0.35,
  invulnerable: 2.0,
};

export const LIVES = 3;

export const WISP = {
  radius: 15,
  baseSpeed: 55,
  speedPerWave: 9,
  maxSpeed: 210,
  /** Wisps in a wave, before the wave bonus spawn. */
  baseCount: 4,
  perWave: 2,
  spawnInterval: 1.1,
  minSpawnInterval: 0.35,
  touchDamage: 1,
};

export const SPORE = {
  radius: 9,
  fallSpeed: 46,
  drift: 24,
  basePoints: 10,
  /** Seconds a catch keeps the combo alive. */
  comboWindow: 3.0,
  spawnInterval: 1.5,
};

export const WAVE = {
  /** Seconds of calm between waves. */
  intermission: 2.5,
  clearBonus: 50,
  bonusPerWave: 25,
};

/** How many entities can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 128;

/** Seconds of screen shake after a hit. */
export const SHAKE_HIT = 0.35;

export const PALETTE = {
  backdrop: '#0b0e1d',
  skyTop: '#131a33',
  skyBottom: '#0b0e1d',
  groundGlow: '#1a2340',
  mothBody: '#ffd97a',
  mothWing: '#ffe9b0',
  mothGlow: '#ffcf5e',
  wisp: '#2b2f4a',
  wispEye: '#ff5d6c',
  spore: '#7ef0c1',
  sporeCore: '#eafff5',
  pulse: '#ffe08a',
  panel: '#171d33',
  panelEdge: '#2c3557',
  text: '#f2f4fa',
  muted: '#9aa3c0',
  danger: '#ff5d6c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gloam-lantern-moth.best';
