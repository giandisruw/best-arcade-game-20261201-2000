// Canvas 2D painting. The field is 1280x720 logical; the canvas is scaled to
// fit the window with letterboxing, and screen shake offsets the whole scene.
import { FIELD, PALETTE, FONT, LIVES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const scale = Math.min(w / FIELD.width, h / FIELD.height) * dpr;
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    return { scale, ox, oy, dpr };
  }

  function panel(x, y, w, h, r = 14) {
    ctx.fillStyle = 'rgba(12, 16, 32, 0.78)';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    ctx.stroke();
  }

  function lanternIcon(x, y, lit, size) {
    ctx.save();
    ctx.translate(x, y);
    if (lit) {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 1.6);
      g.addColorStop(0, 'rgba(255, 207, 94, 0.85)');
      g.addColorStop(1, 'rgba(255, 207, 94, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lit ? PALETTE.mothGlow : '#3a415c';
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.62, size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lit ? '#7a5b1d' : '#232842';
    ctx.fillRect(-size * 0.62, -size - 3, size * 1.24, 4);
    ctx.fillRect(-size * 0.62, size - 1, size * 1.24, 4);
    ctx.restore();
  }

  function drawMoth(s, p, blink) {
    if (blink && Math.floor(s.time * 14) % 2 === 0) return; // invulnerability blink
    const flap = Math.sin(p.wing);
    const tilt = Math.max(-0.35, Math.min(0.35, p.vx * 0.0011));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(tilt);
    // Glow halo.
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 64);
    g.addColorStop(0, 'rgba(255, 207, 94, 0.55)');
    g.addColorStop(1, 'rgba(255, 207, 94, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fill();
    // Wings (upper pair flaps, lower pair trails).
    ctx.fillStyle = PALETTE.mothWing;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * p.facing, 1);
      ctx.rotate(-0.5 - flap * 0.45);
      ctx.beginPath();
      ctx.ellipse(14, -12, 20, 11, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(0.5 + flap * 0.35);
      ctx.beginPath();
      ctx.ellipse(10, 10, 14, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.mothBody;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a5b1d';
    ctx.beginPath();
    ctx.arc(0, -4, 2.2, 0, Math.PI * 2);
    ctx.arc(0, 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Antennae.
    ctx.strokeStyle = PALETTE.mothWing;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-3, -14);
    ctx.quadraticCurveTo(-9, -24, -13, -26);
    ctx.moveTo(3, -14);
    ctx.quadraticCurveTo(9, -24, 13, -26);
    ctx.stroke();
    ctx.restore();
  }

  function drawWisp(s, w) {
    ctx.save();
    ctx.translate(w.x, w.y);
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, w.radius * 2.1);
    g.addColorStop(0, 'rgba(43, 47, 74, 0.95)');
    g.addColorStop(0.7, 'rgba(30, 33, 58, 0.55)');
    g.addColorStop(1, 'rgba(30, 33, 58, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, w.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    // Ragged cloak.
    ctx.fillStyle = PALETTE.wisp;
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i <= spikes; i += 1) {
      const a = (i / spikes) * Math.PI * 2 + Math.sin(w.wobble) * 0.15;
      const r = w.radius * (i % 2 === 0 ? 1.15 : 0.8);
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    // Eyes track the moth.
    const dx = s.player.x - w.x;
    const dy = s.player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    const ex = (dx / d) * 3;
    const ey = (dy / d) * 3;
    ctx.fillStyle = PALETTE.wispEye;
    ctx.beginPath();
    ctx.arc(-6 + ex, -3 + ey, 3.4, 0, Math.PI * 2);
    ctx.arc(6 + ex, -3 + ey, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpore(s, sp) {
    const pulse = 1 + Math.sin(sp.phase * 2) * 0.15;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, sp.radius * 3 * pulse);
    g.addColorStop(0, sp.hue);
    g.addColorStop(0.35, sp.hue + '55');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, sp.radius * 3 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#eafff5';
    ctx.beginPath();
    ctx.arc(0, 0, sp.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(s) {
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('S C O R E', FIELD.width / 2, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(s.score), FIELD.width / 2, 60);
    // Lives, top left, as lanterns.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('LIVES', 24, 26);
    for (let i = 0; i < LIVES; i += 1) lanternIcon(38 + i * 34, 48, i < s.lives, 11);
    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 24, 26);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText(String(s.wave), FIELD.width - 24, 60);
    // Combo, under the score.
    if (s.combo > 1) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c9a7ff';
      ctx.font = `800 18px ${FONT}`;
      ctx.fillText(`COMBO x${s.combo}`, FIELD.width / 2, 88);
      ctx.fillStyle = 'rgba(201, 167, 255, 0.35)';
      ctx.fillRect(FIELD.width / 2 - 50, 96, 100 * Math.max(0, s.comboTimer / 3), 4);
    }
    // Energy bar, bottom centre.
    const bw = 220;
    const bx = FIELD.width / 2 - bw / 2;
    const by = FIELD.height - 26;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${FONT}`;
    ctx.fillText('LIGHT  —  SPACE / CLICK TO PULSE', FIELD.width / 2, by - 8);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 9, 5);
    ctx.fill();
    ctx.fillStyle = s.energy >= 25 ? PALETTE.mothGlow : PALETTE.danger;
    if (s.energy > 0) {
      ctx.beginPath();
      ctx.roundRect(bx, by, (bw * s.energy) / 100, 9, 5);
      ctx.fill();
    }
    // Intermission banner.
    if (s.waveState === 'intermission') {
      ctx.textAlign = 'center';
      ctx.fillStyle = PALETTE.mothGlow;
      ctx.font = `800 26px ${FONT}`;
      ctx.fillText(`WAVE ${s.wave + 1} INCOMING`, FIELD.width / 2, 150);
    }
  }

  function drawTitle(s, best) {
    panel(FIELD.width / 2 - 330, 118, 660, 330, 20);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.mothGlow;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('GLOAM', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText('— the Lantern Moth —', FIELD.width / 2, 228);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Gather glow-spores. Burn the shadow wisps with light.', FIELD.width / 2, 268);
    ctx.fillText('Chain catches into combos — a wisp\'s touch costs a lantern.', FIELD.width / 2, 292);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 17px ${FONT}`;
    ctx.fillText('WASD / arrows or mouse — fly      SPACE / click — light pulse', FIELD.width / 2, 340);
    ctx.fillText('P — pause      M — mute', FIELD.width / 2, 366);
    const blink = Math.sin(s.time * 4) > -0.2;
    if (blink) {
      ctx.fillStyle = PALETTE.mothGlow;
      ctx.font = `800 22px ${FONT}`;
      ctx.fillText('PRESS SPACE OR CLICK TO BEGIN', FIELD.width / 2, 414);
    }
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 15px ${FONT}`;
      ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 508);
    }
  }

  function drawOver(s, best) {
    panel(FIELD.width / 2 - 300, 150, 600, 330, 20);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText('THE LIGHT FADES', FIELD.width / 2, 226);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText('The garden goes dark… but the moth will fly again.', FIELD.width / 2, 262);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(`FINAL SCORE   ${s.score}`, FIELD.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText(`WAVE ${s.wave}  ·  BEST ${best}`, FIELD.width / 2, 364);
    const isBest = s.score > 0 && s.score >= best;
    if (isBest) {
      ctx.fillStyle = PALETTE.mothGlow;
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText('★ NEW BEST ★', FIELD.width / 2, 398);
    }
    const blink = Math.sin(s.time * 4) > -0.2;
    if (blink) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', FIELD.width / 2, 440);
    }
  }

  function drawPaused() {
    panel(FIELD.width / 2 - 220, FIELD.height / 2 - 70, 440, 140, 18);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 34px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('P or Space to keep flying', FIELD.width / 2, FIELD.height / 2 + 28);
  }

  function draw(s, screen, best) {
    const { scale, ox, oy } = fit();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    if (s.shake > 0) {
      // Deterministic shake: a fixed wobble from the clock, never Math.random(),
      // so the same staged scene re-renders byte-identically.
      const m = s.shake * 22;
      ctx.translate(Math.sin(s.time * 127.1) * m, Math.cos(s.time * 149.7) * m);
    }

    // Sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(-30, -30, FIELD.width + 60, FIELD.height + 60);

    // Stars.
    for (const st of s.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(st.tw));
      ctx.fillStyle = `rgba(226, 232, 255, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moon.
    const mg = ctx.createRadialGradient(1120, 96, 8, 1120, 96, 90);
    mg.addColorStop(0, 'rgba(255, 240, 200, 0.5)');
    mg.addColorStop(1, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(1120, 96, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7ecd0';
    ctx.beginPath();
    ctx.arc(1120, 96, 30, 0, Math.PI * 2);
    ctx.fill();

    // Garden floor: soft glow band and swaying flowers.
    const gg = ctx.createLinearGradient(0, FIELD.height - 150, 0, FIELD.height);
    gg.addColorStop(0, 'rgba(26, 35, 64, 0)');
    gg.addColorStop(1, 'rgba(26, 35, 64, 0.9)');
    ctx.fillStyle = gg;
    ctx.fillRect(0, FIELD.height - 150, FIELD.width, 150);
    for (const f of s.flowers) {
      const sway = Math.sin(s.time * 1.1 + f.sway) * 4;
      ctx.strokeStyle = '#3f6b4f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.x, FIELD.height - 6);
      ctx.quadraticCurveTo(f.x + sway, FIELD.height - 24, f.x + sway * 1.6, FIELD.height - 30 - f.size);
      ctx.stroke();
      ctx.fillStyle = f.hue;
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.ellipse(f.x + sway * 1.6 + Math.cos(a) * f.size * 0.55, FIELD.height - 30 - f.size + Math.sin(a) * f.size * 0.55, 3.4, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.arc(f.x + sway * 1.6, FIELD.height - 30 - f.size, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spores, wisps, pulses, particles.
    for (const sp of s.spores) drawSpore(s, sp);
    for (const w of s.wisps) drawWisp(s, w);
    for (const pu of s.pulses) {
      const a = Math.max(0, pu.life / pu.maxLife);
      ctx.strokeStyle = `rgba(255, 224, 138, ${a.toFixed(2)})`;
      ctx.lineWidth = 5 * a + 1;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, pu.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 224, 138, ${(a * 0.12).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, pu.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // The moth (always drawn, even on the title screen).
    drawMoth(s, s.player, screen === SCREEN_PLAY && s.invulnerable > 0);

    // Floating score text.
    ctx.textAlign = 'center';
    for (const f of s.floaters) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.font = `800 19px ${FONT}`;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    if (screen === SCREEN_TITLE) drawTitle(s, best);
    else if (screen === SCREEN_OVER) drawOver(s, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    if (screen !== SCREEN_TITLE) drawHud(s);
  }

  return { draw };
}
