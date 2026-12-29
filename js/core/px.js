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
    // ---- night street ----
    sky0: '#05070e',
    sky1: '#0a0e1a',
    sky2: '#111a2b',
    sky3: '#16203a',
    moon: '#dbe4f2',
    haze: '#2a3a5e',
    bldg: '#0c1220',
    bldgEdge: '#1b2740',
    windowWarm: '#c9a86a',
    windowCool: '#5f7896',
    garageWall: '#111621',
    door: '#1a2130',
    doorLight: '#ffb356',
    lampLight: '#ffe9a8',
    // asphalt
    road0: '#08090f',
    road1: '#10141c',
    road2: '#141822',
    road3: '#1d2432',
    paint: '#cdd6e4',

    // ---- ui: dark blue-grey panels, amber accent ----
    ui0: '#0e1218',
    ui1: '#161c26',
    ui2: '#212a38',
    ui3: '#2f3a4c',
    uiEdge: '#3d4b61',
    uiEdgeLight: '#68799a',
    text: '#e6ecf6',
    textDim: '#8b98ae',
    white: '#ffffff',
    black: '#000000',

    accent: '#ffb03a',
    accentDark: '#b06f18',
    cyan: '#4fd0e0',
    green: '#5ef08a',
    red: '#ff5468',
    gold: '#ffd34e',
    money: '#7ddc7d',

    // legacy aliases kept for scenes that still use them
    neonCyan: '#4fd0e0',
    neonPink: '#ff8a4c',
    neonYellow: '#ffd34e',
    neonPurple: '#6b7ba6',
    neonGreen: '#5ef08a',
    amber: '#ffb03a',
    winWarm: '#c9a86a',
    winCool: '#5f7896',
    textDimOld: '#57518a',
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

    /** soft round glow built from alpha squares */
    glow(ctx, cx, cy, r, color, strength) {
      const st = strength == null ? 0.10 : strength;
      for (let i = r; i >= 1; i--) {
        const a = st * (1 - i / (r + 1)) * 2.2;
        Px.rectA(ctx, cx - i, cy - i * 0.55, i * 2, i * 1.1, color, Math.min(0.85, a));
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
