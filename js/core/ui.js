/* ============================================================
   NEON DRAG — pixel UI widgets (buttons, sliders, toggles)
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;

  const UI = {
    hit(r, x, y) {
      return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    },

    /** beveled panel with optional label */
    panel(ctx, x, y, w, h, opts) {
      opts = opts || {};
      const accent = opts.accent || C.uiEdge;
      Px.rect(ctx, x + 2, y, w - 4, h, C.ui1);
      Px.rect(ctx, x, y + 2, w, h - 4, C.ui1);
      Px.rect(ctx, x + 2, y + 1, w - 4, h - 2, C.ui1);
      Px.rect(ctx, x + 1, y + 2, w - 2, h - 4, C.ui1);
      // top light / bottom dark bevel
      Px.rect(ctx, x + 3, y + 1, w - 6, 1, C.ui3);
      Px.rect(ctx, x + 1, y + 2, 1, h - 4, C.ui3);
      Px.rect(ctx, x + 3, y + h - 1, w - 6, 1, '#0b0918');
      Px.rect(ctx, x + w - 1, y + 2, 1, h - 4, '#0b0918');
      // accent corners
      Px.rect(ctx, x + 2, y, 3, 1, accent);
      Px.rect(ctx, x + w - 5, y, 3, 1, accent);
      Px.rect(ctx, x + 2, y + h - 1, 3, 1, accent);
      Px.rect(ctx, x + w - 5, y + h - 1, 3, 1, accent);
      if (opts.title) {
        // little tab sitting on top of the panel border
        const tw = Font.width(opts.title, { scale: 1 });
        Px.rect(ctx, x + 8, y - 7, tw + 10, 8, C.ui0);
        Px.rect(ctx, x + 8, y - 7, tw + 10, 1, accent);
        Px.rect(ctx, x + 8, y - 7, 1, 8, accent);
        Px.rect(ctx, x + 12 + tw + 5, y - 7, 1, 8, accent);
        Font.text(ctx, opts.title, x + 13, y - 6, { color: accent, scale: 1 });
      }
    },

    /**
     * b: {x,y,w,h,label,sub,accent,align}
     * state: {hover,focus,pressed,pop,time}
     */
    button(ctx, b, state) {
      state = state || {};
      const accent = b.accent || C.neonCyan;
      const active = state.focus || state.hover;
      const press = state.pressed ? 1 : 0;
      const x = Math.round(b.x);
      const y = Math.round(b.y + press);
      const w = b.w, h = b.h;

      if (active) {
        Px.rectA(ctx, x - 3, y - 2, w + 6, h + 4, accent, 0.10);
        Px.rectA(ctx, x - 1, y - 1, w + 2, h + 2, accent, 0.22);
      }

      const fill = active ? C.ui2 : C.ui0;
      const edge = active ? accent : '#2a2447';

      Px.rect(ctx, x + 2, y, w - 4, h, fill);
      Px.rect(ctx, x, y + 2, w, h - 4, fill);
      Px.rect(ctx, x + 1, y + 1, w - 2, h - 2, fill);

      // border
      Px.rect(ctx, x + 2, y, w - 4, 1, edge);
      Px.rect(ctx, x + 2, y + h - 1, w - 4, 1, active ? accent : '#171233');
      Px.rect(ctx, x, y + 2, 1, h - 4, edge);
      Px.rect(ctx, x + w - 1, y + 2, 1, h - 4, active ? accent : '#171233');

      // inner highlight
      Px.rect(ctx, x + 3, y + 1, w - 6, 1, active ? Px.mix(accent, fill, 0.6) : C.ui1);
      Px.rectA(ctx, x + 3, y + h - 2, w - 6, 1, '#000000', 0.35);

      // accent bar on the left side
      Px.rect(ctx, x + 2, y + 3, 2, h - 6, active ? accent : '#211b40');

      // label
      const lx = b.align === 'left' ? x + 10 : x + w / 2 + 1;
      const align = b.align === 'left' ? 'left' : 'center';
      const ly = b.sub ? y + 3 : y + Math.floor((h - 7 * (b.scale || 1)) / 2);
      Font.text(ctx, b.label, lx, ly, {
        scale: b.scale || 1,
        color: active ? '#ffffff' : C.text,
        shadow: '#07060f',
        align,
      });
      if (b.sub) {
        Font.text(ctx, b.sub, lx, ly + 9, {
          scale: 1,
          color: active ? Px.mix(accent, '#ffffff', 0.3) : C.textDim,
          align,
        });
      }

      // focus arrow
      if (state.focus) {
        const bob = Math.round(Math.sin((state.time || 0) * 8) * 1);
        Font.text(ctx, '>', x - 8 + bob, y + Math.floor(h / 2) - 3, { color: accent, scale: 1 });
      }
    },

    /**
     * b: {x,y,w,h,icon,label,accent,primary}
     * state: {hover,focus,pressed,time}
     */
    iconButton(ctx, b, state) {
      state = state || {};
      const Icons = global.Icons;
      const accent = b.accent || C.accent;
      const active = state.focus || state.hover;
      const press = state.pressed ? 1 : 0;
      const x = Math.round(b.x);
      const y = Math.round(b.y + press);
      const w = b.w, h = b.h;

      if (active) {
        Px.rectA(ctx, x - 2, y - 2, w + 4, h + 4, accent, 0.14);
      }

      // body
      const top = b.primary
        ? (active ? Px.mix(accent, '#ffffff', 0.18) : Px.mix(accent, '#000000', 0.35))
        : (active ? C.ui2 : C.ui1);
      const bottom = b.primary
        ? Px.mix(accent, '#000000', active ? 0.45 : 0.62)
        : (active ? C.ui1 : '#0d1118');
      Px.rect(ctx, x, y, w, h, top);
      Px.rect(ctx, x, y + Math.floor(h / 2), w, h - Math.floor(h / 2), bottom);
      Px.rect(ctx, x, y + Math.floor(h / 2), w, 1, Px.mix(top, bottom, 0.5));

      // border
      const edge = active ? Px.mix(accent, '#ffffff', 0.25) : (b.primary ? Px.mix(accent, '#000000', 0.2) : C.uiEdge);
      Px.rect(ctx, x, y, w, 1, edge);
      Px.rect(ctx, x, y + h - 1, w, 1, active ? accent : '#05070c');
      Px.rect(ctx, x, y, 1, h, edge);
      Px.rect(ctx, x + w - 1, y, 1, h, active ? accent : '#05070c');
      // corner pixels cut
      Px.rectA(ctx, x, y, 1, 1, '#05070c', 0.0);

      const iconColor = b.primary
        ? (active ? '#ffffff' : '#fff0d0')
        : (active ? '#ffffff' : '#a9b8cf');

      if (b.icon && Icons) {
        const ix = x + Math.round((w - 12) / 2);
        const iy = b.label ? y + 3 : y + Math.round((h - 12) / 2);
        Icons.draw(ctx, b.icon, ix, iy, { main: iconColor, accent: b.primary ? '#fff6e0' : accent }, 1);
      }
      if (b.label) {
        Font.text(ctx, b.label, x + Math.round(w / 2), y + 16, {
          color: b.primary ? (active ? '#ffffff' : '#fff3dc') : (active ? '#ffffff' : C.textDim),
          align: 'center',
        });
      }
    },

    /** s: {x,y,w,label,value(0..1),display} */
    slider(ctx, s, state) {
      state = state || {};
      const active = state.focus || state.hover;
      const accent = s.accent || C.neonCyan;
      Font.text(ctx, s.label, s.x, s.y, {
        scale: 1,
        color: active ? '#ffffff' : C.textDim,
      });
      if (s.display) {
        Font.text(ctx, s.display, s.x + s.w, s.y, { scale: 1, color: active ? accent : C.text, align: 'right' });
      }

      const ty = s.y + 11;
      const tw = s.w;
      // track
      Px.rect(ctx, s.x, ty + 1, tw, 5, '#0d0a1c');
      Px.rect(ctx, s.x, ty + 1, tw, 1, '#241d45');
      Px.rect(ctx, s.x, ty + 5, tw, 1, '#241d45');
      // segments
      const segs = 10;
      for (let i = 0; i < segs; i++) {
        const sx = s.x + 2 + (i * (tw - 4)) / segs;
        const sw = (tw - 4) / segs - 1;
        const on = i / segs < s.value;
        Px.rectA(ctx, sx, ty + 2, sw, 3, on ? accent : '#2b2450', on ? 1 : 0.85);
      }
      // handle
      const hx = s.x + 2 + s.value * (tw - 4);
      Px.rect(ctx, hx - 2, ty - 1, 5, 9, active ? '#ffffff' : '#cfd4ee');
      Px.rect(ctx, hx - 1, ty, 3, 7, accent);
      if (active) Px.rectA(ctx, hx - 4, ty - 2, 9, 11, accent, 0.25);
    },

    /** t: {x,y,w,label,value(bool)} */
    toggle(ctx, t, state) {
      state = state || {};
      const active = state.focus || state.hover;
      const accent = t.accent || C.neonCyan;
      Font.text(ctx, t.label, t.x, t.y + 2, {
        scale: 1,
        color: active ? '#ffffff' : C.textDim,
      });
      const bw = 26, bh = 11;
      const bx = t.x + t.w - bw;
      const by = t.y;
      Px.rect(ctx, bx, by, bw, bh, '#0d0a1c');
      Px.rect(ctx, bx, by, bw, 1, '#241d45');
      Px.rect(ctx, bx, by + bh - 1, bw, 1, '#241d45');
      if (t.value) {
        Px.rectA(ctx, bx + 1, by + 1, bw - 2, bh - 2, accent, 0.35);
        Font.text(ctx, 'ON', bx + 4, by + 2, { color: '#ffffff' });
        Px.rect(ctx, bx + bw - 11, by + 1, 10, bh - 2, accent);
      } else {
        Font.text(ctx, 'OFF', bx + 2, by + 2, { color: C.textDim });
        Px.rect(ctx, bx + 1, by + 1, 10, bh - 2, '#3a3160');
      }
      if (active) {
        Px.frame(ctx, bx - 2, by - 2, bw + 4, bh + 4, accent);
      }
    },

    /** centered modal window */
    modalBox(ctx, x, y, w, h, title, accent) {
      const a = accent || C.neonPink;
      Px.rectA(ctx, x - 6, y - 6, w + 12, h + 12, a, 0.08);
      Px.rectA(ctx, x - 3, y - 3, w + 6, h + 6, a, 0.16);
      this.panel(ctx, x, y, w, h, { accent: a });
      // title bar inside the box
      Px.rect(ctx, x + 3, y + 2, w - 6, 14, '#0b1017');
      Px.rect(ctx, x + 3, y + 16, w - 6, 1, a);
      Px.rect(ctx, x + 3, y + 2, w - 6, 1, Px.mix(a, '#0b1017', 0.45));
      Font.text(ctx, title, x + w / 2 + 1, y + 5, { color: a, align: 'center' });
    },
  };

  global.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
