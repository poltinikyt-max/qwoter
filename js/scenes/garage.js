/* ============================================================
   NEON DRAG — garage (placeholder for the next step)
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;
  const Car = global.Car;

  const W = 320, H = 180;
  const Scenes = (global.Scenes = global.Scenes || {});

  const crate = [
    '..######..',
    '.########.',
    '##.####.##',
    '##.####.##',
    '##########',
    '##.####.##',
    '##########',
    '.########.',
  ];

  Scenes.garage = {
    name: 'garage',
    t: 0,

    enter() { this.t = 0; },
    exit() {},

    key(code) {
      if (code === 'Escape' || code === 'Backspace') {
        if (global.Audio) global.Audio.sfx('back');
        global.Game.go('menu');
      }
      if (code === 'Enter' || code === 'Space') {
        if (global.Audio) global.Audio.sfx('deny');
        this.flash = 0.35;
      }
    },

    pointerDown() {
      if (global.Audio) global.Audio.sfx('deny');
      this.flash = 0.35;
    },
    pointerMove() {},
    pointerUp() {},

    update(dt) {
      this.t += dt;
      if (this.flash > 0) this.flash -= dt;
    },

    drawWall(ctx, t) {
      Px.rect(ctx, 0, 0, W, 122, '#141027');
      // corrugated panels
      for (let x = 0; x < W; x += 8) {
        Px.rectA(ctx, x, 0, 1, 122, '#1d1838', 1);
        Px.rectA(ctx, x + 1, 0, 1, 122, '#0e0b1d', 0.7);
      }
      // fluorescent tubes
      [70, 200].forEach((cx, i) => {
        const flick = i === 1 && Math.sin(t * 9) > 0.93 ? 0.2 : 1;
        Px.rect(ctx, cx, 8, 60, 3, '#dfe8ff');
        Px.rectA(ctx, cx - 4, 6, 68, 7, '#bfe9ff', 0.18 * flick);
        for (let y = 12; y < 96; y++) {
          const k = 1 - (y - 12) / 84;
          Px.rectA(ctx, cx - y * 0.28, y, 60 + y * 0.56, 1, '#8fb6ff', 0.05 * k * flick);
        }
      });
      // pegboard with wrenches
      Px.rect(ctx, 22, 50, 60, 36, '#1a1436');
      Px.frame(ctx, 22, 50, 60, 36, '#2b2455');
      for (let i = 0; i < 5; i++) {
        const wx = 29 + i * 11;
        const len = 12 + (i % 3) * 4;
        Px.rect(ctx, wx, 56, 2, len, '#8f9bc0');           // shaft
        Px.rect(ctx, wx - 1, 56 + len, 4, 3, '#6b7ba6');   // ring end
        Px.px(ctx, wx, 56 + len + 1, '#0f0b1e');
        Px.rect(ctx, wx - 1, 54, 4, 2, '#2b2455');         // hanger
      }
      Px.rect(ctx, 26, 76, 52, 3, '#2b2455');
      Px.rect(ctx, 30, 72, 9, 4, '#c0503a');   // toolbox hint
      Px.rect(ctx, 43, 73, 7, 3, '#5a8fd0');
      Px.rect(ctx, 54, 72, 11, 4, '#4a4060');

      // tire stack on the floor
      [[232, 114], [250, 110]].forEach(([x, y]) => {
        for (let i = 0; i < 3; i++) {
          Px.rect(ctx, x, y - i * 8, 16, 7, '#101018');
          Px.rect(ctx, x + 2, y - i * 8 + 1, 12, 4, '#1c1c2a');
          Px.rectA(ctx, x + 4, y - i * 8 + 2, 8, 1, '#2e2e44', 0.8);
        }
      });
      // crates
      Px.sprite(ctx, 274, 106, crate, { '#': '#3b2a1e', '.': '#5a3f2b' }, 2);
    },

    drawFloor(ctx) {
      Px.rect(ctx, 0, 122, W, 58, '#0d0a18');
      for (let y = 122; y < 180; y += 6) {
        Px.rectA(ctx, 0, y, W, 1, '#161226', 0.9);
      }
      for (let x = -80; x < W + 80; x += 22) {
        Px.line(ctx, x, 122, x + (x - 160) * 0.9, 180, '#131022');
      }
      Px.rectA(ctx, 0, 121, W, 2, '#241d45', 1);
    },

    draw(ctx) {
      const t = this.t;
      this.drawWall(ctx, t);
      this.drawFloor(ctx);

      const rumble = Math.sin(t * 22) > 0.85 ? 1 : 0;
      Car.draw(ctx, 88, 76 + rumble, { t, palette: 'silver', lights: 0.6, headlights: false });

      // "under construction" tape
      const y = 30;
      for (let x = -20; x < W; x += 8) {
        const k = ((x / 8) % 2 + 2) % 2;
        Px.rect(ctx, x + (t * 12) % 16, y, 4, 8, k < 1 ? '#ffd34e' : '#1a1436');
      }
      Px.rectA(ctx, 0, y - 1, W, 10, '#000000', 0.35);

      Font.text(ctx, 'ГАРАЖ', 160, 50, {
        scale: 2, color: '#ffffff', align: 'center', shadow: '#150a2e', outline: '#2a1b5c',
      });
      Font.text(ctx, 'МОДУЛЬ В РАЗРАБОТКЕ', 160, 70, { color: C.amber, align: 'center' });

      Px.rectA(ctx, 0, 140, W, 40, '#07051a', 0.7);
      Px.rectA(ctx, 0, 140, W, 1, '#2b2455', 1);
      Font.text(ctx, 'СКОРО: ТЮНИНГ, ЗАЕЗДЫ НА 402 М, ГАРАЖНЫЕ КОЛЛЕКЦИИ', 160, 148, {
        color: '#7a72b5', align: 'center',
      });
      Font.text(ctx, 'ESC — НАЗАД В МЕНЮ', 160, 162, { color: C.neonCyan, align: 'center' });

      if (this.flash > 0) {
        Font.text(ctx, 'ЕЩЁ НЕ ГОТОВО', 160, 104, { color: C.red, align: 'center' });
      }
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
