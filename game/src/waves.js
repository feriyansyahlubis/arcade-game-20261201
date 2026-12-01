// The wave director: turns a wave number into a queue of enemies,
// spends its budget across the four kinds, and drops the Bulwark boss
// on every fifth wave. The director knows nothing about drawing.
import { WAVES } from './config.js';
import { spawnEnemy } from './entities.js';
import { chance, range } from './random.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.queue = [];       // kinds waiting to spawn
    this.spawnTimer = 0;
    this.bossSpawned = false;
    this.betweenWaves = 0; // countdown shown as the WAVE banner
    this.waveCleared = false;
  }

  startWave(n) {
    this.wave = n;
    this.queue = [];
    let budget = WAVES.budget(n);
    // Spend the budget: shards are cheap, splitters cost more, darters mid.
    while (budget > 0) {
      const roll = this.rng();
      if (n >= WAVES.splitterFromWave && roll < 0.18 && budget >= 3) {
        this.queue.push('splitter');
        budget -= 3;
      } else if (n >= WAVES.darterFromWave && roll < 0.5 && budget >= 2) {
        this.queue.push('darter');
        budget -= 2;
      } else {
        this.queue.push('shard');
        budget -= 1;
      }
    }
    // Shuffle the queue so the pattern is not a readable wall.
    for (let i = this.queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.queue[i], this.queue[j]] = [this.queue[j], this.queue[i]];
    }
    this.spawnTimer = 0.4;
    this.bossSpawned = false;
    this.waveCleared = false;
  }

  get speed() {
    return WAVES.speed(this.wave);
  }

  // Returns the enemies spawned this frame (possibly empty).
  update(dt, enemies) {
    const spawned = [];
    if (this.queue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const kind = this.queue.shift();
        const margin = 40;
        const x = range(this.rng, margin, 960 - margin);
        const e = spawnEnemy(kind, x, -30, this.speed, this.rng);
        enemies.push(e);
        spawned.push(e);
        this.spawnTimer = WAVES.spawnGap(this.wave) * range(this.rng, 0.7, 1.3);
      }
    } else if (!this.bossSpawned && this.wave % WAVES.bossEvery === 0 && this.wave > 0) {
      // The Bulwark arrives alone, centre stage, after its escort.
      const boss = spawnEnemy('bulwark', 480, -70, this.speed, this.rng);
      enemies.push(boss);
      spawned.push(boss);
      this.bossSpawned = true;
    }
    return spawned;
  }

  // True when nothing is left to spawn and nothing is alive.
  isCleared(enemies) {
    return this.queue.length === 0 && enemies.length === 0 &&
      (this.wave % WAVES.bossEvery !== 0 || this.bossSpawned);
  }
}

// Enemy fire: the Bulwark and late-wave darters shoot aimed shots.
export function enemyShoot(e, bullets, player) {
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = 230;
  bullets.push({
    x: e.x,
    y: e.y + e.radius * 0.6,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    radius: 5,
    friendly: false,
    dead: false,
  });
  if (e.kind === 'bulwark') {
    // A three-way fan, so the boss is a real threat up close.
    for (const a of [-0.35, 0.35]) {
      bullets.push({
        x: e.x, y: e.y + e.radius * 0.6,
        vx: ((dx / len) * Math.cos(a) - (dy / len) * Math.sin(a)) * speed,
        vy: ((dx / len) * Math.sin(a) + (dy / len) * Math.cos(a)) * speed,
        radius: 5, friendly: false, dead: false,
      });
    }
  }
}
