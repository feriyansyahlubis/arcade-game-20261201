// NOVA SALVAGE — tuning constants. One place for every number the
// designers (and the wave director) reach for, so balance lives here.
export const VIEW = { width: 960, height: 640 };

export const PLAYER = {
  radius: 14,
  speed: 420,          // px per second, keyboard movement
  mouseEase: 14,       // how fast the ship chases the mouse
  fireInterval: 0.16,  // seconds between shots
  rapidInterval: 0.085,
  bulletSpeed: 640,
  startLives: 3,
  invulnerableSeconds: 2.2,
};

export const SCORE = {
  shard: 50,
  darter: 100,
  splitter: 150,
  bulwark: 1000,
  core: 25,            // base points per salvage core
  riskBonus: 2,        // multiplier when a core is caught low on screen
  comboWindow: 2.5,    // seconds a kill keeps the combo alive
  comboStep: 0.25,     // multiplier added per chained kill, capped below
  comboCap: 4,
};

export const WAVES = {
  // Enemies the director may spend on wave n (before the boss budget).
  budget: (n) => 6 + n * 4,
  spawnGap: (n) => Math.max(0.32, 1.05 - n * 0.07),
  speed: (n) => 1 + (n - 1) * 0.09,
  darterFromWave: 2,
  splitterFromWave: 3,
  shooterFromWave: 4,
  bossEvery: 5,
};

export const POWERUP = {
  spreadSeconds: 12,
  rapidSeconds: 10,
  magnetSeconds: 8,
  dropChance: 0.09,    // chance an enemy drops a power-up on death
};

export const COLOURS = {
  bgTop: '#0a0620',
  bgBottom: '#160a33',
  nebulaA: '#2b1a5e',
  nebulaB: '#0e3a4d',
  hud: '#e8f6ff',
  hudDim: '#8fb8d8',
  gold: '#ffd166',
  cyan: '#4de3ff',
  magenta: '#ff5da2',
  lime: '#9dff57',
  danger: '#ff4d5e',
};
