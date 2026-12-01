// The simulation: a lantern moth flies a night garden, gathers glow-spores,
// and burns shadow wisps away with light pulses. One fixed-step update, no
// rendering and no audio in here, so the same seed always plays the same way.
import { FIELD, PLAYER, WISP, SPORE, WAVE, LIVES, POOL_SIZE, SHAKE_HIT } from './config.js';

export const KIND_WISP = 'wisp';
export const KIND_SPORE = 'spore';
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_CATCH = 8;
export const EVENT_PULSE = 16;
export const EVENT_POP = 32;

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: rng.range(0, FIELD.width),
      y: rng.range(0, FIELD.height),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0, Math.PI * 2),
      speed: rng.range(0.4, 1.6),
    });
  }
  return stars;
}

function makeFlowers(rng) {
  const flowers = [];
  for (let i = 0; i < 26; i += 1) {
    flowers.push({
      x: rng.range(30, FIELD.width - 30),
      y: rng.range(FIELD.height - 130, FIELD.height - 14),
      hue: rng.pick(['#7ef0c1', '#ffd97a', '#c9a7ff', '#ff9ecf']),
      sway: rng.range(0, Math.PI * 2),
      size: rng.range(7, 13),
    });
  }
  return flowers;
}

export function createWorld(rng) {
  const state = {
    time: 0,
    score: 0,
    best: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    energy: 100,
    pulseCooldown: 0,
    invulnerable: 0,
    shake: 0,
    waveState: 'fight', // 'fight' | 'intermission'
    waveTimer: 0,
    toSpawn: 0,
    spawnTimer: 0,
    sporeTimer: 1,
    player: { x: FIELD.width / 2, y: FIELD.height * 0.62, vx: 0, vy: 0, wing: 0, facing: 1, radius: PLAYER.radius },
    wisps: [],
    spores: [],
    pulses: [],
    particles: [],
    floaters: [],
    stars: makeStars(rng),
    flowers: makeFlowers(rng),
  };

  function waveSize(wave) {
    return WISP.baseCount + WISP.perWave * (wave - 1);
  }

  function startWave(wave) {
    state.wave = wave;
    state.toSpawn = waveSize(wave);
    state.spawnTimer = 0.4;
    state.waveState = 'fight';
  }

  function spawnWisp() {
    if (state.wisps.length >= POOL_SIZE) return;
    const edge = Math.floor(rng.next() * 3); // 0 top, 1 left, 2 right
    let x;
    let y;
    if (edge === 0) {
      x = rng.range(40, FIELD.width - 40);
      y = -24;
    } else if (edge === 1) {
      x = -24;
      y = rng.range(60, FIELD.height * 0.6);
    } else {
      x = FIELD.width + 24;
      y = rng.range(60, FIELD.height * 0.6);
    }
    const speed = Math.min(WISP.maxSpeed, WISP.baseSpeed + WISP.speedPerWave * (state.wave - 1) + rng.range(-12, 18));
    state.wisps.push({ kind: KIND_WISP, x, y, vx: 0, vy: 0, speed, radius: WISP.radius, wobble: rng.range(0, Math.PI * 2), wobbleSpeed: rng.range(1.2, 2.6) });
  }

  function spawnSpore() {
    if (state.spores.length >= 24) return;
    state.spores.push({
      kind: KIND_SPORE,
      x: rng.range(50, FIELD.width - 50),
      y: -16,
      radius: SPORE.radius,
      phase: rng.range(0, Math.PI * 2),
      hue: rng.pick(['#7ef0c1', '#ffd97a', '#c9a7ff']),
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      if (state.particles.length >= 240) break;
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(speed * 0.3, speed);
      state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rng.range(0.35, 0.8), max: 0.8, color, r: rng.range(1.5, 3.5) });
    }
  }

  function floater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.1 });
  }

  function firePulse() {
    if (state.energy < PLAYER.pulseCost || state.pulseCooldown > 0) return 0;
    state.energy -= PLAYER.pulseCost;
    state.pulseCooldown = PLAYER.pulseCooldown;
    state.pulses.push({ x: state.player.x, y: state.player.y, r: 24, max: PLAYER.pulseRadius, life: 0.45, maxLife: 0.45 });
    return EVENT_PULSE;
  }

  function hitPlayer() {
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.invulnerable = PLAYER.invulnerable;
    state.shake = SHAKE_HIT;
    burst(state.player.x, state.player.y, '#ff5d6c', 26, 260);
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height * 0.62;
    state.player.vx = 0;
    state.player.vy = 0;
    if (state.lives <= 0) return EVENT_HIT | EVENT_OVER;
    return EVENT_HIT;
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.energy = 100;
    state.pulseCooldown = 0;
    state.invulnerable = 0;
    state.shake = 0;
    state.waveState = 'fight';
    state.waveTimer = 0;
    state.toSpawn = 0;
    state.spawnTimer = 0;
    state.sporeTimer = 1;
    state.player.x = FIELD.width / 2;
    state.player.y = FIELD.height * 0.62;
    state.player.vx = 0;
    state.player.vy = 0;
    state.wisps.length = 0;
    state.spores.length = 0;
    state.pulses.length = 0;
    state.particles.length = 0;
    state.floaters.length = 0;
    startWave(1);
  }

  /**
   * Advance the world one fixed step.
   * @param {number} dt seconds (STEP)
   * @param {{x:number,y:number,keysHeld:boolean,mouse:?{x:number,y:number,active:boolean,down:boolean}}} steer
   * @param {boolean} pulse true when the player fires this step
   * @param {boolean} attract true on the title screen: the moth idles and spores drift by
   */
  function step(dt, steer, pulse, attract) {
    let events = 0;
    state.time += dt;
    const p = state.player;
    p.wing += dt * (attract ? 7 : 16);

    // --- player movement ---
    if (!attract) {
      let ax = steer.x * PLAYER.accel;
      let ay = steer.y * PLAYER.accel;
      if (!steer.keysHeld && steer.mouse && steer.mouse.active) {
        const dx = steer.mouse.x - p.x;
        const dy = steer.mouse.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 14) {
          ax = (dx / d) * PLAYER.accel;
          ay = (dy / d) * PLAYER.accel;
        }
      }
      const len = Math.hypot(ax, ay);
      if (len > PLAYER.accel) {
        ax = (ax / len) * PLAYER.accel;
        ay = (ay / len) * PLAYER.accel;
      }
      p.vx += ax * dt;
      p.vy += ay * dt;
      const drag = Math.max(0, 1 - PLAYER.drag * dt);
      p.vx *= drag;
      p.vy *= drag;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > PLAYER.maxSpeed) {
        p.vx = (p.vx / sp) * PLAYER.maxSpeed;
        p.vy = (p.vy / sp) * PLAYER.maxSpeed;
      }
      p.x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + p.vx * dt));
      // The floor is the energy bar: keep the moth above it so it is never hidden.
      p.y = Math.min(FIELD.height - 64, Math.max(76, p.y + p.vy * dt));
      if (Math.abs(p.vx) > 20) p.facing = p.vx > 0 ? 1 : -1;
      if (steer.mouse && steer.mouse.down) pulse = true;
    } else {
      // Title idle: gentle hover below the title panel, where it stays visible.
      p.x = FIELD.width / 2 + Math.sin(state.time * 0.7) * 60;
      p.y = FIELD.height * 0.72 + Math.sin(state.time * 1.3) * 14;
    }

    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.pulseCooldown > 0) state.pulseCooldown -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    state.energy = Math.min(100, state.energy + dt * 16);

    if (pulse && !attract) events |= firePulse();

    // --- waves ---
    if (!attract) {
      if (state.waveState === 'fight') {
        if (state.toSpawn > 0) {
          state.spawnTimer -= dt;
          if (state.spawnTimer <= 0) {
            spawnWisp();
            state.toSpawn -= 1;
            const interval = Math.max(WISP.minSpawnInterval, WISP.spawnInterval - state.wave * 0.06);
            state.spawnTimer = interval * rng.range(0.7, 1.3);
          }
        } else if (state.wisps.length === 0) {
          const bonus = WAVE.clearBonus + WAVE.bonusPerWave * (state.wave - 1);
          state.score += bonus;
          floater(p.x, p.y - 40, `WAVE ${state.wave} CLEAR  +${bonus}`, '#ffd97a');
          state.waveState = 'intermission';
          state.waveTimer = WAVE.intermission;
          events |= EVENT_WAVE;
        }
      } else {
        state.waveTimer -= dt;
        if (state.waveTimer <= 0) startWave(state.wave + 1);
      }
    }

    // --- spores drift in ---
    state.sporeTimer -= dt;
    if (state.sporeTimer <= 0) {
      spawnSpore();
      state.sporeTimer = SPORE.spawnInterval * rng.range(0.7, 1.4);
    }

    // --- wisps chase the moth ---
    for (const w of state.wisps) {
      w.wobble += w.wobbleSpeed * dt;
      const dx = p.x - w.x;
      const dy = p.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      const wob = Math.sin(w.wobble) * 0.45;
      const nx = dx / d;
      const ny = dy / d;
      w.vx = (nx - ny * wob) * w.speed;
      w.vy = (ny + nx * wob) * w.speed;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
    }

    // --- pulses expand and pop wisps ---
    for (let i = state.pulses.length - 1; i >= 0; i -= 1) {
      const pu = state.pulses[i];
      pu.life -= dt;
      pu.r = pu.max * (1 - pu.life / pu.maxLife);
      for (let j = state.wisps.length - 1; j >= 0; j -= 1) {
        const w = state.wisps[j];
        if (Math.hypot(w.x - pu.x, w.y - pu.y) < pu.r + w.radius) {
          burst(w.x, w.y, '#c9a7ff', 14, 200);
          state.wisps.splice(j, 1);
          state.combo += 1;
          state.comboTimer = SPORE.comboWindow;
          const pts = 15 * state.combo;
          state.score += pts;
          floater(w.x, w.y - 18, `+${pts}`, '#c9a7ff');
          events |= EVENT_POP;
        }
      }
      if (pu.life <= 0) state.pulses.splice(i, 1);
    }

    // --- spores drift down, moth gathers them ---
    for (let i = state.spores.length - 1; i >= 0; i -= 1) {
      const s = state.spores[i];
      s.phase += dt * 2;
      s.y += SPORE.fallSpeed * dt;
      s.x += Math.sin(s.phase) * SPORE.drift * dt;
      if (s.y > FIELD.height + 20) {
        state.spores.splice(i, 1);
        continue;
      }
      if (!attract && Math.hypot(s.x - p.x, s.y - p.y) < s.radius + p.radius + 4) {
        state.spores.splice(i, 1);
        state.combo += 1;
        state.comboTimer = SPORE.comboWindow;
        const pts = SPORE.basePoints * state.combo;
        state.score += pts;
        burst(s.x, s.y, s.hue, 10, 160);
        floater(s.x, s.y - 16, `+${pts}`, s.hue);
        events |= EVENT_CATCH;
      }
    }

    // --- wisps touching the moth ---
    if (!attract && state.invulnerable <= 0) {
      for (let i = state.wisps.length - 1; i >= 0; i -= 1) {
        const w = state.wisps[i];
        if (Math.hypot(w.x - p.x, w.y - p.y) < w.radius + p.radius - 4) {
          state.wisps.splice(i, 1);
          events |= hitPlayer();
          if (events & EVENT_OVER) return events;
          break;
        }
      }
    }

    // --- particles and floaters fade ---
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - 2.4 * dt;
      pt.vy *= 1 - 2.4 * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i -= 1) {
      const f = state.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) state.floaters.splice(i, 1);
    }
    for (const s of state.stars) s.tw += dt * s.speed;

    return events;
  }

  reset();
  return { state, step, reset, startWave };
}
