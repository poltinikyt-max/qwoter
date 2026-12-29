/* ============================================================
   NEON DRAG — pixel drawing helpers
   Only fillRect / fillStyle / globalAlpha are used so the same
   code renders on <canvas> and in the offline PNG previewer.
   ============================================================ */
(function (global) {
  'use strict';

  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const C = {
    // ---- night street (desaturated, one warm light source) ----
    sky0: '#080a0e',
    sky1: '#0b0e13',
    sky2: '#10151c',
    sky3: '#161d26',
    sky4: '#1d2530',
    moon: '#b9c3ce',
    haze: '#242c36',
    bldg: '#0f1318',
    bldgEdge: '#191f27',
    windowWarm: '#a8916a',
    windowCool: '#66798c',
    garageWall: '#1c2026',
    garageDark: '#14171c',
    door: '#23272d',
    doorLight: '#bfa276',
    lampLight: '#e0d6c2',
    // asphalt
    road0: '#0a0c10',
    road1: '#101317',
    road2: '#161a1f',
    road3: '#20242b',
    paint: '#9aa0a8',

    // ---- ui: flat dark greys, one muted amber accent ----
    ui0: '#0c0e12',
    ui1: '#12151a',
    ui2: '#191d23',
    ui3: '#232830',
    uiEdge: '#2c333c',
    uiEdgeLight: '#59636f',
    text: '#d4d9e0',
    textDim: '#828b96',
    white: '#ffffff',
    black: '#000000',

    accent: '#c9a06a',
    accentDark: '#7d6039',
    cyan: '#7d95a8',
    green: '#8fae86',
    red: '#b8503f',
    gold: '#c9a86a',
    money: '#9db894',

    // legacy aliases
    neonCyan: '#7d95a8',
    neonPink: '#b8503f',
    neonYellow: '#c9a06a',
    neonPurple: '#4a5563',
    neonGreen: '#8fae86',
    amber: '#c9a06a',
    winWarm: '#a8916a',
    winCool: '#66798c',
  };

  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgb2hex(r, g, b) {
    const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }

  const Px = {
    C,
    hex2rgb,
    rgb2hex,

    /** linear blend of two hex colors */
    mix(a, b, t) {
      const [r1, g1, b1] = hex2rgb(a);
      const [r2, g2, b2] = hex2rgb(b);
      return rgb2hex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
    },

    /** shade (t<0 darkens, t>0 lightens) */
    shade(hex, t) {
      return t >= 0 ? Px.mix(hex, '#ffffff', t) : Px.mix(hex, '#000000', -t);
    },

    rect(ctx, x, y, w, h, color) {
      if (w <= 0 || h <= 0) return;
      const a = ctx.globalAlpha;
      ctx.fillStyle = color;
      ctx.globalAlpha = 1;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      ctx.globalAlpha = a;
    },

    rectA(ctx, x, y, w, h, color, alpha) {
      if (w <= 0 || h <= 0) return;
      const a = ctx.globalAlpha;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      ctx.globalAlpha = a;
    },

    px(ctx, x, y, color) {
      const a = ctx.globalAlpha;
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      ctx.globalAlpha = a;
    },

    pxA(ctx, x, y, color, alpha) {
      const a = ctx.globalAlpha;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      ctx.globalAlpha = a;
    },

    /** 1px line, Bresenham */
    line(ctx, x0, y0, x1, y1, color) {
      x0 = Math.round(x0); y0 = Math.round(y0);
      x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      for (;;) {
        Px.px(ctx, x0, y0, color);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    },

    /** vertical gradient made of hard pixel bands + sparse dithering on the seams */
    gradV(ctx, x, y, w, h, top, bottom, dither) {
      const steps = dither == null ? 6 : dither;
      for (let i = 0; i < steps; i++) {
        const yy0 = Math.round(y + (h * i) / steps);
        const yy1 = Math.round(y + (h * (i + 1)) / steps);
        Px.rect(ctx, x, yy0, w, yy1 - yy0, Px.mix(top, bottom, i / steps));
      }
      // sparse bayer dithering on the band seams (cheap, keeps the retro look)
      const a = ctx.globalAlpha;
      ctx.globalAlpha = 1;
      for (let i = 1; i < steps; i++) {
        const seam = Math.round(y + (h * i) / steps);
        const col = Px.mix(top, bottom, (i - 0.5) / steps);
        ctx.fillStyle = col;
        for (let sx = 0; sx < w; sx += 3) {
          if (BAYER4[sx & 3][seam & 3] > 9) ctx.fillRect(x + sx, seam, 1, 1);
        }
      }
      ctx.globalAlpha = a;
    },

    /** dithered rectangle fill ratio 0..1 */
    ditherRect(ctx, x, y, w, h, color, ratio) {
      const a = ctx.globalAlpha;
      ctx.globalAlpha = 1;
      ctx.fillStyle = color;
      for (let yy = 0; yy < h; yy++) {
        for (let xx = 0; xx < w; xx++) {
          const th = (BAYER4[xx & 3][yy & 3] + 0.5) / 16;
          if (th < ratio) ctx.fillRect(x + xx, y + yy, 1, 1);
        }
      }
      ctx.globalAlpha = a;
    },

    /** soft light falloff built from alpha bands (used for lamps, not neon) */
    glow(ctx, cx, cy, r, color, strength) {
      const st = strength == null ? 0.06 : strength;
      for (let i = r; i >= 1; i--) {
        const a = st * (1 - i / (r + 1)) * 1.6;
        Px.rectA(ctx, cx - i, cy - i * 0.55, i * 2, i * 1.1, color, Math.min(0.5, a));
      }
    },

    /**
     * Blit a string-grid sprite.
     * rows: array of strings, map: {char: color}, '.'/' ' = transparent
     */
    sprite(ctx, x, y, rows, map, scale) {
      const s = scale || 1;
      const a = ctx.globalAlpha;
      ctx.globalAlpha = 1;
      for (let r = 0; r < rows.length; r++) {
        const row = rows[r];
        for (let c = 0; c < row.length; c++) {
          const ch = row[c];
          if (ch === '.' || ch === ' ') continue;
          const col = map[ch];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.fillRect(Math.round(x + c * s), Math.round(y + r * s), s, s);
        }
      }
      ctx.globalAlpha = a;
    },

    /** beveled pixel panel; returns inner rect */
    panel(ctx, x, y, w, h, fill, edge, opts) {
      opts = opts || {};
      const edgeLight = opts.edgeLight || Px.shade(edge, 0.45);
      const edgeDark = opts.edgeDark || Px.shade(edge, -0.55);
      Px.rect(ctx, x + 1, y, w - 2, h, edge);
      Px.rect(ctx, x, y + 1, w, h - 2, edge);
      Px.rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);
      // top highlight / bottom shade
      Px.rect(ctx, x + 2, y + 1, w - 4, 1, edgeLight);
      Px.rect(ctx, x + 2, y + h - 2, w - 4, 1, edgeDark);
      Px.rect(ctx, x + 1, y + 2, 1, h - 4, edgeLight);
      Px.rect(ctx, x + w - 2, y + 2, 1, h - 4, edgeDark);
      if (opts.bg) Px.px(ctx, x, y, opts.bg);
      return { x: x + 3, y: y + 3, w: w - 6, h: h - 6 };
    },

    /** 1px pixel-art frame, corners cut */
    frame(ctx, x, y, w, h, color) {
      Px.rect(ctx, x + 1, y, w - 2, 1, color);
      Px.rect(ctx, x + 1, y + h - 1, w - 2, 1, color);
      Px.rect(ctx, x, y + 1, 1, h - 2, color);
      Px.rect(ctx, x + w - 1, y + 1, 1, h - 2, color);
    },

    scanlines(ctx, w, h, alpha) {
      const a = alpha == null ? 0.12 : alpha;
      for (let y = 0; y < h; y += 2) Px.rectA(ctx, 0, y, w, 1, '#000000', a);
    },

    vignette(ctx, w, h, color) {
      const col = color || '#000000';
      for (let i = 0; i < 14; i++) {
        const a = 0.035 * (1 - i / 14);
        Px.rectA(ctx, 0, i, w, 1, col, a);
        Px.rectA(ctx, 0, h - 1 - i, w, 1, col, a);
        Px.rectA(ctx, i, 0, 1, h, col, a);
        Px.rectA(ctx, w - 1 - i, 0, 1, h, col, a);
      }
    },

    /** deterministic pseudo random */
    hash(n) {
      let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    },
  };

  global.Px = Px;
})(typeof window !== 'undefined' ? window : globalThis);
