// NOVA SALVAGE — the game loop. Owns the state machine (title, playing,
// pause, game over), movement, collisions and scoring. Rendering lives in
// render.js, spawning in waves.js, sound in audio.js.
import { VIEW, PLAYER, SCORE, WAVES, POWERUP, COLOURS } from './config.js';
import { makeRng, chance, range } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { makePlayer, fireBullet, updateEnemy, dropCore, dropPowerup, burst, updateParticles, floatText } from './entities.js';
import { WaveDirector, enemyShoot } from './waves.js';
import { makeStars, render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const input = new Input(canvas);
const sound = new SoundBank();
const rng = makeRng((Math.random() * 0xffffffff) >>> 0);

const state = {
  screen: 'title', // title | playing | pause | over
  score: 0,
  best: 0,
  wave: 1,
  combo: 1,
  comboTimer: 0,
  coresCollected: 0,
  kills: 0,
  shake: 0,
  bannerTimer: 0,
  time: 0,
  muted: false,
  player: makePlayer(),
  enemies: [],
  bullets: [],
  cores: [],
  powerups: [],
  particles: [],
  texts: [],
  stars: makeStars(rng, 110),
  director: new WaveDirector(rng),
};

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function startGame() {
  state.score = 0;
  state.wave = 1;
  state.combo = 1;
  state.comboTimer = 0;
  state.coresCollected = 0;
  state.kills = 0;
  state.enemies = [];
  state.bullets = [];
  state.cores = [];
  state.powerups = [];
  state.particles = [];
  state.texts = [];
  state.player = makePlayer();
  state.director = new WaveDirector(rng);
  state.director.startWave(1);
  state.bannerTimer = 2.2;
  state.screen = 'playing';
  sound.unlock();
  sound.waveHorn();
  announce('Wave 1. Blast the shards, catch the cores.');
}

function nextWave() {
  state.wave += 1;
  state.director.startWave(state.wave);
  state.bannerTimer = 2.2;
  sound.waveHorn();
  announce(`Wave ${state.wave}.`);
}

function gameOver() {
  state.screen = 'over';
  state.best = Math.max(state.best, state.score);
  sound.gameOver();
  announce(`Game over. Final score ${state.score}, wave ${state.wave}. Press R to play again.`);
}

function hurtPlayer() {
  const pl = state.player;
  if (pl.invulnerable > 0) return;
  if (pl.shield) {
    pl.shield = false;
    pl.invulnerable = 1.2;
    burst(state.particles, pl.x, pl.y, COLOURS.lime, 22, 200, rng);
    sound.hit();
    announce('Shield absorbed the hit.');
    return;
  }
  pl.lives -= 1;
  pl.invulnerable = PLAYER.invulnerableSeconds;
  state.combo = 1;
  state.comboTimer = 0;
  state.shake = 1;
  burst(state.particles, pl.x, pl.y, '#4de3ff', 30, 260, rng);
  sound.hurt();
  if (pl.lives <= 0) {
    burst(state.particles, pl.x, pl.y, '#ff8a5d', 60, 340, rng);
    gameOver();
  } else {
    announce(`${pl.lives} ${pl.lives === 1 ? 'life' : 'lives'} left.`);
  }
}

function killEnemy(e, index) {
  e.dead = true;
  state.kills += 1;
  state.combo = Math.min(SCORE.comboCap, state.combo + SCORE.comboStep);
  state.comboTimer = SCORE.comboWindow;
  const gained = Math.round(e.score * state.combo);
  state.score += gained;
  floatText(state.texts, e.x, e.y, `+${gained}`, e.colour);
  burst(state.particles, e.x, e.y, e.colour, e.kind === 'bulwark' ? 46 : 18, 240, rng);
  sound.explode();
  if (e.kind === 'bulwark') state.shake = 1;
  // Splitters burst into three shards.
  if (e.kind === 'splitter') {
    for (let i = -1; i <= 1; i++) {
      const shard = {
        kind: 'shard',
        x: e.x + i * 22, y: e.y,
        vx: 0, vy: 90,
        radius: 14, hp: 1, maxHp: 1,
        score: SCORE.shard, colour: '#b78cff',
        t: range(rng, 0, 6.28), shootTimer: 0, dead: false, flash: 0,
      };
      state.enemies.push(shard);
    }
  }
  // Cores: every kill drops one, bosses drop five.
  const cores = e.kind === 'bulwark' ? 5 : 1;
  for (let i = 0; i < cores; i++) {
    const c = dropCore(e.x + range(rng, -14, 14), e.y + range(rng, -8, 8), rng);
    state.cores.push(c);
  }
  if (chance(rng, POWERUP.dropChance)) {
    state.powerups.push(dropPowerup(e.x, e.y, rng));
  }
  void index;
}

function collectCore(c) {
  c.dead = true;
  state.coresCollected += 1;
  const low = c.y > VIEW.height * 0.62; // low catch = risky = pays double
  const gained = Math.round(c.value * state.combo * (low ? SCORE.riskBonus : 1));
  state.score += gained;
  floatText(state.texts, c.x, c.y, `+${gained}${low ? ' RISK!' : ''}`, COLOURS.gold);
  burst(state.particles, c.x, c.y, COLOURS.gold, 8, 120, rng);
  sound.pickup(Math.min(7, state.coresCollected % 8));
}

function applyPowerup(p) {
  const pl = state.player;
  if (p.kind === 'spread') pl.spreadTimer = POWERUP.spreadSeconds;
  if (p.kind === 'rapid') pl.rapidTimer = POWERUP.rapidSeconds;
  if (p.kind === 'magnet') pl.magnetTimer = POWERUP.magnetSeconds;
  if (p.kind === 'shield') pl.shield = true;
  floatText(state.texts, p.x, p.y, p.kind.toUpperCase() + '!', '#ffffff');
  sound.powerup();
}

function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function update(dt) {
  state.time += dt;
  // Stars always drift, even on the title screen.
  for (const s of state.stars) {
    s.y += s.speed * dt;
    if (s.y > VIEW.height) { s.y = -4; s.x = rng() * VIEW.width; }
  }
  if (state.screen === 'title') {
    // Idle drifters behind the title.
    if (state.enemies.length < 6 && chance(rng, dt * 1.2)) {
      state.enemies.push({
        kind: 'shard', x: range(rng, 40, VIEW.width - 40), y: -30,
        vx: 0, vy: 46, radius: 16, hp: 1, maxHp: 1, score: 0,
        colour: '#b78cff', t: range(rng, 0, 6.28), shootTimer: 0, dead: false, flash: 0,
      });
    }
    for (const e of state.enemies) updateEnemy(e, dt, 1);
    state.enemies = state.enemies.filter((e) => !e.dead && e.y < VIEW.height + 60);
    return;
  }
  if (state.screen !== 'playing') return;

  const pl = state.player;
  if (state.bannerTimer > 0) state.bannerTimer -= dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.4);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }
  if (pl.invulnerable > 0) pl.invulnerable -= dt;
  if (pl.spreadTimer > 0) pl.spreadTimer -= dt;
  if (pl.rapidTimer > 0) pl.rapidTimer -= dt;
  if (pl.magnetTimer > 0) pl.magnetTimer -= dt;

  // --- movement: mouse steers, keyboard overrides ---
  let moved = false;
  if (input.left) { pl.x -= PLAYER.speed * dt; moved = true; }
  if (input.right) { pl.x += PLAYER.speed * dt; moved = true; }
  if (input.up) { pl.y -= PLAYER.speed * 0.8 * dt; moved = true; }
  if (input.down) { pl.y += PLAYER.speed * 0.8 * dt; moved = true; }
  if (!moved && input.mouseX !== null) {
    const tx = input.mouseX;
    const ty = input.mouseY !== null ? input.mouseY : pl.y;
    pl.x += (tx - pl.x) * Math.min(1, PLAYER.mouseEase * dt);
    pl.y += (ty - pl.y) * Math.min(1, PLAYER.mouseEase * dt * 0.6);
  }
  pl.x = Math.max(20, Math.min(VIEW.width - 20, pl.x));
  pl.y = Math.max(VIEW.height * 0.45, Math.min(VIEW.height - 30, pl.y));
  pl.thrust = moved || input.mouseX !== null ? 1 : 0.4;

  // --- firing ---
  pl.fireTimer -= dt;
  if (input.firing && pl.fireTimer <= 0) {
    fireBullet(pl, state.bullets, sound);
    pl.fireTimer = pl.rapidTimer > 0 ? PLAYER.rapidInterval : PLAYER.fireInterval;
  }

  // --- waves ---
  state.director.update(dt, state.enemies);
  if (state.director.isCleared(state.enemies) && state.screen === 'playing') {
    state.score += 100 * state.wave; // wave-clear bonus
    nextWave();
  }

  // --- enemies ---
  for (const e of state.enemies) {
    const fellPast = updateEnemy(e, dt, state.wave);
    if (fellPast) {
      e.dead = true;
      state.combo = 1; // a shard that slips past breaks the chain
      continue;
    }
    if (e.shootTimer <= 0 && (e.kind === 'bulwark' || (e.kind === 'darter' && state.wave >= WAVES.shooterFromWave))) {
      enemyShoot(e, state.bullets, pl);
      e.shootTimer = e.kind === 'bulwark' ? 1.6 : 2.6;
      if (e.kind === 'bulwark') sound.bossAlarm();
    }
    // Touching the ship hurts.
    if (dist2(e, pl) < (e.radius + pl.radius - 4) ** 2) {
      if (e.kind !== 'bulwark') e.dead = true;
      burst(state.particles, e.x, e.y, e.colour, 16, 220, rng);
      hurtPlayer();
    }
  }

  // --- bullets ---
  for (const b of state.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.y > VIEW.height + 20 || b.x < -20 || b.x > VIEW.width + 20) b.dead = true;
    if (b.dead) continue;
    if (b.friendly) {
      for (const e of state.enemies) {
        if (!e.dead && dist2(b, e) < (e.radius + b.radius) ** 2) {
          b.dead = true;
          e.hp -= 1;
          e.flash = 0.08;
          sound.hit();
          if (e.hp <= 0) killEnemy(e);
          break;
        }
      }
    } else if (dist2(b, pl) < (b.radius + pl.radius - 2) ** 2) {
      b.dead = true;
      hurtPlayer();
    }
  }

  // --- cores: fall, magnet pulls, collect on touch ---
  for (const c of state.cores) {
    c.t += dt;
    if (pl.magnetTimer > 0) {
      const dx = pl.x - c.x;
      const dy = pl.y - c.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 220) {
        c.x += (dx / d) * 300 * dt;
        c.y += (dy / d) * 300 * dt;
      }
    }
    c.x += c.vx * dt + Math.sin(c.t * 4) * 12 * dt;
    c.y += c.vy * dt;
    if (c.y > VIEW.height + 12) { c.dead = true; state.combo = 1; continue; } // a missed core breaks the chain
    if (dist2(c, pl) < (c.radius + pl.radius + 4) ** 2) collectCore(c);
  }

  // --- power-ups ---
  for (const p of state.powerups) {
    p.t += dt;
    p.y += p.vy * dt;
    if (p.y > VIEW.height + 20) { p.dead = true; continue; }
    if (dist2(p, pl) < (p.radius + pl.radius + 4) ** 2) { p.dead = true; applyPowerup(p); }
  }

  // --- particles & popups ---
  updateParticles(state.particles, dt);
  for (const t of state.texts) {
    t.y -= 34 * dt;
    t.life -= dt;
    if (t.life <= 0) t.dead = true;
  }

  // --- sweep the dead ---
  state.enemies = state.enemies.filter((e) => !e.dead);
  state.bullets = state.bullets.filter((b) => !b.dead);
  state.cores = state.cores.filter((c) => !c.dead);
  state.powerups = state.powerups.filter((p) => !p.dead);
  state.particles = state.particles.filter((p) => !p.dead);
  state.texts = state.texts.filter((t) => !t.dead);
}

function handleKeys() {
  if (input.wasPressed('KeyM')) {
    state.muted = sound.toggleMute();
  }
  if (state.screen === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('MouseClick')) {
      startGame();
    }
    return;
  }
  if (state.screen === 'over') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space') || input.wasPressed('MouseClick')) {
      startGame();
    }
    return;
  }
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
    state.screen = state.screen === 'pause' ? 'playing' : 'pause';
    announce(state.screen === 'pause' ? 'Paused.' : 'Resumed.');
    return;
  }
  if (state.screen === 'pause' && input.wasPressed('MouseClick')) {
    state.screen = 'playing';
  }
}

// Deterministic screenshot states (?shot=title|play|wave|over) — real
// renders of the game's own code, used only for the entry's screenshots.
applyShot(state, { startGame, gameOver });

// Read-only handle for play-testing and debugging (does not affect play).
window.__novaSalvage = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  update(dt);
  render(ctx, state, state.time);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
