/* ============================================================
   NEON DRAG — quit screen (with a little CRT power-off)
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;
  const UI = global.UI;
  const City = global.City;
  const Car = global.Car;

  const W = 320, H = 180;
  const Scenes = (global.Scenes = global.Scenes || {});

  Scenes.exit = {
    name: 'exit',
    t: 0,
    phase: 'ask',
    focus: 0,
    offT: 0,
    buttons: [
      { id: 'stay', label: 'ОСТАТЬСЯ', x: 72, y: 98, w: 78, h: 16, accent: C.neonCyan },
      { id: 'quit', label: 'ВЫЙТИ', x: 166, y: 98, w: 78, h: 16, accent: C.neonPink },
    ],

    enter() {
      this.t = 0;
      this.phase = 'ask';
      this.offT = 0;
      this.focus = 0;
      // make sure the menu is alive behind the modal (e.g. after a hot reload)
      const menu = global.Scenes.menu;
      if (menu) {
        if (!menu.buttons || !menu.buttons.length) menu.enter();
        if (menu.t < 0.5) menu.t = 1;
      }
    },

    stay() {
      if (global.Audio) global.Audio.sfx('back');
      global.Game.go('menu');
    },

    quit() {
      if (global.Audio) global.Audio.sfx('shutdown');
      this.phase = 'off';
      this.offT = 0;
      try {
        // works only for windows opened by script, but worth a try
        window.close();
      } catch (e) { /* ignored */ }
    },

    key(code) {
      if (this.phase === 'ask') {
        if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD' || code === 'Tab') {
          this.focus = this.focus === 0 ? 1 : 0;
          if (global.Audio) global.Audio.sfx('move');
        } else if (code === 'Escape') {
          this.stay();
        } else if (code === 'Enter' || code === 'Space' || code === 'NumpadEnter') {
          if (this.focus === 0) this.stay();
          else this.quit();
        }
      } else if (this.phase === 'done') {
        if (code === 'Enter' || code === 'Escape' || code === 'Space') {
          global.Game.go('menu');
        }
      }
    },

    pointerMove(x, y) {
      if (this.phase !== 'ask') return;
      for (let i = 0; i < this.buttons.length; i++) {
        if (UI.hit(this.buttons[i], x, y) && this.focus !== i) {
          this.focus = i;
          if (global.Audio) global.Audio.sfx('move');
        }
      }
    },

    pointerDown(x, y) {
      if (this.phase === 'done') {
        global.Game.go('menu');
        return;
      }
      if (this.phase !== 'ask') return;
      for (let i = 0; i < this.buttons.length; i++) {
        if (UI.hit(this.buttons[i], x, y)) {
          this.focus = i;
          if (i === 0) this.stay();
          else this.quit();
          return;
        }
      }
    },

    pointerUp() {},

    update(dt) {
      this.t += dt;
      if (this.phase === 'off') {
        this.offT += dt;
        if (this.offT > 1.0) this.phase = 'done';
      }
    },

    draw(ctx) {
      const t = this.t;

      if (this.phase === 'done') {
        Px.rect(ctx, 0, 0, W, H, '#000000');
        const blink = Math.sin(t * 4) > 0;
        Font.text(ctx, 'СПАСИБО ЗА ИГРУ', 160, 70, { scale: 2, color: '#8ff4ff', align: 'center' });
        Font.text(ctx, 'NEON DRAG · ALPHA 0.1', 160, 92, { color: '#57518a', align: 'center' });
        if (blink) Px.rect(ctx, 152, 104, 16, 2, '#35e0f0');
        Font.text(ctx, 'ВКЛАДКУ МОЖНО ЗАКРЫТЬ', 160, 120, { color: '#3d3663', align: 'center' });
        Font.text(ctx, 'ENTER — ВЕРНУТЬСЯ В МЕНЮ', 160, 150, { color: '#57518a', align: 'center' });
        return;
      }

      // the menu stays behind the modal, just dimmed
      const menu = global.Scenes.menu;
      if (menu) menu.draw(ctx);
      Px.rectA(ctx, 0, 0, W, H, '#05030f', 0.66);

      if (this.phase === 'ask') {
        const w = 208, h = 86;
        const x = W / 2 - w / 2, y = 42;
        UI.modalBox(ctx, x, y, w, h, 'ВЫХОД', C.neonPink);

        Font.text(ctx, 'ЗАКОНЧИТЬ СЕАНС?', 160, 70, { color: '#ffffff', align: 'center' });
        Font.text(ctx, 'ВЕСЬ ПРОГРЕСС УЖЕ СОХРАНЁН', 160, 81, { color: '#7a72b5', align: 'center' });

        for (let i = 0; i < this.buttons.length; i++) {
          const b = this.buttons[i];
          UI.button(ctx, b, { focus: this.focus === i, time: t });
        }

        // honest note about browser tabs
        Font.text(ctx, 'В БРАУЗЕРЕ ЭКРАН ПРОСТО ПОГАСНЕТ', 160, 118, {
          color: '#605aa0', align: 'center',
        });
      } else {
        // CRT power-off
        const k = Math.min(1, this.offT / 0.72);
        const lineH = Math.max(1, Math.round(180 * (1 - k)));
        const lineW = Math.max(2, Math.round(320 * (1 - k * k)));
        Px.rect(ctx, 0, 0, W, H, '#000000');
        if (k < 0.98) {
          Px.rectA(ctx, 160 - lineW / 2, 90 - lineH / 2, lineW, lineH, '#0b0820', 1);
          Px.rectA(ctx, 160 - lineW / 2, 90 - 1, lineW, 2, '#8ff4ff', 0.9 * (1 - k));
          Px.rectA(ctx, 160 - lineW / 2, 89, lineW, 1, '#ffffff', 0.7 * (1 - k));
        }
      }
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
