// Everything the eye sees: the neon nebula backdrop, the ships, the
// shards, the HUD and the title / pause / game-over screens. All art is
// drawn with canvas paths — no image files, no fonts from the network.
import { VIEW, COLOURS } from './config.js';

export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      size: 0.6 + rng() * 1.8,
      speed: 12 + rng() * 46,
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}

function drawBackground(ctx, stars, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, COLOURS.bgTop);
  grad.addColorStop(1, COLOURS.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Two slow nebula glows, cheap radial gradients, fixed in place.
  ctx.globalAlpha = 0.5;
  let neb = ctx.createRadialGradient(200, 150, 10, 200, 150, 260);
  neb.addColorStop(0, COLOURS.nebulaA);
  neb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  neb = ctx.createRadialGradient(780, 480, 10, 780, 480, 300);
  neb.addColorStop(0, COLOURS.nebulaB);
  neb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.globalAlpha = 1;

  // Parallax starfield, scrolling down, twinkling.
  for (const s of stars) {
    const a = 0.45 + 0.4 * Math.sin(time * 2 + s.twinkle);
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(s.x, s.y, s.size, s.size * 2.2);
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, x, y, radius, colour, flame) {
  ctx.save();
  ctx.translate(x, y);
  // Engine flame, flickering.
  if (flame > 0) {
    const f = 10 + Math.random() * 8 * flame;
    const g = ctx.createLinearGradient(0, radius * 0.7, 0, radius * 0.7 + f);
    g.addColorStop(0, '#ffe08a');
    g.addColorStop(1, 'rgba(255,93,62,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-6, radius * 0.7);
    ctx.lineTo(0, radius * 0.7 + f);
    ctx.lineTo(6, radius * 0.7);
    ctx.closePath();
    ctx.fill();
  }
  // The skiff: a dart with swept wings and a lit cockpit.
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, -radius - 6);
  ctx.lineTo(radius * 0.85, radius * 0.7);
  ctx.lineTo(radius * 0.4, radius * 0.35);
  ctx.lineTo(-radius * 0.4, radius * 0.35);
  ctx.lineTo(-radius * 0.85, radius * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eafcff';
  ctx.beginPath();
  ctx.ellipse(0, -radius * 0.25, 4.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.t * 0.6);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.colour;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (e.kind === 'bulwark') {
    // Hexagonal hull with a glowing core.
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Health bar, drawn unrotated so it always reads as a bar.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(e.x - 40, e.y + e.radius + 10, 80, 6);
    ctx.fillStyle = '#ff5d5d';
    ctx.fillRect(e.x - 40, e.y + e.radius + 10, 80 * Math.max(0, e.hp / e.maxHp), 6);
    return;
  }
  // Jagged crystal: a 5-point star of random-ish fixed radii.
    const spikes = e.kind === 'splitter' ? 6 : 5;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius : e.radius * 0.45;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.25, -e.radius * 0.25, e.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  ctx.restore();
}

function drawCore(ctx, c) {
  const pulse = 1 + 0.18 * Math.sin(c.t * 6);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * 1.8 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(0, 0, c.radius * 0.45 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const POWERUP_STYLE = {
  spread: { label: 'S', colour: COLOURS.magenta, name: 'SPREAD SHOT' },
  rapid: { label: 'R', colour: COLOURS.cyan, name: 'RAPID FIRE' },
  shield: { label: 'H', colour: COLOURS.lime, name: 'SHIELD' },
  magnet: { label: 'M', colour: COLOURS.gold, name: 'MAGNET' },
};

function drawPowerup(ctx, p) {
  const s = POWERUP_STYLE[p.kind];
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = s.colour;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#0a0620';
  ctx.strokeStyle = s.colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = s.colour;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.label, 0, 1);
  ctx.restore();
}

export function drawWorld(ctx, state, time) {
  drawBackground(ctx, state.stars, time);

  // Salvage cores, power-ups, enemies, bullets, particles, then the ship.
  for (const c of state.cores) drawCore(ctx, c);
  for (const p of state.powerups) drawPowerup(ctx, p);
  for (const e of state.enemies) drawShard(ctx, e);

  for (const b of state.bullets) {
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.friendly) {
      ctx.fillStyle = '#bff3ff';
      ctx.shadowColor = COLOURS.cyan;
      ctx.shadowBlur = 8;
      ctx.fillRect(-1.5, -9, 3, 18);
    } else {
      ctx.fillStyle = '#ff8a7a';
      ctx.shadowColor = COLOURS.danger;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // The player, blinking while invulnerable; shield ring when shielded.
  const pl = state.player;
  if (pl.invulnerable <= 0 || Math.floor(time * 14) % 2 === 0) {
    drawShip(ctx, pl.x, pl.y, pl.radius, '#4de3ff', pl.thrust);
  }
  if (pl.shield) {
    ctx.save();
    ctx.strokeStyle = 'rgba(157,255,87,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, pl.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Floating score popups.
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of state.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.colour;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD -----------------------------------------------------------------
function drawHud(ctx, state) {
  const W = VIEW.width;
  ctx.textBaseline = 'alphabetic';

  // Top-left: lives as little ships, plus the word LIVES.
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 16, 30);
  for (let i = 0; i < state.player.lives; i++) {
    drawShip(ctx, 76 + i * 26, 24, 9, '#4de3ff', 0);
  }

  // Top-centre: the score, big and impossible to miss.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hud;
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(state.score).padStart(6, '0'), W / 2, 34);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = 'bold 12px monospace';
  ctx.fillText('SCORE', W / 2, 52);

  // Combo meter under the score when a chain is alive.
  if (state.combo > 1) {
    ctx.fillStyle = COLOURS.gold;
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`COMBO x${state.combo.toFixed(2)}`, W / 2, 72);
  }

  // Top-right: wave number and best score.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.hud;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`WAVE ${String(state.wave).padStart(2, '0')}`, W - 16, 30);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, W - 16, 50);

  // Bottom-left: active power-up timers.
  let py = VIEW.height - 16;
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px monospace';
  for (const [key, timer] of [['spread', state.player.spreadTimer], ['rapid', state.player.rapidTimer], ['magnet', state.player.magnetTimer]]) {
    if (timer > 0) {
      ctx.fillStyle = POWERUP_STYLE[key].colour;
      ctx.fillText(`${POWERUP_STYLE[key].name} ${Math.ceil(timer)}s`, 16, py);
      py -= 18;
    }
  }
  if (state.player.shield) {
    ctx.fillStyle = POWERUP_STYLE.shield.colour;
    ctx.fillText('SHIELD READY', 16, py);
  }

  // Bottom-right: mute hint.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '11px monospace';
  ctx.fillText(state.muted ? 'M: SOUND OFF' : 'M: SOUND ON · P: PAUSE', W - 16, VIEW.height - 14);
}

// ---- screens ---------------------------------------------------------------
function panel(ctx, title, lines, accent) {
  const W = VIEW.width;
  const H = VIEW.height;
  ctx.fillStyle = 'rgba(6,3,18,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 54px monospace';
  ctx.fillText(title, W / 2, H / 2 - 110);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = '16px monospace';
  let y = H / 2 - 58;
  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += 26;
  }
  return y;
}

export function drawTitle(ctx, state, time) {
  drawBackground(ctx, state.stars, time);
  // A few drifting shards behind the title, for depth.
  for (const e of state.enemies) drawShard(ctx, e);
  const y = panel(ctx, 'NOVA SALVAGE', [
    'Blast the shard-storm. Catch the salvage cores.',
    'Cores caught low on the screen pay DOUBLE — risk it.',
    '',
    'MOUSE or ARROWS to fly · CLICK or SPACE to fire',
    'P pause · M sound · R restart',
    '',
    'Chain kills to raise your COMBO multiplier.',
    'Survive the waves — the Bulwark comes every 5th wave.',
  ], COLOURS.cyan);
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 20px monospace';
  const blink = Math.floor(time * 2) % 2 === 0;
  if (blink) ctx.fillText('— CLICK OR PRESS ENTER TO START —', VIEW.width / 2, y + 30);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '13px monospace';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, VIEW.width / 2, y + 62);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,3,18,0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.hud;
  ctx.font = 'bold 44px monospace';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.fillStyle = COLOURS.hudDim;
  ctx.font = '16px monospace';
  ctx.fillText('Press P or click to resume', VIEW.width / 2, VIEW.height / 2 + 30);
}

export function drawGameOver(ctx, state) {
  const y = panel(ctx, 'GAME OVER', [
    `FINAL SCORE  ${state.score}`,
    `WAVE REACHED  ${state.wave}`,
    `CORES SALVAGED  ${state.coresCollected}`,
    `BEST  ${state.best}`,
    '',
    'Press R or click to fly again',
  ], COLOURS.danger);
  void y;
}

export function drawWaveBanner(ctx, state) {
  if (state.bannerTimer <= 0) return;
  const a = Math.min(1, state.bannerTimer * 2);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLOURS.gold;
  ctx.font = 'bold 40px monospace';
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, 190);
  ctx.fillStyle = COLOURS.hud;
  ctx.font = '15px monospace';
  ctx.fillText(state.wave % 5 === 0 ? 'WARNING: THE BULWARK APPROACHES' : 'SHARD-STORM INCOMING', VIEW.width / 2, 222);
  ctx.restore();
}

export function render(ctx, state, time) {
  ctx.save();
  // Screen shake on hits and explosions.
  if (state.shake > 0) {
    const s = state.shake * 6;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  if (state.screen === 'title') {
    drawTitle(ctx, state, time);
  } else {
    drawWorld(ctx, state, time);
    drawHud(ctx, state);
    drawWaveBanner(ctx, state);
    if (state.screen === 'over') drawGameOver(ctx, state);
    if (state.screen === 'pause') drawPause(ctx);
  }
  ctx.restore();
}
