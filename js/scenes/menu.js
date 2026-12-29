/* ============================================================
   NEON DRAG — main menu scene
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;
  const City = global.City;
  const Car = global.Car;
  const UI = global.UI;

  const W = 320, H = 180;

  const Scenes = (global.Scenes = global.Scenes || {});

  Scenes.menu = {
    name: 'menu',
    t: 0,
    focus: 0,
    press: -1,
    pressTimer: 0,
    toastText: '',
    toastTimer: 0,
    particles: [],
    carX: 152,
    carY: 0,
    buttons: [],

    enter() {
      this.t = 0;
      this.toastTimer = 0;
      this.particles.length = 0;
      this.carY = City.GROUND - Car.GROUND_Y;
      this.buttons = [
        { id: 'play', label: 'ИГРАТЬ', x: 18, y: 92, w: 112, h: 16, accent: C.neonCyan },
        { id: 'settings', label: 'НАСТРОЙКИ', x: 18, y: 112, w: 112, h: 16, accent: C.neonPink },
        { id: 'exit', label: 'ВЫХОД', x: 18, y: 132, w: 112, h: 16, accent: C.amber },
      ];
    },

    setFocus(i) {
      const n = this.buttons.length;
      const next = ((i % n) + n) % n;
      if (next !== this.focus) {
        this.focus = next;
        if (global.Audio) global.Audio.sfx('move');
      }
    },

    activate(i) {
      const b = this.buttons[i];
      if (!b) return;
      this.press = i;
      this.pressTimer = 0.12;
      const g = global.Game;
      switch (b.id) {
        case 'play':
          if (global.Audio) global.Audio.sfx('start');
          g.go('garage');
          break;
        case 'settings':
          if (global.Audio) global.Audio.sfx('select');
          g.go('settings', { from: 'menu' });
          break;
        case 'exit':
          if (global.Audio) global.Audio.sfx('back');
          g.go('exit');
          break;
        default:
          break;
      }
    },

    toast(text, time) {
      this.toastText = text;
      this.toastTimer = time || 2.2;
    },

    key(code) {
      if (code === 'ArrowUp' || code === 'KeyW') this.setFocus(this.focus - 1);
      else if (code === 'ArrowDown' || code === 'KeyS') this.setFocus(this.focus + 1);
      else if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') this.activate(this.focus);
      else if (code === 'Escape') {
        if (global.Game) global.Game.go('exit');
      }
    },

    pointerMove(x, y) {
      for (let i = 0; i < this.buttons.length; i++) {
        if (UI.hit(this.buttons[i], x, y) && this.focus !== i) {
          this.focus = i;
          if (global.Audio) global.Audio.sfx('move');
          return;
        }
      }
    },

    pointerDown(x, y) {
      for (let i = 0; i < this.buttons.length; i++) {
        if (UI.hit(this.buttons[i], x, y)) {
          this.focus = i;
          this.activate(i);
          return;
        }
      }
    },

    pointerUp() {},

    update(dt) {
      this.t += dt;
      if (this.toastTimer > 0) this.toastTimer -= dt;
      if (this.pressTimer > 0) {
        this.pressTimer -= dt;
        if (this.pressTimer <= 0) this.press = -1;
      }

      // exhaust puffs from the tail pipe
      if (Math.random() < dt * 5) {
        this.particles.push({
          x: this.carX + 1,
          y: this.carY + 31,
          vx: -8 - Math.random() * 10,
          vy: -4 - Math.random() * 6,
          life: 0.9 + Math.random() * 0.8,
          age: 0,
          r: 1 + Math.random() * 2,
        });
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 1.5 * dt;
        if (p.age > p.life) this.particles.splice(i, 1);
      }
    },

    // ---------------- drawing ----------------
    drawTitle(ctx) {
      const t = this.t;
      const cx = 160;
      const y = 12;

      // neon glow halo
      const pulse = 0.6 + 0.4 * Math.sin(t * 1.7);
      Px.rectA(ctx, 26, y - 6, 268, 34, C.neonPurple, 0.05 * pulse);
      Px.rectA(ctx, 40, y - 3, 240, 28, C.neonPink, 0.05 * pulse);

      const w1 = Font.width('NEON', { scale: 3 });
      const w2 = Font.width('DRAG', { scale: 3 });
      const gap = Font.width(' ', { scale: 3 });
      const total = w1 + gap + w2;
      const left = Math.round(cx - total / 2);

      const glowPass = (label, x, color, a) => {
        Font.text(ctx, label, x - 3, y, { scale: 3, color, alpha: a * 0.5 });
        Font.text(ctx, label, x + 3, y, { scale: 3, color, alpha: a * 0.5 });
        Font.text(ctx, label, x, y - 3, { scale: 3, color, alpha: a * 0.5 });
        Font.text(ctx, label, x, y + 3, { scale: 3, color, alpha: a * 0.5 });
      };

      glowPass('NEON', left, C.neonCyan, 0.35 * pulse);
      glowPass('DRAG', left + w1 + gap, C.neonPink, 0.35 * pulse);

      // drop shadow then solid letters
      Font.text(ctx, 'NEON', left + 1, y + 2, { scale: 3, color: '#150a2e' });
      Font.text(ctx, 'DRAG', left + w1 + gap + 1, y + 2, { scale: 3, color: '#150a2e' });
      Font.text(ctx, 'NEON', left, y, { scale: 3, color: '#8ff4ff' });
      Font.text(ctx, 'DRAG', left + w1 + gap, y, { scale: 3, color: '#ff7ab5' });

      // underline: pixel gradient bar
      const barY = y + 24;
      for (let i = 0; i < total; i++) {
        const k = i / total;
        const col = Px.mix(C.neonCyan, C.neonPink, k);
        const a = 0.55 + 0.35 * Math.sin(t * 3 + i * 0.15);
        Px.pxA(ctx, left + i, barY, col, a);
      }
      Px.rectA(ctx, left + 2, barY + 1, total - 4, 2, C.neonPurple, 0.18);

      // subtitle
      Font.text(ctx, 'ПИКСЕЛЬНЫЙ ДРАГ-РЕЙСИНГ', cx, y + 28, {
        scale: 1, color: '#b9b3e8', align: 'center',
      });
    },

    drawProfileChip(ctx) {
      const w = 74, x = 320 - w - 6, y = 6;
      Px.rectA(ctx, x, y, w, 13, '#0b0820', 0.65);
      Px.frame(ctx, x, y, w, 13, '#332a5e');
      Px.pxA(ctx, x + 5, y + 5, C.neonGreen, 0.9);
      Px.pxA(ctx, x + 6, y + 4, C.neonGreen, 0.5);
      Font.text(ctx, 'ГАРАЖ', x + 11, y + 3, { color: C.textDim });
      Font.text(ctx, '01', x + w - 6, y + 3, { color: C.neonCyan, align: 'right' });
    },

    drawButtons(ctx) {
      const t = this.t;
      const sx = 12, sy = 76, sw = 128, sh = 78;
      // translucent slab behind the buttons
      Px.rectA(ctx, sx, sy, sw, sh, '#0a0720', 0.74);
      Px.rectA(ctx, sx, sy, sw, 1, C.uiEdge, 0.5);
      Px.rectA(ctx, sx, sy + sh - 1, sw, 1, C.uiEdge, 0.3);
      Px.rectA(ctx, sx, sy, 1, sh, C.uiEdge, 0.3);
      Px.rectA(ctx, sx + sw - 1, sy, 1, sh, C.uiEdge, 0.3);

      // menu label + separator
      const label = 'ГЛАВНОЕ МЕНЮ';
      Font.text(ctx, label, sx + 6, sy + 6, { color: '#9b92d8' });
      const lw = Font.width(label);
      Px.rectA(ctx, sx + 6 + lw + 4, sy + 9, sw - lw - 20, 1, '#3a3168', 1);

      for (let i = 0; i < this.buttons.length; i++) {
        const b = this.buttons[i];
        const delay = 0.06 * i;
        const k = Math.max(0, Math.min(1, (t - 0.25 - delay) / 0.25));
        const off = Math.round((1 - k) * 10);
        const bb = { x: b.x + off, y: b.y, w: b.w, h: b.h, label: b.label, accent: b.accent };
        UI.button(ctx, bb, {
          focus: this.focus === i,
          hover: false,
          pressed: this.press === i,
          time: t,
        });
        if (k < 1) {
          Px.rectA(ctx, bb.x - 1, bb.y - 1, bb.w + 2, bb.h + 2, '#07061a', 1 - k);
        }
      }
    },

    drawBottomBar(ctx) {
      Px.rectA(ctx, 0, 160, 320, 20, '#07051a', 0.72);
      Px.rectA(ctx, 0, 160, 320, 1, '#2b2455', 1);

      const hint1 = '↑↓ ВЫБОР';
      const hint2 = 'ENTER — ОК';
      const hint3 = 'ESC — ВЫХОД';
      Font.text(ctx, hint1, 8, 164, { color: '#66609c' });
      Font.text(ctx, hint2, 8 + Font.width(hint1) + 10, 164, { color: '#66609c' });
      Font.text(ctx, hint3, 8 + Font.width(hint1) + Font.width(hint2) + 20, 164, { color: '#66609c' });

      Font.text(ctx, 'ALPHA 0.1', 312, 164, { color: '#403a70', align: 'right' });

      const snd = !!(global.Game && global.Game.audio && global.Game.audio.musicOn);
      const label = snd ? '♪ ВКЛ' : '♪ ВЫКЛ';
      Font.text(ctx, label, 312, 172, { color: snd ? C.neonGreen : '#403a70', align: 'right' });
      Font.text(ctx, 'M — МУЗЫКА', 8, 172, { color: '#403a70' });
    },

    drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const k = 1 - p.age / p.life;
        const a = 0.35 * k;
        const r = p.r * (0.6 + (1 - k) * 1.6);
        Px.rectA(ctx, p.x - r, p.y - r, r * 2, r * 2, '#c9c4ff', a);
      }
    },

    drawToast(ctx) {
      if (this.toastTimer <= 0) return;
      const k = Math.min(1, this.toastTimer / 0.25);
      const w = Math.min(240, Font.width(this.toastText) + 16);
      const x = 160 - w / 2;
      const y = 56;
      Px.rectA(ctx, x, y, w, 15, '#0b0820', 0.9 * k);
      UI.frame(ctx, x, y, w, 15, '#7b4dff');
      Font.text(ctx, this.toastText, 160, y + 4, { color: '#d9d3ff', align: 'center', alpha: k });
    },

    draw(ctx) {
      const s = global.Game ? global.Game.settings : { rain: true, quality: 'high', scanlines: true };
      const t = this.t;

      City.draw(ctx, t, { quality: s.quality || 'high' });

      // garage slab under the car
      Px.rectA(ctx, 140, City.GROUND - 2, 180, 4, '#0e0b1c', 0.7);

      // car (idle bob = whole-pixel engine rattle)
      const rumble = Math.sin(t * 26) > 0.7 ? 1 : 0;
      Car.draw(ctx, this.carX, this.carY + rumble, {
        t,
        palette: 'silver',
        lights: 1,
        headlights: true,
        angleRear: 0,
        angleFront: 0,
      });

      this.drawParticles(ctx);

      if (s.rain !== false) City.rain(ctx, t, s.quality || 'high');

      this.drawTitle(ctx);
      this.drawProfileChip(ctx);
      this.drawButtons(ctx);
      this.drawBottomBar(ctx);
      this.drawToast(ctx);

      // entrance fade
      const fade = Math.max(0, 1 - this.t / 0.35);
      if (fade > 0) Px.rectA(ctx, 0, 0, 320, 180, '#000000', fade);
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
