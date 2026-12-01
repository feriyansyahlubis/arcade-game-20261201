// Deterministic screenshot states for the entry's own screenshots.
// ?shot=title  — the title screen (the default, no parameter needed)
// ?shot=play   — mid-action on wave 2, seeded so the frame is identical
// ?shot=wave   — wave 5: the Bulwark boss with its escort, lives down to 2
// ?shot=over   — the game-over screen with a final score
// These are real renders of the game's own code: they only set up state
// through the same objects the live game uses, then the normal loop runs.
import { makeRng, range } from './random.js';
import { spawnEnemy, dropCore, burst } from './entities.js';
import { VIEW } from './config.js';

export function applyShot(state, actions) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || shot === 'title') return;
  const rng = makeRng(20261201);

  if (shot === 'play' || shot === 'wave') {
    actions.startGame();
    state.bannerTimer = 0;
    state.player.x = VIEW.width / 2 - 40;
    state.player.y = VIEW.height - 110;
    state.player.spreadTimer = 6;
    if (shot === 'play') {
      state.wave = 2;
      state.score = 1250;
      state.combo = 2.5;
      state.comboTimer = 2.0;
      state.coresCollected = 14;
      // A busy mid-wave field: shards, darters and a splitter, plus the
      // player's own bullets and a few cores drifting down.
      const kinds = ['shard', 'shard', 'darter', 'shard', 'splitter', 'darter', 'shard'];
      kinds.forEach((kind, i) => {
        const e = spawnEnemy(kind, 120 + i * 110 + range(rng, -30, 30), 90 + (i % 3) * 70, 1.1, rng);
        state.enemies.push(e);
      });
      for (let i = 0; i < 5; i++) {
        state.bullets.push({ x: 300 + i * 80, y: 480 - i * 40, vx: 0, vy: -640, radius: 4, friendly: true, dead: false });
      }
      for (let i = 0; i < 4; i++) {
        const c = dropCore(280 + i * 130, 300 + i * 30, rng);
        state.cores.push(c);
      }
      burst(state.particles, 560, 180, '#b78cff', 14, 200, rng);
      burst(state.particles, 330, 260, '#ff8ad8', 10, 180, rng);
    } else {
      state.wave = 5;
      state.score = 4820;
      state.combo = 3.25;
      state.comboTimer = 2.2;
      state.coresCollected = 41;
      state.player.lives = 2;
      state.player.rapidTimer = 5;
      const boss = spawnEnemy('bulwark', VIEW.width / 2, 150, 1.4, rng);
      state.enemies.push(boss);
      const kinds = ['darter', 'shard', 'darter', 'shard', 'splitter'];
      kinds.forEach((kind, i) => {
        const e = spawnEnemy(kind, 140 + i * 170, 80 + (i % 2) * 60, 1.4, rng);
        state.enemies.push(e);
      });
      for (let i = 0; i < 6; i++) {
        state.bullets.push({ x: 260 + i * 70, y: 500 - i * 30, vx: 0, vy: -640, radius: 4, friendly: true, dead: false });
      }
      state.bullets.push({ x: 480, y: 220, vx: -60, vy: 230, radius: 5, friendly: false, dead: false });
      state.bullets.push({ x: 480, y: 220, vx: 60, vy: 230, radius: 5, friendly: false, dead: false });
      for (let i = 0; i < 5; i++) {
        const c = dropCore(200 + i * 140, 330 + (i % 2) * 40, rng);
        state.cores.push(c);
      }
      burst(state.particles, 480, 150, '#ff5d5d', 20, 220, rng);
    }
    return;
  }

  if (shot === 'over') {
    actions.startGame();
    state.bannerTimer = 0;
    state.wave = 6;
    state.score = 4820;
    state.coresCollected = 41;
    state.kills = 63;
    state.player.lives = 0;
    state.player.x = VIEW.width / 2;
    state.player.y = VIEW.height - 110;
    const kinds = ['shard', 'darter', 'shard', 'splitter'];
    kinds.forEach((kind, i) => {
      const e = spawnEnemy(kind, 200 + i * 180, 120 + (i % 2) * 70, 1.5, rng);
      state.enemies.push(e);
    });
    burst(state.particles, state.player.x, state.player.y, '#ff8a5d', 40, 300, rng);
    actions.gameOver();
  }
}
