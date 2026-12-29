/* ============================================================
   NEON DRAG — night street backdrop: garage, street lamp, fence.
   Street-racing mood (Drag Racing style), all procedural pixels.
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;

  let seed = 1337;
  function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function ri(a, b) { return Math.floor(a + rnd() * (b - a + 1)); }

  const HORIZON = 112;
  const GROUND = 136; // where the hero car touches the asphalt

  // ---- distant city ------------------------------------------------
  const skyline = [];
  const stars = [];

  (function build() {
    seed = 4242;
    let x = -12;
    while (x < 336) {
      const w = ri(10, 26);
      const h = ri(8, 26);
      skyline.push({ x, w, top: HORIZON - h, windows: [] });
      x += w + ri(1, 6);
    }
    skyline.forEach((b) => {
      for (let wy = b.top + 3; wy < HORIZON - 3; wy += 4) {
        for (let wx = b.x + 3; wx < b.x + b.w - 2; wx += 4) {
          if (rnd() < 0.18) b.windows.push({ x: wx, y: wy, warm: rnd() < 0.55 });
        }
      }
    });

    seed = 777;
    for (let i = 0; i < 46; i++) {
      stars.push({ x: ri(0, 319), y: ri(0, 62), phase: rnd() * 6.3, speed: 0.4 + rnd() * 1.6, big: rnd() < 0.15 });
    }
  })();

  // ---- fence mesh is drawn from a cached pattern --------------------
  function fence(ctx, x0, x1, yTop, yBottom) {
    // posts
    for (let x = x0; x <= x1; x += 26) {
      Px.rect(ctx, x, yTop - 2, 2, yBottom - yTop + 2, '#2b3242');
      Px.rect(ctx, x, yTop - 2, 1, yBottom - yTop + 2, '#3a4356');
    }
    // diagonal mesh
    for (let i = 0; i < (x1 - x0) + (yBottom - yTop); i += 5) {
      const sx = x0 + i;
      Px.line(ctx, sx, yTop, sx - (yBottom - yTop), yBottom, 'rgba(120,140,170,0.16)');
    }
    for (let i = 0; i < (x1 - x0) + (yBottom - yTop); i += 5) {
      const sx = x0 + i;
      Px.line(ctx, sx, yTop, sx + (yBottom - yTop), yBottom, 'rgba(120,140,170,0.16)');
    }
    // top rail
    Px.rect(ctx, x0, yTop - 3, x1 - x0, 2, '#38404f');
    Px.rect(ctx, x0, yTop - 3, x1 - x0, 1, '#4a5468');
  }

  const Street = {
    HORIZON,
    GROUND,

    sky(ctx, t) {
      Px.gradV(ctx, 0, 0, 320, HORIZON, '#05070e', '#16203a', 8);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.4 + 0.6 * Math.sin(t * s.speed + s.phase);
        Px.pxA(ctx, s.x, s.y, s.big ? '#ffffff' : '#c6d2e8', (s.big ? 0.35 : 0.2) + 0.4 * tw);
      }

      // moon
      // crescent moon: disc minus a shifted disc
      const mx = 284, my = 36, mr = 6;
      const bx = mx + 4, by = my + 1, br = mr - 1;
      Px.rectA(ctx, mx - mr - 4, my - mr - 4, (mr + 4) * 2, (mr + 4) * 2, '#8ea2c8', 0.05);
      for (let dy = -mr; dy <= mr; dy++) {
        for (let dx = -mr; dx <= mr; dx++) {
          if (dx * dx + dy * dy > mr * mr) continue;
          const ox = (mx + dx) - bx, oy = (my + dy) - by;
          if (ox * ox + oy * oy <= br * br) continue;
          const edge = dx * dx + dy * dy > (mr - 1.5) * (mr - 1.5);
          Px.pxA(ctx, mx + dx, my + dy, edge ? '#e8eef8' : '#c3cfe2', edge ? 0.95 : 0.8);
        }
      }
    },

    wires(ctx) {
      // overhead power lines from the garage roof
      const spans = [
        { x0: 96, y0: 56, x1: 320, y1: 74, sag: 10 },
        { x0: 96, y0: 60, x1: 320, y1: 82, sag: 13 },
      ];
      spans.forEach((sp) => {
        for (let x = sp.x0; x <= sp.x1; x++) {
          const k = (x - sp.x0) / (sp.x1 - sp.x0);
          const y = sp.y0 + (sp.y1 - sp.y0) * k + Math.sin(k * Math.PI) * sp.sag;
          Px.pxA(ctx, x, y, '#0a0f18', 0.9);
        }
      });
      // pole on the far right holding them up
      Px.rect(ctx, 318, 76, 2, 40, '#0d1219');
    },

    skylineLayer(ctx, t) {
      // haze above the city
      Px.rectA(ctx, 0, HORIZON - 26, 320, 26, '#2a3a5e', 0.10);
      Px.rectA(ctx, 0, HORIZON - 12, 320, 12, '#3d5177', 0.07);

      for (let i = 0; i < skyline.length; i++) {
        const b = skyline[i];
        Px.rect(ctx, b.x, b.top, b.w, HORIZON - b.top, '#0c1220');
        Px.rectA(ctx, b.x, b.top, b.w, 1, '#1b2740', 0.9);
        for (let w = 0; w < b.windows.length; w++) {
          const win = b.windows[w];
          const flick = Math.sin(t * 0.7 + win.x * 0.3) > -0.9 ? 1 : 0.3;
          Px.pxA(ctx, win.x, win.y, win.warm ? '#c9a86a' : '#5f7896', 0.55 * flick);
        }
      }
    },

    garage(ctx, t) {
      // building block on the left
      Px.rect(ctx, 0, 54, 100, HORIZON - 54, '#111621');
      Px.rect(ctx, 0, 54, 100, 1, '#1c2432');
      Px.rect(ctx, 0, 54, 3, HORIZON - 54, '#0b0f18');
      // brick hints
      for (let y = 60; y < HORIZON; y += 5) {
        Px.rectA(ctx, 4, y, 96, 1, '#0a0e16', 0.6);
      }

      // sign above the door
      Px.rect(ctx, 12, 52, 74, 11, '#0d1119');
      Px.frame(ctx, 12, 52, 74, 11, '#26303f');
      Font.text(ctx, 'ГАРАЖ', 17, 54, { color: C.accent, scale: 1 });
      Font.text(ctx, '72', 74, 54, { color: C.textDim, scale: 1 });
      Px.rectA(ctx, 12, 52, 74, 11, C.accent, 0.08);

      // roll-up door, warm light inside
      const dx = 16, dy = 66, dw = 66, dh = HORIZON - 66;
      Px.rect(ctx, dx, dy, dw, dh, '#1a2130');
      for (let y = dy; y < dy + dh; y += 4) {
        Px.rect(ctx, dx, y, dw, 1, '#242d3f');
        Px.rect(ctx, dx, y + 3, dw, 1, '#0f141d');
      }
      // door frame
      Px.rect(ctx, dx - 2, dy - 2, 2, dh + 2, '#2b3446');
      Px.rect(ctx, dx + dw, dy - 2, 2, dh + 2, '#2b3446');
      Px.rect(ctx, dx - 2, dy - 2, dw + 4, 2, '#2b3446');

      // warm light spilling out from under the door onto the asphalt
      for (let i = 0; i < 22; i++) {
        const a = 0.12 * (1 - i / 22) * (1 - i / 22);
        Px.rectA(ctx, dx - i * 1.8, HORIZON - 4, dw + i * 3.6, 4 + i * 1.5, '#ffb356', a);
      }
      Px.rect(ctx, dx, HORIZON - 3, dw, 2, '#ffd79a');
      Px.rectA(ctx, dx, HORIZON - 6, dw, 3, '#ffb356', 0.18);
      // light strip on the ceiling of the doorway
      Px.rect(ctx, dx + 4, dy + 2, dw - 8, 2, '#ffe9a8');
      Px.rectA(ctx, dx + 2, dy, dw - 4, 6, '#ffe9a8', 0.12);

      // small lit window on the right of the door
      Px.rect(ctx, 86, 70, 9, 8, '#0c1018');
      Px.rect(ctx, 87, 71, 7, 6, '#3a3020');
      Px.rect(ctx, 87, 71, 7, 6, '#5a4526');
      Px.rectA(ctx, 87, 71, 7, 6, '#ffb356', 0.5);
      Px.rect(ctx, 90, 71, 1, 6, '#0c1018');

      // air conditioner + pipe details
      Px.rect(ctx, 88, 88, 10, 7, '#1b2230');
      Px.rect(ctx, 89, 89, 8, 5, '#141a25');
      Px.rect(ctx, 4, 84, 1, 28, '#0d1219');
    },

    lamp(ctx, t, quality) {
      const lx = 228;        // pole x
      const lh = 42;         // lamp height
      // pole
      Px.rect(ctx, lx, lh, 2, HORIZON - lh + 6, '#2a3244');
      Px.rect(ctx, lx, lh, 1, HORIZON - lh + 6, '#38435b');
      // arm
      Px.rect(ctx, lx - 16, lh, 17, 2, '#2a3244');
      Px.rect(ctx, lx - 16, lh, 17, 1, '#38435b');
      // head
      Px.rect(ctx, lx - 22, lh + 1, 9, 3, '#2a3244');
      Px.rect(ctx, lx - 21, lh + 3, 7, 2, '#ffe9a8');
      Px.rectA(ctx, lx - 24, lh - 1, 13, 9, '#ffe9a8', 0.20);

      // light cone onto the street
      const coneH = GROUND - lh - 4;
      for (let i = 0; i < coneH; i++) {
        const k = i / coneH;
        const half = 4 + k * 26;
        const a = 0.055 * (1 - k * 0.55);
        Px.rectA(ctx, lx - 18 - half, lh + 4 + i, half * 2, 1, '#ffe1a0', a);
      }
      // pool on the asphalt
      if (quality !== 'low') {
        for (let i = 0; i < 9; i++) {
          const a = 0.05 * (1 - i / 9);
          Px.rectA(ctx, lx - 34 - i * 3, GROUND - 6 + i * 2, 68 + i * 6, 2, '#ffe1a0', a);
        }
      }
    },

    ground(ctx, t, quality) {
      Px.gradV(ctx, 0, HORIZON, 320, 180 - HORIZON, '#141822', '#08090f', 6);
      // curb
      Px.rect(ctx, 0, HORIZON, 320, 2, '#1d2432');
      Px.rectA(ctx, 0, HORIZON, 320, 1, '#2b3647', 0.9);

      // painted start strip under the car
      const sx = 64, sw = 192, sy = GROUND - 8;
      Px.rectA(ctx, sx, sy, sw, 8, '#000000', 0.18);
      for (let x = sx; x < sx + sw; x += 8) {
        const on = ((x - sx) / 8) % 2 === 0;
        Px.rectA(ctx, x, sy, 4, 3, on ? '#cdd6e4' : '#e8eef8', on ? 0.16 : 0.1);
        Px.rectA(ctx, x + 4, sy + 3, 4, 3, on ? '#e8eef8' : '#cdd6e4', on ? 0.1 : 0.16);
      }
      Px.rectA(ctx, sx, sy + 7, sw, 1, '#000000', 0.25);

      // burnout marks leading away from the rear wheels
      for (let i = 0; i < 2; i++) {
        const y = GROUND - 3 + i * 2;
        Px.rectA(ctx, 4, y, 96, 1, '#000000', 0.35);
        Px.rectA(ctx, 4, y + 1, 92, 1, '#000000', 0.2);
      }

      // asphalt speckles
      for (let i = 0; i < 120; i++) {
        const x = Math.floor(Px.hash(i * 3.7) * 320);
        const y = HORIZON + 3 + Math.floor(Px.hash(i * 9.1) * (180 - HORIZON - 4));
        Px.pxA(ctx, x, y, '#39445c', 0.18 + Px.hash(i * 1.3) * 0.25);
      }

      // puddle reflecting the garage light
      if (quality !== 'low') {
        Px.rectA(ctx, 26, HORIZON + 8, 54, 9, '#ffb356', 0.05);
        Px.rectA(ctx, 30, HORIZON + 10, 40, 5, '#ffb356', 0.05);
        Px.rectA(ctx, 34, HORIZON + 9, 6, 1, '#ffe1a0', 0.16);
        Px.rectA(ctx, 58, HORIZON + 12, 12, 1, '#ffe1a0', 0.12);
      }
    },

    rain(ctx, t, quality) {
      const n = quality === 'low' ? 24 : 48;
      for (let i = 0; i < n; i++) {
        const speed = 90 + Px.hash(i * 5.1) * 90;
        const x0 = Px.hash(i * 2.7) * 340 - 10;
        const phase = Px.hash(i * 8.3) * 200;
        const y = ((t * speed + phase) % 200) - 14;
        const x = x0 - y * 0.12;
        Px.rectA(ctx, x, y, 1, 3, '#a9c8ff', 0.12 + Px.hash(i) * 0.1);
      }
    },

    fence(ctx) {
      fence(ctx, 252, 336, 76, 118);
    },

    /** backdrop in depth order (car goes on top) */
    draw(ctx, t, opts) {
      const o = opts || {};
      const q = o.quality || 'high';
      this.sky(ctx, t);
      this.skylineLayer(ctx, t);
      this.garage(ctx, t);
      this.wires(ctx);
      this.fence(ctx);
      this.lamp(ctx, t, q);
      this.ground(ctx, t, q);
      if (o.rain) this.rain(ctx, t, q);
    },
  };

  global.Street = Street;
})(typeof window !== 'undefined' ? window : globalThis);
