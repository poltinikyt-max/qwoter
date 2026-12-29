/* ============================================================
   NEON DRAG — night city backdrop (all procedural pixels)
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const C = Px.C;

  // --- deterministic rng ------------------------------------------
  let seed = 20260101;
  function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function rndRange(a, b) { return a + rnd() * (b - a); }
  function rndInt(a, b) { return Math.floor(rndRange(a, b + 1)); }

  const HORIZON = 112;
  const GROUND = 154; // where the hero car touches the asphalt

  // --- city generated once ----------------------------------------
  const buildings = [];
  const antennae = [];
  const signs = [];

  function buildCity() {
    seed = 90210;
    // layer 0 = far, 1 = mid, 2 = near
    const specs = [
      { layer: 0, y: HORIZON - 30, color: C.cityFar, hMin: 18, hMax: 40, wMin: 14, wMax: 30, lit: 0.22 },
      { layer: 1, y: HORIZON - 46, color: C.cityMid, hMin: 24, hMax: 56, wMin: 16, wMax: 34, lit: 0.3 },
      { layer: 2, y: HORIZON - 26, color: C.cityNear, hMin: 12, hMax: 34, wMin: 12, wMax: 26, lit: 0.26 },
    ];

    specs.forEach((sp) => {
      let x = -10;
      while (x < 330) {
        const w = rndInt(sp.wMin, sp.wMax);
        const h = rndInt(sp.hMin, sp.hMax);
        const top = HORIZON - h;
        const b = {
          x, w, top, h, layer: sp.layer, color: sp.color,
          windows: [], lit: sp.lit,
          roofType: rnd() < 0.25 ? 'step' : 'flat',
        };
        // window grid
        const pad = 3;
        for (let wy = top + pad; wy < HORIZON - 4; wy += 4) {
          for (let wx = x + pad; wx < x + w - pad; wx += 3) {
            const r = rnd();
            if (r < sp.lit) {
              b.windows.push({
                x: wx, y: wy,
                color: rnd() < 0.35 ? C.winWarm : C.winCool,
                dim: rnd() < 0.45,
                flick: rnd() < 0.12 ? rndRange(0.5, 6) : 0,
              });
            }
          }
        }
        buildings.push(b);
        if (sp.layer >= 1 && rnd() < 0.4) {
          antennae.push({ x: x + rndInt(2, w - 2), y: top, h: rndInt(5, 16), blink: rnd() < 0.6 });
        }
        x += w + rndInt(1, 5);
      }
    });

    // neon signs on the nearest layer
    seed = 777;
    const near = buildings.filter((b) => b.layer === 2);
    near.forEach((b, i) => {
      if (i % 3 !== 0) return;
      const vertical = rnd() < 0.65;
      signs.push({
        x: b.x + rndInt(2, Math.max(3, b.w - 8)),
        y: b.top + rndInt(4, 10),
        w: vertical ? rndInt(3, 5) : rndInt(12, 22),
        h: vertical ? rndInt(10, 20) : rndInt(4, 6),
        color: [C.neonPink, C.neonCyan, C.neonYellow, C.neonPurple][rndInt(0, 3)],
        blink: rnd() < 0.3,
        phase: rndRange(0, 10),
        speed: rndRange(0.6, 2.4),
      });
    });
  }
  buildCity();

  const stars = (() => {
    const out = [];
    seed = 4242;
    for (let i = 0; i < 70; i++) {
      out.push({
        x: rndInt(0, 319),
        y: rndInt(0, 70),
        phase: rndRange(0, 6.28),
        speed: rndRange(0.5, 2.0),
        bright: rnd() < 0.2,
      });
    }
    return out;
  })();

  // ---------------------------------------------------------------
  const City = {
    HORIZON,
    GROUND,

    sky(ctx, t) {
      Px.gradV(ctx, 0, 0, 320, HORIZON, C.sky0, C.horizon, 9);

      // stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.45 + 0.55 * Math.sin(t * s.speed + s.phase);
        Px.pxA(ctx, s.x, s.y, s.bright ? '#ffffff' : '#cfd6ff', 0.25 + 0.6 * tw);
      }

      // big neon sun behind the skyline (drawn as horizontal spans)
      const cx = 246, cy = 86, r = 26;
      const bands = [C.neonPurple, '#8f4bd8', C.neonPink, '#ff6a8e', '#ffa15c'];
      for (let dy = -r; dy <= r; dy++) {
        const yy = cy + dy;
        if (yy > HORIZON - 2) continue;
        // classic cut-out rows near the bottom of the disc
        if (dy > 3 && Math.floor((dy - 3) / 4) % 2 === 0 && dy % 4 !== 2) continue;
        const half = Math.floor(Math.sqrt(r * r - dy * dy));
        const p = (dy + r) / (2 * r);
        const col = bands[Math.min(bands.length - 1, Math.floor(p * bands.length))];
        Px.rect(ctx, cx - half, yy, half * 2, 1, col);
      }
      // sun halo
      Px.rectA(ctx, cx - r - 6, cy - r - 6, r * 2 + 12, r * 2 + 12, C.neonPink, 0.05);
    },

    skyline(ctx, t, quality) {
      // atmospheric glow above the city
      Px.rectA(ctx, 0, HORIZON - 40, 320, 40, C.neonPurple, 0.06);
      Px.rectA(ctx, 0, HORIZON - 18, 320, 18, C.neonPink, 0.05);

      for (let layer = 0; layer < 3; layer++) {
        const list = buildings.filter((b) => b.layer === layer);
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          Px.rect(ctx, b.x, b.top, b.w, HORIZON - b.top, b.color);
          if (b.roofType === 'step') {
            Px.rect(ctx, b.x + 2, b.top - 3, b.w - 4, 3, b.color);
          }
          // rim light on the left edge (neon spill)
          if (layer === 2) {
            Px.rectA(ctx, b.x, b.top, 1, HORIZON - b.top, C.neonPurple, 0.5);
            Px.rectA(ctx, b.x + b.w - 1, b.top, 1, HORIZON - b.top, '#000000', 0.4);
          }
          // windows
          for (let w = 0; w < b.windows.length; w++) {
            const win = b.windows[w];
            let a = win.dim ? 0.45 : 1;
            if (win.flick && quality !== 'low') {
              const fl = Math.sin(t * 7 + win.flick * 3);
              if (fl < -0.2) a *= 0.25;
            }
            if (layer === 0) a *= 0.7;
            Px.pxA(ctx, win.x, win.y, win.color, a);
            if (layer === 2) Px.pxA(ctx, win.x + 1, win.y, win.color, a * 0.55);
          }
        }
      }

      // antennae + blinking beacons
      for (let i = 0; i < antennae.length; i++) {
        const a = antennae[i];
        Px.rect(ctx, a.x, a.y - a.h, 1, a.h, '#0b0818');
        if (a.blink) {
          const on = (Math.sin(t * 3 + a.x) > 0.1);
          if (on) Px.pxA(ctx, a.x, a.y - a.h - 1, C.red, 0.9);
        }
      }

      // neon signs
      for (let i = 0; i < signs.length; i++) {
        const s = signs[i];
        let a = 1;
        if (s.blink) {
          const fl = Math.sin(t * s.speed * 3 + s.phase);
          a = fl > -0.6 ? 1 : 0.15;
        }
        Px.rectA(ctx, s.x - 1, s.y - 1, s.w + 2, s.h + 2, s.color, 0.13 * a);
        Px.rectA(ctx, s.x - 3, s.y - 3, s.w + 6, s.h + 6, s.color, 0.07 * a);
        for (let y = 0; y < s.h; y++) {
          const on = s.w <= 6 ? (y % 2 === 0) : true;
          if (on) Px.rectA(ctx, s.x, s.y + y, s.w, 1, s.color, a);
        }
        Px.rectA(ctx, s.x, s.y, s.w, 1, '#ffffff', 0.5 * a);
      }
    },

    ground(ctx, t, quality) {
      // asphalt
      Px.gradV(ctx, 0, HORIZON, 320, 180 - HORIZON, '#191527', C.road0, 6);
      Px.rectA(ctx, 0, HORIZON, 320, 1, C.neonPurple, 0.5);

      // curb line
      Px.rect(ctx, 0, HORIZON + 1, 320, 2, '#221c38');
      Px.rectA(ctx, 0, HORIZON + 1, 320, 1, '#3b2f63', 0.9);

      // wet neon reflections streaking down the asphalt
      const streaks = [
        { x: 232, w: 26, col: C.neonPink, a: 0.16 },
        { x: 258, w: 18, col: C.neonPurple, a: 0.13 },
        { x: 60, w: 16, col: C.neonCyan, a: 0.09 },
        { x: 118, w: 10, col: C.neonYellow, a: 0.06 },
      ];
      for (let i = 0; i < streaks.length; i++) {
        const s2 = streaks[i];
        const h = 180 - HORIZON;
        for (let y = 0; y < h; y += quality === 'low' ? 2 : 1) {
          const wob = Math.round(Math.sin(t * 0.9 + y * 0.22 + i) * 1.6);
          const fade = 1 - y / h;
          const a = s2.a * fade * (0.55 + 0.45 * Math.sin(t * 2 + y * 0.5));
          Px.rectA(ctx, s2.x + wob, HORIZON + y, s2.w, 1, s2.col, a * 0.7);
        }
      }

      // road texture: subtle speckles
      for (let i = 0; i < 140; i++) {
        const x = Math.floor(Px.hash(i * 3.7) * 320);
        const y = HORIZON + 4 + Math.floor(Px.hash(i * 9.1) * (180 - HORIZON - 6));
        Px.pxA(ctx, x, y, '#3a3556', 0.25 + Px.hash(i * 1.3) * 0.3);
      }
    },

    rain(ctx, t, quality) {
      const n = quality === 'low' ? 26 : 54;
      for (let i = 0; i < n; i++) {
        const speed = 90 + Px.hash(i * 5.1) * 90;
        const x0 = Px.hash(i * 2.7) * 340 - 10;
        const phase = Px.hash(i * 8.3) * 200;
        const y = ((t * speed + phase) % 200) - 14;
        const x = x0 - y * 0.18;
        Px.rectA(ctx, x, y, 1, 3, '#a9c8ff', 0.16 + Px.hash(i) * 0.14);
      }
      // haze
      Px.rectA(ctx, 0, HORIZON - 6, 320, 16, '#4a3a7a', 0.05);
    },

    /** full backdrop, in depth order */
    draw(ctx, t, opts) {
      const o = opts || {};
      const quality = o.quality || 'high';
      this.sky(ctx, t);
      this.skyline(ctx, t, quality);
      this.ground(ctx, t, quality);
    },
  };

  global.City = City;
})(typeof window !== 'undefined' ? window : globalThis);
