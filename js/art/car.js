/* ============================================================
   NEON DRAG — the hero car, drawn pixel by pixel.
   An original low-slung coupe: long hood, fastback, wide arches.
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const C = Px.C;

  const W = 152;
  const H = 56;
  const GROUND_Y = 52;

  // ---- silhouette ------------------------------------------------
  // upper contour of the body: [x, y]
  const TOP = [
    [0, 23.5], [3, 21.5], [12, 21], [22, 20.5], [28, 20],
    [44, 9.5], [52, 8], [78, 8], [86, 12.5], [92, 18],
    [100, 18.5], [130, 17.5], [140, 17.2], [146, 18.4], [149.5, 21], [150.5, 23],
  ];
  const BELT = 20;        // beltline: bottom edge of the glass
  const ROCKER = 38;      // bottom of the body
  const REAR_WHEEL = { x: 32, y: 42, r: 9.5 };
  const FRONT_WHEEL = { x: 118, y: 42, r: 9.5 };
  const ARCH_R = 10.8;

  function topAt(x) {
    if (x <= TOP[0][0]) return TOP[0][1];
    for (let i = 0; i < TOP.length - 1; i++) {
      const a = TOP[i], b = TOP[i + 1];
      if (x >= a[0] && x <= b[0]) {
        const k = (x - a[0]) / (b[0] - a[0] || 1);
        return a[1] + (b[1] - a[1]) * k;
      }
    }
    return TOP[TOP.length - 1][1];
  }

  function bottomAt(x) {
    if (x < 4) return ROCKER - (4 - x) * 2;
    if (x > 146) return ROCKER - (x - 146) * 2;
    return ROCKER;
  }

  function archFree(x, y) {
    const r2 = ARCH_R * ARCH_R;
    const dr = (x - REAR_WHEEL.x) ** 2 + (y - REAR_WHEEL.y) ** 2;
    const df = (x - FRONT_WHEEL.x) ** 2 + (y - FRONT_WHEEL.y) ** 2;
    return dr > r2 && df > r2;
  }

  const PALETTES = {
    silver: {
      hi: '#f4f7ff', light: '#cfd8f2', mid: '#98a2c6', dark: '#5b6389', deep: '#31375a',
      glass: '#101527', glassHi: '#5fe0f5', trim: '#8f9bc0',
      rimHi: '#fff2c4', rim: '#f0bf4a', rimDark: '#96702a',
      tire: '#0c0c14', tireHi: '#26263a',
      stripeA: '#ff3f8e', stripeB: '#35e0f0',
    },
    violet: {
      hi: '#f1e3ff', light: '#cdaaff', mid: '#8b5cf6', dark: '#51249c', deep: '#2a1063',
      glass: '#0e0e22', glassHi: '#8ef0ff', trim: '#a98ae0',
      rimHi: '#ffeab4', rim: '#ffc247', rimDark: '#a97c22',
      tire: '#0c0c14', tireHi: '#242438',
      stripeA: '#35e0f0', stripeB: '#ffd34e',
    },
    sunset: {
      hi: '#fff2e6', light: '#ffd0a0', mid: '#f8823f', dark: '#a33528', deep: '#571a20',
      glass: '#11101f', glassHi: '#ffd480', trim: '#c47a52',
      rimHi: '#eaf5ff', rim: '#a3bbdb', rimDark: '#5a6b8a',
      tire: '#0c0c14', tireHi: '#26263a',
      stripeA: '#ffffff', stripeB: '#ffd34e',
    },
  };

  // ---- wheels ----------------------------------------------------
  function wheel(ctx, cx, cy, r, pal, angle, ox, oy) {
    const lim = Math.ceil(r);
    const colorAt = (dx, dy) => {
      const d2 = dx * dx + dy * dy;
      if (d2 > r * r) return null;
      const d = Math.sqrt(d2);
      if (d > r - 1.0) {
        const tread = Math.floor(((Math.atan2(dy, dx) + Math.PI) / Math.PI) * 9) % 2 === 0;
        return tread ? pal.tire : Px.mix(pal.tire, pal.tireHi, 0.65);
      }
      if (d > r - 2.6) return pal.tire;
      if (d > r - 3.3) return Px.mix(pal.rimHi, pal.rim, 0.5);
      const a = Math.atan2(dy, dx) + (angle || 0);
      const spoke = Math.cos(a * 5) > 0.5;
      let col = spoke ? pal.rim : Px.mix(pal.rimDark, '#111118', 0.72);
      if (d < 1.9) col = pal.rimHi;
      else if (d < 2.8) col = pal.rim;
      return col;
    };

    for (let dy = -lim; dy <= lim; dy++) {
      let runCol = null;
      let runStart = 0;
      for (let dx = -lim; dx <= lim + 1; dx++) {
        const col = dx <= lim ? colorAt(dx, dy) : null;
        if (col !== runCol) {
          if (runCol) Px.rect(ctx, ox + Math.round(cx + runStart), oy + Math.round(cy + dy), dx - runStart, 1, runCol);
          runCol = col;
          runStart = dx;
        }
      }
    }
  }

  /**
   * Draw the car with its top-left corner at (ox, oy).
   * opts: {t, palette, lights, headlights, angleRear, angleFront, glow}
   */
  function draw(ctx, ox, oy, opts) {
    opts = opts || {};
    const pal = PALETTES[opts.palette || 'silver'];
    const lightK = opts.lights == null ? 1 : opts.lights;
    const t = opts.t || 0;

    // ---- ground shadow ----
    for (let x = 4; x < W - 4; x++) {
      const k = Math.max(0, Math.sin(((x - 4) / (W - 8)) * Math.PI));
      Px.rectA(ctx, ox + x, oy + GROUND_Y, 1, Math.round(1 + 5 * k), '#05040a', 0.1 + 0.22 * k);
    }

    // ---- underglow: pink light spilling on the asphalt ----
    if (opts.glow !== false) {
      const g = 0.65 + 0.35 * Math.sin(t * 2.2);
      for (let x = 20; x < W - 16; x++) {
        if (Math.abs(x - REAR_WHEEL.x) < 13 || Math.abs(x - FRONT_WHEEL.x) < 13) continue;
        const k = Math.sin(((x - 20) / (W - 36)) * Math.PI);
        for (let y = 0; y < 9; y++) {
          Px.pxA(ctx, ox + x, oy + ROCKER + y, '#ff3f8e',
            0.03 + 0.13 * k * (1 - y / 9) * g);
        }
      }
    }

    // ---- wheel wells (dark, so the arches read as shadow, not holes) ----
    [REAR_WHEEL, FRONT_WHEEL].forEach((w) => {
      for (let dy = -ARCH_R; dy <= 2; dy += 0.5) {
        for (let dx = -ARCH_R; dx <= ARCH_R; dx += 0.5) {
          if (dx * dx + dy * dy > ARCH_R * ARCH_R) continue;
          const y = w.y + dy;
          if (y > ROCKER + 1) continue;
          Px.px(ctx, ox + w.x + dx, oy + y, '#08070e');
        }
      }
    });

    // ---- body shell (drawn as horizontal colour runs: fast and pixel-exact) ----
    const colorAt = (x, y) => {
      const ty = topAt(x);
      const by = bottomAt(x);
      if (y < ty - 0.001 || y > by + 0.001) return null;
      if (!archFree(x, y)) return null;
      const depth = (y - ty) / Math.max(1, by - ty);
      let col;
      if (y <= ty + 0.5) col = pal.hi;
      else if (y <= ty + 1.8) col = pal.light;
      else if (depth > 0.9) col = pal.deep;
      else if (depth > 0.72) col = pal.dark;
      else col = pal.mid;

      // glass
      const glassTop = ty + 2.2;
      if (x >= 30 && x <= 91 && y >= glassTop && y <= BELT - 0.4) {
        col = pal.glass;
        if (y <= glassTop + 0.6) col = Px.mix(pal.glass, pal.glassHi, 0.55);
        if (x > 54 && x < 74 && y >= glassTop + 1.4 && y <= glassTop + 2.4) col = pal.glassHi;
        if (x > 80 && x < 88 && y >= glassTop + 1 && y <= glassTop + 3.4) {
          col = Px.mix(pal.glass, pal.glassHi, 0.4);
        }
        if (x === 62 || x === 63) col = pal.dark; // B-pillar
      }

      // livery: one hot stripe + a thin cold hairline under it
      if (y === 25 && x >= 8 && x <= 143) col = pal.stripeA;
      if (y === 26 && x >= 8 && x <= 143) col = pal.stripeB;
      // subtle crease lower on the door
      if (y === 33 && x > 10 && x < 140) col = Px.mix(pal.mid, pal.deep, 0.45);
      // rocker shadow
      if (y >= ROCKER - 2) col = pal.deep;
      return col;
    };

    for (let y = 0; y <= ROCKER; y++) {
      let runCol = null;
      let runStart = 0;
      for (let x = 0; x <= W; x++) {
        const col = x < W ? colorAt(x, y) : null;
        if (col !== runCol) {
          if (runCol) Px.rect(ctx, ox + runStart, oy + y, x - runStart, 1, runCol);
          runCol = col;
          runStart = x;
        }
      }
    }

    // ---- beltline chrome ----
    for (let x = 6; x <= 144; x++) {
      const y = Math.round(BELT);
      if (!archFree(x, y)) continue;
      Px.px(ctx, ox + x, oy + y, pal.trim);
    }

    // ---- wheel arch lips ----
    [REAR_WHEEL, FRONT_WHEEL].forEach((w) => {
      for (let a = -Math.PI - 0.9; a <= -0.9; a += 0.01) {
        const fx = w.x + Math.cos(a) * (ARCH_R - 0.2);
        const fy = w.y + Math.sin(a) * (ARCH_R - 0.2);
        if (fy < topAt(fx) + 1.2 || fy > bottomAt(fx) - 1) continue;
        Px.px(ctx, ox + Math.round(fx), oy + Math.round(fy), pal.hi);
      }
    });

    // ---- door shut line + handle ----
    Px.rect(ctx, ox + 86, oy + 21, 1, 13, pal.deep);
    Px.rect(ctx, ox + 81, oy + 23, 3, 1, Px.mix(pal.dark, pal.deep, 0.4));

    // ---- fender vent behind the front wheel ----
    for (let i = 0; i < 3; i++) {
      Px.rect(ctx, ox + 130 + i * 3, oy + 26, 1, 5, pal.deep);
    }

    // ---- side skirt ----
    Px.rect(ctx, ox + 46, oy + 34, 60, 4, pal.deep);

    // ---- wheels ----
    wheel(ctx, REAR_WHEEL.x, REAR_WHEEL.y, REAR_WHEEL.r, pal, opts.angleRear || 0, ox, oy);
    wheel(ctx, FRONT_WHEEL.x, FRONT_WHEEL.y, FRONT_WHEEL.r, pal, opts.angleFront || 0, ox, oy);

    // ---- ducktail lip on the deck ----
    for (let x = 1; x <= 12; x++) {
      const ty = Math.round(topAt(x));
      Px.px(ctx, ox + x, oy + ty - 3, pal.light);
      Px.px(ctx, ox + x, oy + ty - 2, pal.mid);
      Px.px(ctx, ox + x, oy + ty - 1, pal.deep);
    }

    // ---- side mirror ----
    Px.rect(ctx, ox + 89, oy + 18, 5, 2, pal.dark);
    Px.rect(ctx, ox + 89, oy + 18, 5, 1, pal.light);
    Px.rect(ctx, ox + 89, oy + 20, 2, 1, pal.deep);

    // ---- tail light ----
    const tailGlow = 0.55 + 0.45 * lightK;
    Px.rect(ctx, ox + 0, oy + 24, 2, 3, '#ff2d55');
    Px.rectA(ctx, ox + 0, oy + 23, 4, 5, '#ff2d55', 0.45 * tailGlow);
    Px.rectA(ctx, ox - 2, oy + 22, 8, 7, '#ff2d55', 0.18 * tailGlow);

    // ---- headlights ----
    Px.rect(ctx, ox + 144, oy + 20, 4, 3, '#ffffff');
    Px.rect(ctx, ox + 144, oy + 23, 4, 1, '#9be8ff');
    Px.rectA(ctx, ox + 140, oy + 19, 8, 6, '#bfe9ff', 0.25 * lightK);
    if (opts.headlights !== false) {
      const len = 22;
      for (let i = 0; i < len; i++) {
        const k = i / len;
        const a = 0.10 * (1 - k) * (1 - k);
        const half = 1 + i * 0.18;
        Px.rectA(ctx, ox + 148, oy + 21 - half, i + 1, half * 2 + 1, '#cdeaff', a * 0.6);
        Px.rectA(ctx, ox + 148, oy + 20, i + 1, 3, '#cdeaff', a);
      }
    }

    // ---- front intake ----
    Px.rect(ctx, ox + 141, oy + 31, 7, 4, pal.deep);
    Px.rect(ctx, ox + 141, oy + 31, 7, 1, pal.dark);

    // ---- exhaust ----
    Px.rect(ctx, ox + 1, oy + 33, 3, 2, '#3a3a4a');
    Px.rect(ctx, ox + 1, oy + 33, 3, 1, '#8a8aa0');
  }

  global.Car = { W, H, GROUND_Y, draw, PALETTES };
})(typeof window !== 'undefined' ? window : globalThis);
