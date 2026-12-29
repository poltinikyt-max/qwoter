/* ============================================================
   NEON DRAG — settings scene
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;
  const UI = global.UI;
  const Street = global.Street;

  const W = 320, H = 180;
  const Scenes = (global.Scenes = global.Scenes || {});

  Scenes.settings = {
    name: 'settings',
    t: 0,
    focus: 1,
    from: 'menu',
    items: [],
    slab: { x: 18, y: 20, w: 284, h: 136 },

    enter(params) {
      this.t = 0;
      this.from = (params && params.from) || 'menu';
      this.focus = 1;
      this.buildItems();
    },

    buildItems() {
      const S = global.Settings;
      const d = S.data;
      this.items = [
        { type: 'header', label: 'ГЛАВНОЕ МЕНЮ' },
        {
          type: 'slider', key: 'music', label: 'МУЗЫКА',
          get: () => d.music, set: (v) => { d.music = v; },
          display: () => Math.round(d.music * 100) + '%',
        },
        {
          type: 'slider', key: 'sfx', label: 'ЗВУКИ',
          get: () => d.sfx, set: (v) => { d.sfx = v; },
          display: () => Math.round(d.sfx * 100) + '%',
        },
        {
          type: 'toggle', key: 'scanlines', label: 'CRT-РАЗВЁРТКА',
          get: () => d.scanlines,
          set: (v) => { d.scanlines = v; if (global.Game) global.Game.applySettingsToDom(); },
        },
        {
          type: 'toggle', key: 'rain', label: 'ДОЖДЬ',
          get: () => d.rain, set: (v) => { d.rain = v; },
        },
        {
          type: 'toggle', key: 'screenshake', label: 'ТРЯСКА ЭКРАНА',
          get: () => d.screenshake, set: (v) => { d.screenshake = v; },
        },
        {
          type: 'choice', key: 'speedUnits', label: 'ЕДИНИЦЫ',
          options: ['kmh', 'mph'], names: ['КМ/Ч', 'МИ/Ч'],
          get: () => d.speedUnits, set: (v) => { d.speedUnits = v; },
        },
        {
          type: 'choice', key: 'quality', label: 'ГРАФИКА',
          options: ['high', 'low'], names: ['ВЫСОКАЯ', 'НИЗКАЯ'],
          get: () => d.quality, set: (v) => { d.quality = v; },
        },
      ];
      // buttons at the end
      this.items.push({ type: 'reset', label: 'СБРОСИТЬ' });
      this.items.push({ type: 'back', label: 'НАЗАД' });
      this.focus = 1;
    },

    // ---------------- input ----------------
    moveFocus(dir) {
      let i = this.focus;
      do {
        i = (i + dir + this.items.length) % this.items.length;
      } while (this.items[i].type === 'header');
      this.focus = i;
      if (global.Audio) global.Audio.sfx('move');
    },

    adjust(dir) {
      const it = this.items[this.focus];
      if (!it) return;
      if (it.type === 'slider') {
        const v = Math.max(0, Math.min(1, it.get() + dir * 0.05));
        it.set(Math.round(v * 100) / 100);
        global.Settings.save();
        if (global.Audio) global.Audio.sfx('tick');
      } else if (it.type === 'toggle') {
        it.set(!it.get());
        global.Settings.save();
        if (global.Audio) global.Audio.sfx('toggle');
      } else if (it.type === 'choice') {
        const idx = it.options.indexOf(it.get());
        const next = it.options[(idx + dir + it.options.length) % it.options.length];
        it.set(next);
        global.Settings.save();
        if (global.Audio) global.Audio.sfx('toggle');
      }
    },

    activate() {
      const it = this.items[this.focus];
      if (!it) return;
      if (it.type === 'toggle') this.adjust(1);
      else if (it.type === 'choice') this.adjust(1);
      else if (it.type === 'reset') {
        global.Settings.reset();
        if (global.Game) global.Game.settings = global.Settings.data;
        if (global.Game) global.Game.applySettingsToDom();
        if (global.Audio) global.Audio.sfx('select');
        this.buildItems();
      } else if (it.type === 'back') {
        this.leave();
      }
    },

    leave() {
      if (global.Audio) global.Audio.sfx('back');
      if (global.Game) global.Game.go(this.from);
    },

    key(code) {
      if (code === 'ArrowUp' || code === 'KeyW') this.moveFocus(-1);
      else if (code === 'ArrowDown' || code === 'KeyS') this.moveFocus(1);
      else if (code === 'ArrowLeft' || code === 'KeyA') this.adjust(-1);
      else if (code === 'ArrowRight' || code === 'KeyD') this.adjust(1);
      else if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') this.activate();
      else if (code === 'Escape') this.leave();
    },

    pointerMove(x, y) {
      for (let i = 0; i < this.items.length; i++) {
        const r = this.rowRect(i);
        if (r && UI.hit(r, x, y) && this.focus !== i && this.items[i].type !== 'header') {
          this.focus = i;
          if (global.Audio) global.Audio.sfx('move');
          return;
        }
      }
    },

    pointerDown(x, y) {
      for (let i = 0; i < this.items.length; i++) {
        const r = this.rowRect(i);
        if (r && UI.hit(r, x, y)) {
          const it = this.items[i];
          if (it.type === 'slider') {
            this.focus = i;
            const v = Math.max(0, Math.min(1, (x - r.x - 6) / (r.w - 12)));
            it.set(Math.round(v * 100) / 100);
            global.Settings.save();
            if (global.Audio) global.Audio.sfx('tick');
          } else if (it.type !== 'header') {
            this.focus = i;
            this.activate();
          }
          return;
        }
      }
    },

    pointerUp() {},

    rowRect(i) {
      const it = this.items[i];
      if (!it || it.type === 'header') return null;
      if (it.type === 'reset' || it.type === 'back') {
        const idx = i - (this.items.length - 2);
        return { x: 178 + idx * 60, y: 140, w: 54, h: 13 };
      }
      const rowIdx = i - 1;
      return { x: this.slab.x + 8, y: 30 + rowIdx * 15, w: this.slab.w - 16, h: 12 };
    },

    update(dt) { this.t += dt; },

    // ---------------- drawing ----------------
    drawRow(ctx, it, r, focused, t) {
      const accent = it.type === 'toggle' ? C.neonGreen : C.neonCyan;
      Font.text(ctx, it.label, r.x, r.y + 2, { color: focused ? '#ffffff' : '#8a86b8' });
      if (focused) Px.rectA(ctx, r.x - 4, r.y, 2, 11, accent, 0.9);

      if (it.type === 'slider') {
        const bx = r.x + 106, bw = r.w - 106 - 30;
        const by = r.y + 2;
        Px.rect(ctx, bx, by, bw, 7, '#0d0a1c');
        Px.rectA(ctx, bx, by, bw, 1, '#241d45', 1);
        Px.rectA(ctx, bx, by + 6, bw, 1, '#241d45', 1);
        const fill = Math.round(bw * it.get());
        Px.rect(ctx, bx + 1, by + 1, Math.max(0, fill - 1), 5, accent);
        Px.rectA(ctx, bx + 1, by + 1, Math.max(0, fill - 1), 1, '#ffffff', 0.35);
        Px.rectA(ctx, bx + 1, by + 5, Math.max(0, fill - 1), 1, '#000000', 0.25);
        const hx = bx + fill;
        Px.rect(ctx, hx - 2, by - 1, 5, 9, focused ? '#ffffff' : '#cfd4ee');
        Px.rect(ctx, hx - 1, by, 3, 7, accent);
        Font.text(ctx, it.display(), r.x + r.w, r.y + 2, {
          color: focused ? '#ffffff' : '#8a86b8', align: 'right',
        });
      } else if (it.type === 'toggle') {
        const on = it.get();
        const bw2 = 26, bh2 = 11;
        const bx = r.x + r.w - bw2;
        Px.rect(ctx, bx, r.y, bw2, bh2, '#0d0a1c');
        Px.frame(ctx, bx, r.y, bw2, bh2, focused ? accent : '#241d45');
        if (on) {
          Px.rectA(ctx, bx + 1, r.y + 1, bw2 - 2, bh2 - 2, accent, 0.22);
          Font.text(ctx, 'ON', bx + 4, r.y + 2, { color: '#dffce7' });
          Px.rect(ctx, bx + bw2 - 10, r.y + 2, 8, bh2 - 4, accent);
          Px.rectA(ctx, bx + bw2 - 10, r.y + 2, 8, 1, '#ffffff', 0.5);
        } else {
          Font.text(ctx, 'OFF', bx + 12, r.y + 2, { color: '#7a869c' });
          Px.rect(ctx, bx + 2, r.y + 2, 8, bh2 - 4, '#3a4558');
          Px.rectA(ctx, bx + 2, r.y + 2, 8, 1, '#5a6880', 0.8);
        }
      } else if (it.type === 'choice') {
        const cur = it.get();
        let bx = r.x + r.w;
        for (let k = it.options.length - 1; k >= 0; k--) {
          const on = it.options[k] === cur;
          const label = it.names[k];
          const w = Font.width(label) + 10;
          bx -= w + 3;
          Px.rect(ctx, bx, r.y, w, 11, on ? Px.mix(accent, '#000000', 0.5) : '#0d0a1c');
          Px.frame(ctx, bx, r.y, w, 11, on ? accent : '#241d45');
          Font.text(ctx, label, bx + w / 2 + 1, r.y + 2, {
            color: on ? '#ffffff' : '#57518a', align: 'center',
          });
        }
      }
    },

    draw(ctx) {
      const S = global.Settings;
      const t = this.t;

      Street.draw(ctx, t, { quality: S.data.quality, rain: S.data.rain });
      Px.rectA(ctx, 0, 0, W, H, '#070517', 0.74);

      // header
      Font.text(ctx, 'НАСТРОЙКИ', 18, 6, { color: C.neonCyan });
      const tl = 18 + Font.width('НАСТРОЙКИ') + 6;
      Px.rectA(ctx, tl, 9, 306 - tl, 1, '#2b2455');
      Font.text(ctx, 'ESC — НАЗАД', 312, 6, { color: '#57518a', align: 'right' });

      const s = this.slab;
      UI.panel(ctx, s.x, s.y, s.w, s.h, { accent: C.neonCyan });

      for (let i = 0; i < this.items.length; i++) {
        const it = this.items[i];
        const r = this.rowRect(i);
        if (!r) continue;
        if (it.type === 'reset' || it.type === 'back') {
          UI.button(ctx, {
            x: r.x, y: r.y, w: r.w, h: r.h, label: it.label,
            accent: it.type === 'reset' ? C.amber : C.neonPink,
          }, { focus: this.focus === i, time: t });
        } else {
          this.drawRow(ctx, it, r, this.focus === i, t);
        }
      }

      // footer hints
      Font.text(ctx, '↑↓ ВЫБОР   ←→ ИЗМЕНИТЬ   ENTER ОК', 18, 161, { color: '#57518a' });
      Font.text(ctx, 'НАСТРОЙКИ СОХРАНЯЮТСЯ АВТОМАТИЧЕСКИ', 18, 170, { color: '#3d3663' });

      const fade = Math.max(0, 1 - this.t / 0.2);
      if (fade > 0) Px.rectA(ctx, 0, 0, W, H, '#000000', fade);
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
