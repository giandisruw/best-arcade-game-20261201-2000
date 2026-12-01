// Keyboard + mouse input. WASD / arrows fly the moth, Space or click fires a
// light pulse, P pauses, M mutes, Enter confirms. The mouse also steers: move
// the pointer and the moth drifts toward it (keyboard overrides while held).
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_PULSE = 8;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouse = { x: 0, y: 0, active: false, down: false };
  let mouseSeen = false;

  function key(e) {
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  window.addEventListener('keydown', (e) => {
    const k = key(e);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ' || k === 'enter') actions |= ACTION_CONFIRM;
    if (k === 'p' || k === 'escape') actions |= ACTION_PAUSE;
    if (k === 'm') actions |= ACTION_MUTE;
    if (k === ' ') actions |= ACTION_PULSE;
  });
  window.addEventListener('keyup', (e) => keys.delete(key(e)));
  window.addEventListener('blur', () => keys.clear());

  function toLogical(e) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return { x: (e.clientX - rect.left - ox) / scale, y: (e.clientY - rect.top - oy) / scale };
  }

  canvas.addEventListener('pointermove', (e) => {
    mouse = { ...toLogical(e), active: true, down: mouse.down };
    mouseSeen = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouse = { ...toLogical(e), active: true, down: true };
    mouseSeen = true;
    actions |= ACTION_PULSE | ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => {
    mouse = { ...mouse, down: false };
  });

  return {
    /** Normalised -1..1 steering from keys, plus the mouse target when set. */
    steer() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      const keysHeld = x !== 0 || y !== 0;
      return { x, y, keysHeld, mouse: mouseSeen ? mouse : null };
    },
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
  };
}
