// The things that move: the salvage skiff, its shots, the shard-storm
// enemies, falling salvage cores, power-ups and the particles that sell
// every hit. Plain data + small update/draw helpers; the game loop owns
// the lists and the collisions.
import { PLAYER, SCORE, VIEW, COLOURS } from './config.js';
import { range } from './random.js';

// ---- the player -------------------------------------------------------
export function makePlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height - 90,
    radius: PLAYER.radius,
    lives: PLAYER.startLives,
    invulnerable: 0,
    fireTimer: 0,
    spreadTimer: 0,
    rapidTimer: 0,
    magnetTimer: 0,
    shield: false,
    thrust: 0, // 0..1, how hard the engine is burning this frame
  };
}

// ---- bullets -----------------------------------------------------------
export function fireBullet(player, bullets, sound) {
  const angles = player.spreadTimer > 0 ? [-0.16, 0, 0.16] : [0];
  for (const a of angles) {
    bullets.push({
      x: player.x,
      y: player.y - 18,
      vx: Math.sin(a) * PLAYER.bulletSpeed,
      vy: -Math.cos(a) * PLAYER.bulletSpeed,
      radius: 4,
      friendly: true,
      dead: false,
    });
  }
  sound.shoot();
}

// ---- enemies -----------------------------------------------------------
export const ENEMY_KINDS = {
  shard: { radius: 16, hp: 1, speed: 70, score: SCORE.shard, colour: '#b78cff' },
  darter: { radius: 13, hp: 1, speed: 150, score: SCORE.darter, colour: '#ff8ad8' },
  splitter: { radius: 24, hp: 3, speed: 48, score: SCORE.splitter, colour: '#7ce0ff' },
  bulwark: { radius: 52, hp: 22, speed: 26, score: SCORE.bulwark, colour: '#ff5d5d' },
};

export function spawnEnemy(kind, x, y, waveSpeed, rng) {
  const base = ENEMY_KINDS[kind];
  return {
    kind,
    x, y,
    vx: 0,
    vy: base.speed * waveSpeed * range(rng, 0.85, 1.2),
    radius: base.radius,
    hp: base.hp + (kind === 'bulwark' ? Math.floor(waveSpeed) : 0),
    maxHp: base.hp,
    score: base.score,
    colour: base.colour,
    t: range(rng, 0, 6.28),   // phase for wobble / zigzag
    shootTimer: range(rng, 1.2, 2.4),
    dead: false,
    flash: 0,                 // white flash frames after a hit
  };
}

export function updateEnemy(e, dt, wave) {
  e.t += dt;
  if (e.kind === 'darter') {
    e.x += Math.sin(e.t * 5) * 130 * dt;
    e.y += e.vy * dt;
  } else if (e.kind === 'bulwark') {
    // The boss drifts side to side and parks near the top third.
    e.x += Math.sin(e.t * 0.9) * 60 * dt;
    if (e.y < 130) e.y += e.vy * dt;
  } else {
    e.x += Math.sin(e.t * 2) * 22 * dt;
    e.y += e.vy * dt;
  }
  if (e.flash > 0) e.flash -= dt;
  if (e.kind === 'bulwark' || (e.kind === 'darter' && wave >= 4)) {
    e.shootTimer -= dt;
  }
  return e.y - e.radius > VIEW.height + 40; // fell past the player
}

// ---- salvage cores & power-ups -----------------------------------------
export function dropCore(x, y, rng) {
  return {
    x, y,
    vx: range(rng, -30, 30),
    vy: range(rng, 40, 90),
    radius: 8,
    value: SCORE.core,
    t: range(rng, 0, 6.28),
    dead: false,
  };
}

export function dropPowerup(x, y, rng) {
  const kinds = ['spread', 'rapid', 'shield', 'magnet'];
  return {
    kind: kinds[Math.floor(rng() * kinds.length)],
    x, y,
    vy: 70,
    radius: 13,
    t: 0,
    dead: false,
  };
}

// ---- particles ----------------------------------------------------------
export function burst(particles, x, y, colour, count, speed, rng) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const v = range(rng, speed * 0.3, speed);
    particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: range(rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(rng, 2, 5),
      colour,
      dead: false,
    });
  }
}

export function updateParticles(particles, dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.life -= dt;
    if (p.life <= 0) p.dead = true;
  }
}

// ---- floating score text -------------------------------------------------
export function floatText(texts, x, y, text, colour) {
  texts.push({ x, y, text, colour, life: 0.9, maxLife: 0.9, dead: false });
}
