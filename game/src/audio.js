// WebAudio bleeps, synthesised at runtime — no sound files, no network.
// Created lazily on the first user gesture (browsers block audio before that).
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + when;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio is decoration; a failure never stops the game.
    }
  }

  return {
    unlock() {
      const ac = ensure();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    /** Catch a spore: a bright chime that climbs with the combo. */
    catch(combo) {
      const base = 520 * Math.pow(1.059, Math.min(combo, 12));
      tone(base, 0.16, 'sine', 0.16);
      tone(base * 1.5, 0.2, 'sine', 0.1, 0.03);
    },
    /** Fire a light pulse. */
    pulse() {
      tone(220, 0.22, 'triangle', 0.14, 0, 880);
    },
    /** A wisp pops in the pulse. */
    pop() {
      tone(340, 0.12, 'square', 0.08, 0, 90);
    },
    /** The moth is hit: a low thud. */
    hit() {
      tone(140, 0.3, 'sawtooth', 0.18, 0, 55);
      tone(70, 0.35, 'sine', 0.2, 0.02, 40);
    },
    /** Wave cleared: a little rising arpeggio. */
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'sine', 0.13, i * 0.07));
    },
    /** Game over: a short falling phrase. */
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, i * 0.12));
    },
  };
}
