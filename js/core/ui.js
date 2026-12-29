/* ============================================================
   NEON DRAG — flat, restrained UI widgets.
   Thin 1px frames, dark greys, one muted amber accent.
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;

  const UI = {
    hit(r, x, y) {
      return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    },

    /** flat panel with an optional header strip */
    panel(ctx, x, y, w, h, opts) {
      opts = opts || {};
      Px.rect(ctx, x, y, w, h, opts.fill || C.ui1);
      Px.frame(ctx, x, y, w, h, opts.edge || C.uiEdge);
      if (opts.title) {
        Px.rect(ctx, x + 1, y + 1, w - 2, 11, opts.header || '#101318');
        Px.rectA(ctx, x + 1, y + 12, w - 2, 1, opts.edge || C.uiEdge, 1);
        Font.text(ctx, opts.title, x + 6, y + 3, { color: opts.titleColor || C.textDim });
      }
    },

    /**
     * flat text button
     * b: {x,y,w,h,label,sub,align}
     */
    button(ctx, b, state) {
      state = state || {};
      const active = state.focus || state.hover;
      const x = Math.round(b.x);
      const y = Math.round(b.y + (state.pressed ? 1 : 0));
      const w = b.w, h = b.h;

      Px.rect(ctx, x, y, w, h, active ? C.ui2 : C.ui1);
      Px.frame(ctx, x, y, w, h, active ? C.textDim : C.uiEdge);
      if (active) Px.rect(ctx, x, y, 2, h, C.accent);

      const lx = b.align === 'left' ? x + 8 : x + Math.round(w / 2);
      const align = b.align === 'left' ? 'left' : 'center';
      const ly = b.sub ? y + 3 : y + Math.round((h - 7) / 2);
      Font.text(ctx, b.label, lx, ly, {
        color: active ? '#ffffff' : C.text,
        align,
      });
      if (b.sub) {
        Font.text(ctx, b.sub, lx, ly + 9, { color: C.textDim, align });
      }
    },

    /**
     * flat icon button for the bottom bar
     * b: {x,y,w,h,icon,label,primary}
     */
    iconButton(ctx, b, state) {
      state = state || {};
      const Icons = global.Icons;
      const active = state.focus || state.hover;
      const x = Math.round(b.x);
      const y = Math.round(b.y + (state.pressed ? 1 : 0));
      const w = b.w, h = b.h;

      // body
      Px.rect(ctx, x, y, w, h, active ? '#22272f' : (b.primary ? '#1b2027' : C.ui1));
      // vertical sheen (very subtle)
      Px.rectA(ctx, x + 1, y + 1, w - 2, Math.floor(h / 2), '#ffffff', 0.02);
      // frame
      Px.frame(ctx, x, y, w, h, active ? C.textDim : (b.primary ? '#3a424d' : C.uiEdge));
      // accent underline: the only colour cue
      if (active) Px.rect(ctx, x + 1, y + h - 2, w - 2, 1, C.accent);
      else if (b.primary) Px.rect(ctx, x + 1, y + h - 2, w - 2, 1, C.accentDark);

      const iconColor = active ? '#f0f3f7' : (b.primary ? '#c3cad3' : '#9aa3ae');
      if (b.icon && Icons) {
        const ix = x + Math.round((w - 12) / 2);
        const iy = b.label ? y + 3 : y + Math.round((h - 12) / 2);
        Icons.draw(ctx, b.icon, ix, iy, { main: iconColor, accent: active ? C.accent : '#6b7480' }, 1);
      }
      if (b.label) {
        Font.text(ctx, b.label, x + Math.round(w / 2), y + 16, {
          color: active ? '#eef2f7' : C.textDim,
          align: 'center',
        });
      }
    },

    /** s: {x,y,w,label,value(0..1),display} */
    slider(ctx, s, state) {
      state = state || {};
      const active = state.focus || state.hover;
      Font.text(ctx, s.label, s.x, s.y, { color: active ? '#eef2f7' : C.textDim });

      const ty = s.y + 11;
      const tw = s.w;
      Px.rect(ctx, s.x, ty, tw, 5, '#0b0e12');
      Px.frame(ctx, s.x, ty, tw, 5, C.uiEdge);
      const fill = Math.round((tw - 2) * s.value);
      Px.rect(ctx, s.x + 1, ty + 1, fill, 3, active ? C.accent : '#7c6a4f');
      // handle
      const hx = s.x + 1 + fill;
      Px.rect(ctx, hx - 1, ty - 2, 3, 9, active ? '#eef2f7' : '#b6bec8');
      Px.rect(ctx, hx, ty - 1, 1, 7, '#2a3038');
    },

    /** t: {x,y,w,label,value(bool)} */
    toggle(ctx, t, state) {
      state = state || {};
      const active = state.focus || state.hover;
      Font.text(ctx, t.label, t.x, t.y + 2, { color: active ? '#eef2f7' : C.textDim });

      const bw = 22, bh = 10;
      const bx = t.x + t.w - bw;
      const by = t.y;
      Px.rect(ctx, bx, by, bw, bh, '#0b0e12');
      Px.frame(ctx, bx, by, bw, bh, active ? C.textDim : C.uiEdge);
      if (t.value) {
        Font.text(ctx, 'ВКЛ', bx + 13, by + 2, { color: '#c8d3bd' });
        Px.rect(ctx, bx + 2, by + 2, 9, bh - 4, C.green);
      } else {
        Font.text(ctx, 'ВЫКЛ', bx + 13, by + 2, { color: C.textDim });
        Px.rect(ctx, bx + bw - 11, by + 2, 9, bh - 4, '#39404a');
      }
    },

    /** modal window with a header row */
    modalBox(ctx, x, y, w, h, title, accent) {
      const a = accent || C.accent;
      // soft drop shadow instead of a glow
      Px.rectA(ctx, x + 2, y + 2, w, h, '#000000', 0.45);
      this.panel(ctx, x, y, w, h, { fill: '#0e1116', edge: '#3a424d' });
      Px.rect(ctx, x + 1, y + 1, w - 2, 14, '#14181e');
      Px.rectA(ctx, x + 1, y + 15, w - 2, 1, '#3a424d', 1);
      Px.rect(ctx, x + 1, y + 1, w - 2, 1, Px.mix(a, '#14181e', 0.55));
      Font.text(ctx, title, x + w / 2 + 1, y + 4, { color: '#e8ecf1', align: 'center' });
    },
  };

  global.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
