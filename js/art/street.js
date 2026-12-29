/* ============================================================
   NEON DRAG — night street backdrop.
   Muted, photographic lighting: one street lamp (cool) + warm
   garage light behind the car. No neon, no glow blobs.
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

  const skyline = [];
  const stars = [];

  (function build() {
    seed = 4242;
    let x = -12;
    while (x < 336) {
      const w = ri(10, 26);
      const h = ri(6, 22);
      skyline.push({ x, w, top: HORIZON - h, windows: [] });
      x += w + ri(1, 6);
    }
    skyline.forEach((b) => {
      for (let wy = b.top + 3; wy < HORIZON - 3; wy += 4) {
        for (let wx = b.x + 3; wx < b.x + b.w - 2; wx += 4) {
          if (rnd() < 0.12) b.windows.push({ x: wx, y: wy, warm: rnd() < 0.5 });
        }
      }
    });

    seed = 777;
    for (let i = 0; i < 40; i++) {
      stars.push({ x: ri(0, 319), y: ri(0, 58), phase: rnd() * 6.3, speed: 0.3 + rnd() * 0.8, big: rnd() < 0.12 });
    }
  })();

  function fence(ctx, x0, x1, yTop, yBottom) {
    for (let x = x0; x <= x1; x += 26) {
      Px.rect(ctx, x, yTop - 2, 2, yBottom - yTop + 2, '#242a32');
      Px.rect(ctx, x, yTop - 2, 1, yBottom - yTop + 2, '#2f3640');
    }
    for (let i = 0; i < (x1 - x0) + (yBottom - yTop); i += 5) {
      const sx = x0 + i;
      Px.line(ctx, sx, yTop, sx - (yBottom - yTop), yBottom, 'rgba(140,152,166,0.035)');
      Px.line(ctx, sx, yTop, sx + (yBottom - yTop), yBottom, 'rgba(140,152,166,0.035)');
    }
    Px.rect(ctx, x0, yTop - 3, x1 - x0, 2, '#303844');
    Px.rect(ctx, x0, yTop - 3, x1 - x0, 1, '#3d4653');
  }

  const Street = {
    HORIZON,
    GROUND,

    sky(ctx, t) {
      Px.gradV(ctx, 0, 0, 320, HORIZON, '#070910', '#1b232e', 7);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.4 + 0.6 * Math.sin(t * s.speed + s.phase);
        Px.pxA(ctx, s.x, s.y, s.big ? '#e8eef6' : '#b3bfcf', (s.big ? 0.3 : 0.12) + 0.3 * tw);
      }

      // dim moon with a couple of craters
      const mx = 44, my = 36, mr = 5;
      for (let dy = -mr; dy <= mr; dy++) {
        const half = Math.floor(Math.sqrt(mr * mr - dy * dy));
        for (let dx = -half; dx <= half; dx++) {
          const edge = (dx * dx + dy * dy) > (mr - 1.2) * (mr - 1.2);
          Px.pxA(ctx, mx + dx, my + dy, edge ? '#d3dae3' : '#b6bfc9', edge ? 0.6 : 0.42);
        }
      }
      Px.pxA(ctx, mx - 1, my - 1, '#9aa5b1', 0.5);
      Px.pxA(ctx, mx + 2, my + 1, '#9aa5b1', 0.45);
      Px.pxA(ctx, mx, my + 2, '#9aa5b1', 0.4);
    },

    wires(ctx) {
      const spans = [
        { x0: 96, y0: 52, x1: 320, y1: 68, sag: 9 },
        { x0: 96, y0: 56, x1: 320, y1: 74, sag: 12 },
      ];
      spans.forEach((sp) => {
        for (let x = sp.x0; x <= sp.x1; x++) {
          const k = (x - sp.x0) / (sp.x1 - sp.x0);
          const y = sp.y0 + (sp.y1 - sp.y0) * k + Math.sin(k * Math.PI) * sp.sag;
          Px.pxA(ctx, x, y, '#05070b', 0.85);
        }
      });
      Px.rect(ctx, 318, 70, 2, 44, '#0b0e13');
    },

    skylineLayer(ctx, t) {
      // low haze on the horizon (atmospheric perspective)
      Px.rectA(ctx, 0, HORIZON - 30, 320, 30, '#2f3a48', 0.10);
      Px.rectA(ctx, 0, HORIZON - 14, 320, 14, '#3a4657', 0.07);

      for (let i = 0; i < skyline.length; i++) {
        const b = skyline[i];
        Px.rect(ctx, b.x, b.top, b.w, HORIZON - b.top, '#0e1218');
        Px.rectA(ctx, b.x, b.top, b.w, 1, '#1a2029', 0.8);
        for (let w = 0; w < b.windows.length; w++) {
          const win = b.windows[w];
          Px.pxA(ctx, win.x, win.y, win.warm ? '#a8916a' : '#66798c', 0.4);
        }
      }
    },

    garage(ctx, t) {
      // concrete block on the left
      Px.rect(ctx, 0, 52, 100, HORIZON - 52, '#1a1e24');
      Px.rect(ctx, 0, 52, 100, 1, '#232830');
      Px.rect(ctx, 0, 52, 2, HORIZON - 52, '#12151a');
      // panel seams
      for (let y = 58; y < HORIZON; y += 7) Px.rectA(ctx, 2, y, 98, 1, '#13171c', 0.8);
      for (let x = 24; x < 100; x += 26) Px.rectA(ctx, x, 52, 1, HORIZON - 52, '#13171c', 0.5);

      // roll-up door
      const dx = 16, dy = 62, dw = 64, dh = HORIZON - 62;
      Px.rect(ctx, dx, dy, dw, dh, C.door);
      for (let y = dy; y < dy + dh; y += 4) {
        Px.rect(ctx, dx, y, dw, 1, '#2b2f36');
        Px.rect(ctx, dx, y + 3, dw, 1, '#181b20');
      }
      Px.rect(ctx, dx - 2, dy - 2, 2, dh + 2, '#2a3038');
      Px.rect(ctx, dx + dw, dy - 2, 2, dh + 2, '#2a3038');
      Px.rect(ctx, dx - 2, dy - 2, dw + 4, 2, '#2a3038');

      // warm light from under the door
      for (let i = 0; i < 18; i++) {
        const a = 0.055 * (1 - i / 18);
        Px.rectA(ctx, dx - i * 2, HORIZON - 3, dw + i * 4, 3 + i * 1.4, C.doorLight, a);
      }
      Px.rect(ctx, dx, HORIZON - 3, dw, 2, '#c9ab7d');
      Px.rectA(ctx, dx, HORIZON - 6, dw, 3, C.doorLight, 0.10);

      // wall plaque + small window
      Font.text(ctx, 'ГАРАЖ 72', 14, 54, { color: '#4a535f', scale: 1 });

      Px.rect(ctx, 86, 66, 9, 8, '#0f1216');
      Px.rect(ctx, 87, 67, 7, 6, '#584a35');
      Px.rectA(ctx, 87, 67, 7, 6, C.doorLight, 0.45);
      Px.rect(ctx, 90, 67, 1, 6, '#0f1216');

      // wall lamp above the door: small warm pool on the wall
      Px.rect(ctx, 44, 58, 9, 3, '#20252c');
      Px.rect(ctx, 45, 61, 7, 1, '#d8c8a6');
      for (let i = 0; i < 12; i++) {
        const a = 0.05 * (1 - i / 12);
        Px.rectA(ctx, 36 - i, 61 + i, 25 + i * 2, 1, C.doorLight, a);
      }

      // air conditioner unit
      Px.rect(ctx, 88, 86, 10, 7, '#1c2128');
      Px.rect(ctx, 89, 87, 8, 5, '#161a20');
    },

    lamp(ctx, t, quality) {
      const lx = 228, lh = 40;
      Px.rect(ctx, lx, lh, 2, HORIZON - lh + 6, '#242a32');
      Px.rect(ctx, lx, lh, 1, HORIZON - lh + 6, '#2f3742');
      Px.rect(ctx, lx - 15, lh, 16, 2, '#242a32');
      Px.rect(ctx, lx - 15, lh, 16, 1, '#2f3742');
      Px.rect(ctx, lx - 21, lh + 1, 8, 3, '#242a32');
      Px.rect(ctx, lx - 20, lh + 3, 6, 1, '#e6dcc2');

      // light cone onto the street (soft, low contrast)
      const coneH = GROUND - lh - 2;
      for (let i = 0; i < coneH; i++) {
        const k = i / coneH;
        const half = 3 + k * 24;
        const a = 0.038 * (1 - k * 0.5);
        Px.rectA(ctx, lx - 17 - half, lh + 4 + i, half * 2, 1, '#e6dcc2', a);
      }
      // pool on the asphalt
      const rows = quality === 'low' ? 4 : 8;
      for (let i = 0; i < rows; i++) {
        const a = 0.035 * (1 - i / rows);
        Px.rectA(ctx, lx - 32 - i * 3, GROUND - 8 + i * 2, 64 + i * 6, 2, '#e6dcc2', a);
      }
    },

    ground(ctx, t, quality) {
      Px.gradV(ctx, 0, HORIZON, 320, 180 - HORIZON, '#171b21', '#090b0e', 6);
      Px.rect(ctx, 0, HORIZON, 320, 2, '#20262e');
      Px.rectA(ctx, 0, HORIZON, 320, 1, '#2b323b', 0.9);

      // lane markings: thin, worn
      for (let x = 0; x < 320; x += 26) {
        Px.rectA(ctx, x, GROUND - 14, 13, 2, '#9aa0a8', 0.16);
      }

      // asphalt grain
      for (let i = 0; i < 260; i++) {
        const x = Math.floor(Px.hash(i * 3.7) * 320);
        const y = HORIZON + 3 + Math.floor(Px.hash(i * 9.1) * (180 - HORIZON - 4));
        const v = Px.hash(i * 1.3);
        Px.pxA(ctx, x, y, v > 0.5 ? '#2b323b' : '#0c0e11', 0.12 + v * 0.22);
      }

      // faint rubber marks leading to the rear wheels
      Px.rectA(ctx, 2, GROUND - 4, 92, 1, '#000000', 0.22);
      Px.rectA(ctx, 2, GROUND - 3, 88, 1, '#000000', 0.12);

      // oil patch + soft reflection of the garage light
      if (quality !== 'low') {
        Px.rectA(ctx, 24, HORIZON + 9, 56, 10, C.doorLight, 0.035);
        Px.rectA(ctx, 34, HORIZON + 12, 30, 4, '#000000', 0.18);
        Px.rectA(ctx, 58, HORIZON + 15, 14, 1, C.doorLight, 0.10);
      }
    },

    rain(ctx, t, quality) {
      const n = quality === 'low' ? 20 : 40;
      for (let i = 0; i < n; i++) {
        const speed = 90 + Px.hash(i * 5.1) * 80;
        const x0 = Px.hash(i * 2.7) * 340 - 10;
        const phase = Px.hash(i * 8.3) * 200;
        const y = ((t * speed + phase) % 200) - 14;
        const x = x0 - y * 0.1;
        Px.rectA(ctx, x, y, 1, 3, '#aab8c8', 0.08 + Px.hash(i) * 0.08);
      }
    },

    fence(ctx) {
      fence(ctx, 252, 336, 74, 116);
    },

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
