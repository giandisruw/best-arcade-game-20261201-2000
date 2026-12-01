// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (chase the nearest spore, keep clear of wisps, fire a
// pulse when a wisp closes in), so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 22;
const WAVE_SECONDS = 46;
const END_LIMIT_SECONDS = 600;
/** The end scene plays well first, then gets careless, so its game over shows a real score. */
const END_GOOD_SECONDS = 30;
/** How far ahead the pilot looks for danger; the end scene's pilot is careless. */
const HORIZON_PLAY = 0.55;
const HORIZON_END = 0.16;

/** A wisp is dangerous if it can reach the moth within `horizon` seconds. */
function dangerAt(state, x, y, horizon) {
  let worst = Infinity;
  for (const w of state.wisps) {
    const d = Math.hypot(w.x - x, w.y - y) - w.radius - PLAYER.radius;
    const closing = w.speed;
    const t = d / Math.max(closing, 1);
    if (t < worst) worst = t;
  }
  return worst < horizon;
}

/** Steer: toward the nearest spore, away from the nearest wisp when close. */
function autopilot(state, horizon) {
  const p = state.player;
  let spore = null;
  for (const s of state.spores) {
    if (!spore || s.y > spore.y) spore = s;
  }
  let tx = spore ? spore.x : FIELD.width / 2;
  let ty = spore ? spore.y : FIELD.height * 0.55;
  let near = null;
  let nearD = Infinity;
  for (const w of state.wisps) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < nearD) {
      nearD = d;
      near = w;
    }
  }
  if (near && nearD < 190) {
    // Flee: run from the wisp, but stay inside the field.
    const dx = p.x - near.x;
    const dy = p.y - near.y;
    const d = Math.hypot(dx, dy) || 1;
    tx = p.x + (dx / d) * 260;
    ty = p.y + (dy / d) * 260;
  }
  // Never get pinned in a corner: keep the target inside a margin box so the
  // moth stays on screen and near the action.
  tx = Math.min(1140, Math.max(140, tx));
  ty = Math.min(600, Math.max(140, ty));
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const steer = { x: 0, y: 0, keysHeld: true, mouse: null };
  if (d > 18) {
    steer.x = dx / d;
    steer.y = dy / d;
  }
  const fire = near !== null && nearD < PLAYER.pulseRadius - 10 && !dangerAt(state, p.x, p.y, horizon);
  return { steer, fire };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0, keysHeld: false, mouse: null }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'wave' ? WAVE_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let i = 0; i < limit / STEP; i += 1) {
    const elapsed = i * STEP;
    // The end scene flies well for a while (so the game over shows a real
    // score), then stops firing and drifts carelessly until a wisp catches it.
    const careless = name === 'end' && elapsed > END_GOOD_SECONDS;
    const { steer, fire } = careless
      ? { steer: { x: 0.4, y: 0.1, keysHeld: true, mouse: null }, fire: false }
      : autopilot(world.state, horizon);
    if (world.step(STEP, steer, fire, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
