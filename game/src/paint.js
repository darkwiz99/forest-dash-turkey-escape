// Drawing only: the run's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Everything is flat canvas shapes
// in a hand-drawn autumn palette: no images, no fonts to load, nothing from the
// network. The painter never reads window or the clock; the caller passes the pixel
// size and the frame's info, so the same code paints the browser and a still frame.

import { VIEW, GOAL, PX_PER_M, TURKEY_X, TURKEY, OBSTACLE, ACTS, FONT } from './tuning.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const INK = '#2b1d12';
const PANEL = '#fff8e6';
const PANEL_EDGE = '#8a5a2b';

function hash(index) {
  let value = (index * 2654435761) >>> 0;
  value ^= value >>> 13;
  value = (value * 1274126177) >>> 0;
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

export function createPainter() {
  const fonts = new Map();

  function text(ctx, value, x, y, size, color, align, weight) {
    const key = `${weight || ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function featherIcon(ctx, x, y, filled) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.5);
    ctx.fillStyle = filled ? '#fffdf5' : '#6b563e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(0, 13);
    ctx.stroke();
    ctx.restore();
  }

  function drawSky(ctx, act, distance) {
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.horizonY);
    gradient.addColorStop(0, act.skyTop);
    gradient.addColorStop(1, act.skyBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW.width, VIEW.horizonY + 2);
    // Sun or moon, drifting slowly with distance.
    ctx.fillStyle = act.sun;
    ctx.beginPath();
    ctx.arc(1050 - (distance * 0.02) % 60, 92, 46, 0, Math.PI * 2);
    ctx.fill();
    // Clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let index = 0; index < 5; index += 1) {
      const cx = ((index * 311 - distance * 0.6) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + index * 38;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawScenery(ctx, act, distance, actIndex) {
    // Far hills.
    ctx.fillStyle = act.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.horizonY);
    for (let x = 0; x <= VIEW.width; x += 80) {
      const worldX = x + distance * PX_PER_M * 0.12;
      ctx.lineTo(x, VIEW.horizonY - 70 - hash(Math.floor(worldX / 160)) * 60);
    }
    ctx.lineTo(VIEW.width, VIEW.horizonY);
    ctx.closePath();
    ctx.fill();
    // Near hills and the act's landmark buildings, repeating with distance.
    ctx.fillStyle = act.hill;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.horizonY);
    for (let x = 0; x <= VIEW.width; x += 64) {
      const worldX = x + distance * PX_PER_M * 0.3;
      ctx.lineTo(x, VIEW.horizonY - 26 - hash(Math.floor(worldX / 130)) * 44);
    }
    ctx.lineTo(VIEW.width, VIEW.horizonY);
    ctx.closePath();
    ctx.fill();

    const spacing = 520;
    const offset = -((distance * PX_PER_M * 0.45) % spacing);
    for (let x = offset - spacing; x < VIEW.width + spacing; x += spacing) {
      const seed = Math.floor((x + distance * PX_PER_M * 0.45) / spacing);
      const base = VIEW.horizonY + 6;
      if (actIndex === 0) {
        // Red barn.
        ctx.fillStyle = act.barn;
        ctx.fillRect(x + 40, base - 118, 150, 118);
        ctx.beginPath();
        ctx.moveTo(x + 30, base - 118);
        ctx.lineTo(x + 115, base - 178);
        ctx.lineTo(x + 200, base - 118);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff8e6';
        ctx.fillRect(x + 96, base - 62, 38, 62);
        ctx.strokeStyle = '#7a2e1e';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 96, base - 62, 38, 62);
      } else if (actIndex === 1) {
        // The farmer's kitchen house with a smoking chimney.
        ctx.fillStyle = '#9c6a4a';
        ctx.fillRect(x + 40, base - 104, 160, 104);
        ctx.fillStyle = '#6e3b2a';
        ctx.beginPath();
        ctx.moveTo(x + 28, base - 104);
        ctx.lineTo(x + 120, base - 162);
        ctx.lineTo(x + 212, base - 104);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5a2e22';
        ctx.fillRect(x + 156, base - 168, 26, 66);
        ctx.fillStyle = 'rgba(240,240,240,0.8)';
        for (let puff = 0; puff < 3; puff += 1) {
          ctx.beginPath();
          ctx.arc(x + 169 + puff * 8, base - 182 - puff * 16, 10 + puff * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffdf8a';
        ctx.fillRect(x + 66, base - 74, 30, 30);
        ctx.fillRect(x + 138, base - 74, 30, 30);
      } else {
        // Pines at the forest edge.
        for (let tree = 0; tree < 3; tree += 1) {
          const tx = x + 30 + tree * 62;
          const th = 120 + hash(seed * 3 + tree) * 60;
          ctx.fillStyle = '#5a3a22';
          ctx.fillRect(tx + 12, base - 26, 12, 26);
          ctx.fillStyle = '#2e5a34';
          for (let tier = 0; tier < 3; tier += 1) {
            ctx.beginPath();
            ctx.moveTo(tx - 22 + tier * 7, base - 20 - tier * 34);
            ctx.lineTo(tx + 18, base - 66 - tier * 34);
            ctx.lineTo(tx + 58 - tier * 7, base - 20 - tier * 34);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
    }
  }

  function drawGround(ctx, act, distance) {
    ctx.fillStyle = act.ground;
    ctx.fillRect(0, VIEW.horizonY, VIEW.width, VIEW.height - VIEW.horizonY);
    ctx.fillStyle = act.groundTop;
    ctx.fillRect(0, VIEW.horizonY, VIEW.width, 14);
    // Dirt dashes and grass tufts rushing past.
    ctx.fillStyle = 'rgba(60,35,15,0.35)';
    const spacing = 90;
    const offset = -((distance * PX_PER_M) % spacing);
    for (let x = offset; x < VIEW.width; x += spacing) {
      ctx.fillRect(x, VIEW.groundY + 42, 46, 6);
      ctx.fillRect(x + 30, VIEW.groundY + 88, 30, 5);
    }
    ctx.strokeStyle = '#6a8a3a';
    ctx.lineWidth = 3;
    for (let x = offset + 52; x < VIEW.width; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, VIEW.groundY + 26);
      ctx.lineTo(x - 5, VIEW.groundY + 10);
      ctx.moveTo(x + 6, VIEW.groundY + 26);
      ctx.lineTo(x + 6, VIEW.groundY + 8);
      ctx.moveTo(x + 12, VIEW.groundY + 26);
      ctx.lineTo(x + 17, VIEW.groundY + 11);
      ctx.stroke();
    }
    // The forest gate, when it is in view.
    const gateX = TURKEY_X + (GOAL - distance) * PX_PER_M;
    if (gateX < VIEW.width + 40) {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(gateX - 14, VIEW.groundY - 190, 22, 190);
      ctx.fillRect(gateX + 92, VIEW.groundY - 190, 22, 190);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(gateX - 24, VIEW.groundY - 210, 160, 26);
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(gateX - 3, VIEW.groundY - 178, 9, 0, Math.PI * 2);
      ctx.arc(gateX + 103, VIEW.groundY - 178, 9, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'HUTAN', gateX + 56, VIEW.groundY - 216, 24, '#fff8e6', 'center', 'bold');
      ctx.fillStyle = '#3f7a4e';
      ctx.beginPath();
      ctx.arc(gateX + 56, VIEW.groundY - 246, 34, Math.PI, 0);
      ctx.fill();
    }
  }

  function drawFence(ctx, x) {
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(x, VIEW.groundY - 74, 10, 74);
    ctx.fillRect(x + 56, VIEW.groundY - 74, 10, 74);
    ctx.fillStyle = '#96602e';
    ctx.fillRect(x - 8, VIEW.groundY - 66, 82, 10);
    ctx.fillRect(x - 8, VIEW.groundY - 38, 82, 10);
  }

  function drawHay(ctx, x, w) {
    ctx.fillStyle = '#e0a83c';
    ctx.beginPath();
    ctx.moveTo(x, VIEW.groundY);
    ctx.quadraticCurveTo(x + w / 2, VIEW.groundY - 78, x + w, VIEW.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#b9822a';
    ctx.lineWidth = 3;
    for (let line = 0; line < 4; line += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 10 + line * 9, VIEW.groundY - 8);
      ctx.quadraticCurveTo(x + w / 2, VIEW.groundY - 52 - line * 4, x + w - 10 - line * 7, VIEW.groundY - 8);
      ctx.stroke();
    }
  }

  function drawBranch(ctx, x, w) {
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(x - 10, VIEW.groundY - 168);
    ctx.lineTo(x + w + 10, VIEW.groundY - 150);
    ctx.stroke();
    ctx.fillStyle = '#3f7a4e';
    for (let leaf = 0; leaf < 5; leaf += 1) {
      ctx.beginPath();
      ctx.ellipse(x + 8 + leaf * 18, VIEW.groundY - 138 - (leaf % 2) * 10, 22, 13, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8b96a';
    text(ctx, '!', x + w / 2, VIEW.groundY - 112, 30, '#b8452f', 'center', 'bold');
  }

  function drawOven(ctx, x, steamOn, phase) {
    ctx.fillStyle = '#8a4a34';
    ctx.fillRect(x, VIEW.groundY - 96, 86, 96);
    ctx.fillStyle = '#6e3524';
    ctx.fillRect(x + 10, VIEW.groundY - 108, 66, 14);
    ctx.fillStyle = '#2b1d12';
    rr(ctx, x + 18, VIEW.groundY - 66, 50, 46, 6);
    ctx.fill();
    ctx.fillStyle = steamOn ? '#ff7a3c' : '#7a4a34';
    ctx.fillRect(x + 28, VIEW.groundY - 56, 30, 26);
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(x + 58, VIEW.groundY - 128, 16, 26);
    if (steamOn) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let puff = 0; puff < 3; puff += 1) {
        const rise = ((phase + puff * 0.33) % 1) * 90;
        ctx.beginPath();
        ctx.arc(x + 43 + Math.sin(phase * 6 + puff) * 8, VIEW.groundY - 118 - rise, 12 + rise * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawKnife(ctx, x, fall) {
    const y = 40 + fall * (VIEW.groundY - 130);
    ctx.fillStyle = 'rgba(43,29,18,0.25)';
    ctx.beginPath();
    ctx.ellipse(x + 14, VIEW.groundY + 4, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(x, y + 34);
    ctx.lineTo(x + 28, y + 34);
    ctx.lineTo(x + 14, y + 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x + 8, y, 12, 36);
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(x + 8, y + 30, 12, 4);
  }

  function drawScarecrow(ctx, x) {
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + 30, VIEW.groundY);
    ctx.lineTo(x + 30, VIEW.groundY - 150);
    ctx.moveTo(x - 6, VIEW.groundY - 118);
    ctx.lineTo(x + 66, VIEW.groundY - 118);
    ctx.stroke();
    ctx.fillStyle = '#e0a83c';
    ctx.beginPath();
    ctx.moveTo(x - 4, VIEW.groundY - 150);
    ctx.lineTo(x + 30, VIEW.groundY - 182);
    ctx.lineTo(x + 64, VIEW.groundY - 150);
    ctx.lineTo(x + 52, VIEW.groundY - 132);
    ctx.lineTo(x + 8, VIEW.groundY - 132);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d98a3c';
    ctx.beginPath();
    ctx.arc(x + 30, VIEW.groundY - 138, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(x + 22, VIEW.groundY - 144, 5, 5);
    ctx.fillRect(x + 34, VIEW.groundY - 144, 5, 5);
    ctx.fillStyle = '#b8452f';
    ctx.fillRect(x - 2, VIEW.groundY - 122, 64, 26);
    ctx.fillStyle = '#e8b96a';
    ctx.fillRect(x + 6, VIEW.groundY - 116, 10, 14);
    ctx.fillRect(x + 44, VIEW.groundY - 116, 10, 14);
  }

  function drawCorn(ctx, x, y, bob) {
    const cy = y + Math.sin(bob) * 5;
    ctx.fillStyle = '#7fae4c';
    ctx.beginPath();
    ctx.ellipse(x - 10, cy, 8, 20, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 10, cy, 8, 20, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(x, cy, 11, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d99a1e';
    for (let row = 0; row < 3; row += 1) ctx.fillRect(x - 8, cy - 14 + row * 11, 16, 3);
  }

  function drawTurkey(ctx, state) {
    const x = TURKEY_X;
    const bob = state.y > 0 ? 0 : Math.sin(state.phase * 2) * 3;
    const base = VIEW.groundY - state.y + bob;
    const sliding = state.slideTimer > 0 && state.y === 0;
    const hidden = state.hidden > 0;
    if (state.invulnerable > 0 && Math.floor(state.invulnerable * 10) % 2 === 0 && !hidden) return;
    const w = sliding ? 96 : TURKEY.width;
    const h = sliding ? 40 : TURKEY.height;
    const cx = x + 37;
    // Tail fan.
    ctx.fillStyle = '#b5762f';
    for (let fan = -2; fan <= 2; fan += 1) {
      ctx.save();
      ctx.translate(cx - 26, base - h + 22);
      ctx.rotate(fan * 0.32 - 0.5);
      ctx.beginPath();
      ctx.ellipse(-8, -26, 12, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#7a4a1f';
    ctx.beginPath();
    ctx.ellipse(cx - 34, base - h + 26, 10, 22, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(cx, base - h / 2 - 6, w * 0.42, h * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#6e4420';
    ctx.beginPath();
    ctx.ellipse(cx - 4, base - h / 2 - 2, 24, 14, state.y > 0 ? -0.5 : -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Head and neck.
    ctx.fillStyle = '#e8d5b0';
    rr(ctx, cx + 18, base - h - 22, 16, 30, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 26, base - h - 24, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a03c';
    ctx.beginPath();
    ctx.moveTo(cx + 36, base - h - 26);
    ctx.lineTo(cx + 50, base - h - 21);
    ctx.lineTo(cx + 36, base - h - 17);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c23b2e';
    ctx.beginPath();
    ctx.ellipse(cx + 30, base - h - 8, 5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(cx + 30, base - h - 27, 3, 0, Math.PI * 2);
    ctx.fill();
    // Legs: running stride, tucked while jumping, trailing while sliding.
    ctx.strokeStyle = '#f2a03c';
    ctx.lineWidth = 5;
    if (state.y > 0) {
      ctx.beginPath();
      ctx.moveTo(cx - 8, base - 6);
      ctx.lineTo(cx - 16, base + 10);
      ctx.moveTo(cx + 8, base - 6);
      ctx.lineTo(cx + 2, base + 10);
      ctx.stroke();
    } else if (sliding) {
      ctx.beginPath();
      ctx.moveTo(cx - 20, base - 4);
      ctx.lineTo(cx - 38, base + 2);
      ctx.moveTo(cx + 6, base - 4);
      ctx.lineTo(cx - 12, base + 2);
      ctx.stroke();
    } else {
      const stride = Math.sin(state.phase * 2) * 12;
      ctx.beginPath();
      ctx.moveTo(cx - 8, base - 6);
      ctx.lineTo(cx - 8 + stride, base + 8);
      ctx.moveTo(cx + 8, base - 6);
      ctx.lineTo(cx + 8 - stride, base + 8);
      ctx.stroke();
    }
    if (hidden) {
      // A haystack in front: only the tail fan and one watchful eye peek out.
      drawHay(ctx, x - 6, 92);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx + 30, base - h - 27, 3, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, 'ssst...', x + 100, base - h - 34, 22, '#fff8e6', 'left', 'bold');
    }
  }

  function drawFarmer(ctx, state) {
    const x = TURKEY_X - state.gap * PX_PER_M;
    if (x < -140) return;
    const searching = state.hidden > 0;
    const stride = Math.sin(state.phase * 2 + 1) * 10;
    const base = VIEW.groundY + 2;
    const close = state.gap < FARMER_WARN_GAP;
    ctx.strokeStyle = '#3a2a1a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + 34, base - 52);
    ctx.lineTo(x + 34 + stride, base);
    ctx.moveTo(x + 50, base - 52);
    ctx.lineTo(x + 50 - stride, base);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = '#3a6ea8';
    rr(ctx, x + 26, base - 108, 34, 58, 6);
    ctx.fill();
    ctx.fillStyle = '#c23b2e';
    rr(ctx, x + 18, base - 138, 50, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(x + 26, base - 138, 6, 30);
    ctx.fillRect(x + 54, base - 138, 6, 30);
    // Head, beard, straw hat.
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x + 43, base - 152, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d8d8';
    ctx.beginPath();
    ctx.ellipse(x + 43, base - 140, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0a83c';
    ctx.beginPath();
    ctx.ellipse(x + 43, base - 164, 34, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 28, base - 180, 30, 18);
    // Arm with the carving knife, raised when searching.
    ctx.strokeStyle = '#c23b2e';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(x + 60, base - 128);
    ctx.lineTo(searching ? x + 74 : x + 84, searching ? base - 168 : base - 142);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    ctx.moveTo(x + 80, base - 176);
    ctx.lineTo(x + 102, base - 176);
    ctx.lineTo(x + 91, base - 138);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x + 78, base - 184, 8, 12);
    if (searching) {
      text(ctx, '?', x + 43, base - 196, 34, '#fff8e6', 'center', 'bold');
    } else if (close) {
      text(ctx, '!', x + 43, base - 196, 38, '#ffdf3c', 'center', 'bold');
    }
  }

  function drawHud(ctx, state, info) {
    ctx.fillStyle = 'rgba(30,20,12,0.72)';
    rr(ctx, 16, 14, VIEW.width - 32, 62, 12);
    ctx.fill();
    text(ctx, `Skor ${state.score}`, 30, 54, 28, '#fff8e6', 'left', 'bold');
    text(ctx, `Jarak ${Math.floor(state.distance)} / ${GOAL} m`, 230, 54, 28, '#ffe9a8', 'left', 'bold');
    text(ctx, `${state.speedMult.toFixed(1)}x`, 575, 54, 28, '#a8e0a0', 'left', 'bold');
    text(ctx, `Jagung ${state.corn}`, 665, 54, 28, '#f2c230', 'left', 'bold');
    text(ctx, 'Bulu', 925, 54, 24, '#fff8e6', 'right');
    for (let feather = 0; feather < 3; feather += 1) {
      featherIcon(ctx, 945 + feather * 30, 42, feather < state.feathers);
    }
    // Farmer gap bar: full means safe, empty means caught.
    text(ctx, 'PETANI', 1065, 40, 18, '#ffb0a0', 'left', 'bold');
    ctx.fillStyle = '#4a2c1c';
    rr(ctx, 1065, 46, 180, 14, 7);
    ctx.fill();
    const ratio = Math.max(0, Math.min(1, state.gap / 40));
    ctx.fillStyle = ratio < 0.25 ? '#e84a30' : ratio < 0.5 ? '#f2a03c' : '#7fae4c';
    if (ratio > 0) {
      rr(ctx, 1065, 46, 180 * ratio, 14, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(30,20,12,0.55)';
    rr(ctx, 28, 78, 370, 32, 9);
    ctx.fill();
    text(ctx, ACTS[state.act].name, 44, 101, 22, '#fff8e6', 'left', 'bold');
    if (state.combo >= 2) {
      ctx.fillStyle = '#f2a03c';
      rr(ctx, 1080, 84, 150, 34, 10);
      ctx.fill();
      text(ctx, `KOMBO x${state.combo}`, 1155, 108, 22, INK, 'center', 'bold');
    }
    if (info && info.muted) text(ctx, 'Suara: mati (M)', VIEW.width - 36, 104, 20, '#fff8e6', 'right');
    if (state.messageTime > 0 && state.message) {
      ctx.fillStyle = 'rgba(30,20,12,0.8)';
      const w = 560;
      rr(ctx, (VIEW.width - w) / 2, 128, w, 40, 10);
      ctx.fill();
      text(ctx, state.message, VIEW.width / 2, 156, 24, '#ffe9a8', 'center', 'bold');
    }
    // Distance progress along the bottom.
    ctx.fillStyle = 'rgba(30,20,12,0.6)';
    rr(ctx, 220, VIEW.height - 30, VIEW.width - 440, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    rr(ctx, 220, VIEW.height - 30, (VIEW.width - 440) * (state.distance / GOAL), 10, 5);
    ctx.fill();
    const markerX = 220 + (VIEW.width - 440) * (state.distance / GOAL);
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath();
    ctx.arc(markerX, VIEW.height - 25, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'Start', 200, VIEW.height - 18, 18, '#fff8e6', 'right', 'bold');
    text(ctx, 'Hutan', VIEW.width - 200, VIEW.height - 18, 18, '#fff8e6', 'left', 'bold');
  }

  function drawPanel(ctx, title, lines, prompt, accent) {
    ctx.fillStyle = 'rgba(30,20,12,0.45)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const width = 760;
    const height = 170 + lines.length * 36 + 64;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    ctx.fillStyle = PANEL;
    rr(ctx, x, y, width, height, 18);
    ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 4;
    rr(ctx, x, y, width, height, 18);
    ctx.stroke();
    text(ctx, title, VIEW.width / 2, y + 72, 48, accent || INK, 'center', 'bold');
    lines.forEach((line, index) => {
      text(ctx, line, VIEW.width / 2, y + 122 + index * 36, 23, '#5a4632', 'center');
    });
    text(ctx, prompt, VIEW.width / 2, y + height - 30, 24, '#b8452f', 'center', 'bold');
  }

  function draw(ctx, pixelWidth, pixelHeight, state, screen, info) {
    const scale = Math.min(pixelWidth / VIEW.width, pixelHeight / VIEW.height);
    const ox = (pixelWidth - VIEW.width * scale) / 2;
    const oy = (pixelHeight - VIEW.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#241a10';
    ctx.fillRect(0, 0, pixelWidth, pixelHeight);
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    const act = ACTS[state.act];

    drawSky(ctx, act, state.distance);
    drawScenery(ctx, act, state.distance, state.act);
    drawGround(ctx, act, state.distance);

    // Obstacles, pickups and the farmer live in world space; the turkey is fixed on screen.
    for (const obstacle of state.obstacles) {
      const x = TURKEY_X + (obstacle.at - state.distance) * PX_PER_M;
      if (x < -160 || x > VIEW.width + 120) continue;
      const w = obstacle.len * PX_PER_M;
      if (obstacle.kind === 'fence') drawFence(ctx, x);
      else if (obstacle.kind === 'hay') drawHay(ctx, x, w);
      else if (obstacle.kind === 'branch') drawBranch(ctx, x, w);
      else if (obstacle.kind === 'mud') {
        ctx.fillStyle = '#6b4a2a';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, VIEW.groundY + 8, w / 2, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8a6a42';
        ctx.beginPath();
        ctx.ellipse(x + w / 2 - 8, VIEW.groundY + 6, w / 5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (obstacle.kind === 'steam') {
        const cycle = OBSTACLE.steam.onTime + OBSTACLE.steam.offTime;
        const steamOn = ((state.elapsed + obstacle.phase) % cycle) < OBSTACLE.steam.onTime;
        drawOven(ctx, x, steamOn, state.elapsed);
        if (steamOn) {
          ctx.fillStyle = 'rgba(255,122,60,0.25)';
          ctx.fillRect(x, VIEW.groundY - 120, w, 120);
        }
      } else if (obstacle.kind === 'knife') {
        if (obstacle.triggered && !obstacle.done) drawKnife(ctx, x, obstacle.fall);
        else if (obstacle.done) drawKnife(ctx, x, 1);
        else {
          ctx.fillStyle = 'rgba(43,29,18,0.3)';
          text(ctx, '×', x + 14, VIEW.groundY + 10, 26, '#8a4a34', 'center', 'bold');
        }
      } else if (obstacle.kind === 'cover') {
        if (!(state.hidden > 0 && Math.abs(state.distance - obstacle.at) < 6)) drawScarecrow(ctx, x);
      }
    }

    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const x = TURKEY_X + (pickup.at - state.distance) * PX_PER_M;
      if (x < -40 || x > VIEW.width + 40) continue;
      if (pickup.kind === 'corn') drawCorn(ctx, x, VIEW.groundY - pickup.height, state.elapsed * 3 + pickup.at);
      else {
        ctx.save();
        ctx.translate(x, VIEW.groundY - pickup.height);
        ctx.rotate(Math.sin(state.elapsed * 3) * 0.2);
        featherIcon(ctx, 0, 0, true);
        ctx.restore();
      }
    }

    drawFarmer(ctx, state);
    drawTurkey(ctx, state);

    if (screen === SCREEN_TITLE) {
      drawPanel(
        ctx,
        'FOREST DASH',
        [
          'Seekor kalkun, seorang petani,',
          'dan 1000 meter menuju hutan.',
          'Lari, lompat, meluncur, dan bersembunyi',
          'di balik orang-orangan sawah saat petani',
          'kehilangan jejakmu. Jangan jadi makan malam!',
          '',
          '→ / D cepat · ← / A pelan · Spasi / ↑ lompat',
          '↓ / S meluncur & sembunyi · P jeda · M suara · R ulangi',
        ],
        'Tekan Spasi atau klik untuk mulai',
        '#b8452f',
      );
      return;
    }
    drawHud(ctx, state, info);
    if (screen === SCREEN_PAUSED) {
      drawPanel(ctx, 'Jeda', ['Petani sedang menunggu. Kalkunnya juga.', ''], 'Tekan P untuk lanjut', '#3a6ea8');
    } else if (screen === SCREEN_OVER) {
      if (state.finished === 'escaped') {
        drawPanel(
          ctx,
          'KAMU LOLOS!',
          [
            `Kalkun itu mencapai gerbang hutan setelah ${Math.floor(state.distance)} m.`,
            `Skor akhir ${state.score} · Jagung ${state.corn} · Waktu ${state.elapsed.toFixed(1)} detik`,
            'Petani pulang dengan tangan kosong.',
          ],
          'Tekan Spasi atau klik untuk lari lagi',
          '#3f7a4e',
        );
      } else {
        drawPanel(
          ctx,
          'KETANGKAP!',
          [
            `Petani menangkap kalkun itu di ${Math.floor(state.distance)} m dari ${GOAL} m.`,
            `Skor ${state.score} · Jagung ${state.corn} · Bulu tersisa 0`,
            'Coba lagi: sembunyi saat petani mendekat.',
          ],
          'Tekan Spasi atau klik untuk coba lagi',
          '#b8452f',
        );
      }
    }
  }

  return { draw };
}

const FARMER_WARN_GAP = 9;
