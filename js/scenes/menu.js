/* ============================================================
   NEON DRAG — main menu (street-racing HUD + car carousel)
   ============================================================ */
(function (global) {
  'use strict';

  const Px = global.Px;
  const Font = global.Font;
  const C = Px.C;
  const UI = global.UI;
  const Icons = global.Icons;
  const Street = global.Street;
  const Car = global.Car;

  const W = 320, H = 180;

  const Scenes = (global.Scenes = global.Scenes || {});

  // the starting garage (cosmetic for now)
  const CARS = [
    { name: 'SILVERWIND', palette: 'silver', cls: 'C', power: '320', time: '13.1' },
    { name: 'VIOLETTE RS', palette: 'violet', cls: 'B', power: '480', time: '11.8' },
    { name: 'SUNSET 88', palette: 'sunset', cls: 'A', power: '610', time: '10.4' },
  ];

  Scenes.menu = {
    name: 'menu',
    t: 0,
    focus: 0,
    press: -1,
    pressTimer: 0,
    carIndex: 0,
    carShift: 0,     // slide animation on car switch
    carShiftDir: 1,
    toastText: '',
    toastTimer: 0,
    particles: [],
    player: { level: 3, xp: 0.62, cash: 12450, gold: 240 },
    buttons: [],
    arrows: [],

    enter() {
      this.t = 0;
      this.toastTimer = 0;
      this.particles.length = 0;
      this.carShift = 0;
      this.focus = 0;

      const barY = 151, bh = 25;
      this.buttons = [
        { id: 'race', icon: 'flag', label: 'ГОНКА', x: 13, y: barY, w: 76, h: bh, primary: true },
        { id: 'career', icon: 'trophy', label: 'КАРЬЕРА', x: 93, y: barY, w: 50, h: bh },
        { id: 'tuning', icon: 'wrench', label: 'ТЮНИНГ', x: 147, y: barY, w: 50, h: bh },
        { id: 'shop', icon: 'cart', label: 'МАГАЗИН', x: 201, y: barY, w: 50, h: bh },
        { id: 'settings', icon: 'gear', label: '', x: 255, y: barY, w: 24, h: bh },
        { id: 'exit', icon: 'power', label: '', x: 283, y: barY, w: 24, h: bh },
      ];
      this.arrows = [
        { id: 'prev', x: 12, y: 86, w: 14, h: 20 },
        { id: 'next', x: 294, y: 86, w: 14, h: 20 },
      ];
    },

    get car() { return CARS[this.carIndex]; },

    // ---------------- actions ----------------
    toast(text, time) {
      this.toastText = text;
      this.toastTimer = time || 2.0;
    },

    setFocus(i) {
      const n = this.buttons.length;
      const next = ((i % n) + n) % n;
      if (next !== this.focus) {
        this.focus = next;
        if (global.Audio) global.Audio.sfx('move');
      }
    },

    switchCar(dir) {
      this.carIndex = (this.carIndex + dir + CARS.length) % CARS.length;
      this.carShiftDir = dir;
      this.carShift = 1;
      if (global.Audio) global.Audio.sfx('tick');
    },

    activate(i) {
      const b = this.buttons[i];
      if (!b) return;
      this.press = i;
      this.pressTimer = 0.12;
      const g = global.Game;
      switch (b.id) {
        case 'race':
          if (global.Audio) global.Audio.sfx('start');
          this.toast('ЗАЕЗД — СЛЕДУЮЩИЙ ШАГ');
          break;
        case 'career':
          if (global.Audio) global.Audio.sfx('deny');
          this.toast('КАРЬЕРА В РАЗРАБОТКЕ');
          break;
        case 'tuning':
          if (global.Audio) global.Audio.sfx('deny');
          this.toast('ТЮНИНГ В РАЗРАБОТКЕ');
          break;
        case 'shop':
          if (global.Audio) global.Audio.sfx('deny');
          this.toast('МАГАЗИН В РАЗРАБОТКЕ');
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

    // ---------------- input ----------------
    key(code) {
      switch (code) {
        case 'ArrowLeft': case 'KeyA':
          this.setFocus(this.focus - 1); break;
        case 'ArrowRight': case 'KeyD':
          this.setFocus(this.focus + 1); break;
        case 'ArrowUp': case 'KeyW': case 'KeyQ':
          this.switchCar(-1); break;
        case 'ArrowDown': case 'KeyS': case 'KeyE':
          this.switchCar(1); break;
        case 'Enter': case 'Space': case 'NumpadEnter':
          this.activate(this.focus); break;
        case 'Escape':
          if (global.Game) global.Game.go('exit');
          break;
        default:
          break;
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
      for (let i = 0; i < this.arrows.length; i++) {
        const a = this.arrows[i];
        if (UI.hit({ x: a.x - 2, y: a.y - 4, w: a.w + 4, h: a.h + 8 }, x, y)) {
          this.switchCar(a.id === 'prev' ? -1 : 1);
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
      if (this.carShift > 0) this.carShift = Math.max(0, this.carShift - dt * 6);

      // exhaust puffs behind the tail pipe
      const carX = this.carX();
      if (Math.random() < dt * 4) {
        this.particles.push({
          x: carX + 1,
          y: Street.GROUND - 20,
          vx: -8 - Math.random() * 10,
          vy: -3 - Math.random() * 5,
          life: 0.9 + Math.random() * 0.7,
          age: 0,
          r: 1 + Math.random() * 2,
        });
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.age += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 1.4 * dt;
        if (p.age > p.life) this.particles.splice(i, 1);
      }
    },

    carX() {
      // 152 wide car, centered, shifted while switching
      const base = Math.round((W - Car.W) / 2);
      return base + Math.round(this.carShift * 14 * this.carShiftDir);
    },

    // ---------------- drawing ----------------
    drawHud(ctx) {
      const p = this.player;
      // top strip
      Px.rectA(ctx, 0, 0, W, 26, '#05070e', 0.62);
      Px.rectA(ctx, 0, 26, W, 1, '#1b2434', 0.9);

      // avatar + level
      Px.rect(ctx, 4, 4, 18, 18, '#0d1118');
      Px.frame(ctx, 4, 4, 18, 18, C.accent);
      Icons.draw(ctx, 'avatar', 7, 6, { main: '#a9b8cf', accent: '#ffcf8a' }, 1);
      Font.text(ctx, 'УР.', 26, 5, { color: C.textDim });
      Font.text(ctx, String(p.level), 26 + Font.width('УР.') + 2, 5, { color: C.accent });

      // xp bar
      const xw = 54;
      Px.rect(ctx, 26, 14, xw, 5, '#0b0f16');
      Px.rect(ctx, 26, 14, Math.round(xw * p.xp), 3, C.cyan);
      Px.rectA(ctx, 26, 14, Math.round(xw * p.xp), 1, '#ffffff', 0.35);
      Px.frame(ctx, 26, 14, xw, 5, '#243044');

      // logo
      const logo = 'NEON DRAG';
      Font.text(ctx, logo, 160, 6, { color: '#f3f7ff', align: 'center', shadow: '#0a0e16' });
      Px.rectA(ctx, 160 - Font.width(logo) / 2, 14, Font.width(logo), 1, C.accent, 0.9);

      // currencies
      const cashW = 76, goldW = 44;
      const cashX = W - 4 - goldW - 4 - cashW;
      const goldX = W - 4 - goldW;
      Px.rect(ctx, cashX, 4, cashW, 13, '#0b0f16');
      Px.frame(ctx, cashX, 4, cashW, 13, '#283447');
      Icons.draw(ctx, 'cash', cashX + 3, 6, { main: C.money }, 1);
      Font.text(ctx, p.cash.toLocaleString('ru-RU').replace(/\u00a0/g, ' '), cashX + cashW - 4, 6, {
        color: '#dff5df', align: 'right',
      });

      Px.rect(ctx, goldX, 4, goldW, 13, '#0b0f16');
      Px.frame(ctx, goldX, 4, goldW, 13, '#3a3320');
      Icons.draw(ctx, 'coin', goldX + 2, 5, { main: C.gold, second: '#8a6a14' }, 1);
      Font.text(ctx, String(p.gold), goldX + goldW - 4, 6, { color: '#ffe9a8', align: 'right' });
    },

    drawCarousel(ctx) {
      const t = this.t;
      for (let i = 0; i < this.arrows.length; i++) {
        const a = this.arrows[i];
        const hovered = UI.hit({ x: a.x - 2, y: a.y - 4, w: a.w + 4, h: a.h + 8 }, global.Game.pointer.x, global.Game.pointer.y);
        const bob = hovered ? Math.round(Math.sin(t * 10) * 1) : 0;
        Px.rectA(ctx, a.x, a.y, a.w, a.h, '#0b0f16', hovered ? 0.8 : 0.5);
        Px.frame(ctx, a.x, a.y, a.w, a.h, hovered ? C.accent : '#2b3647');
        Icons.draw(ctx, a.id === 'prev' ? 'left' : 'right', a.x + 1, a.y + 4, {
          main: hovered ? '#ffffff' : '#9fb0c8',
        }, 1);
      }
    },

    drawCarPlate(ctx) {
      const car = this.car;
      const y = 138;                       // baseline of the name
      const cw = Font.width('КЛАСС ' + car.cls) + 10;
      const nameW = Font.width(car.name);
      const total = cw + 7 + nameW;
      const x0 = Math.round(160 - total / 2);

      // class chip
      Px.rect(ctx, x0, y - 3, cw, 12, '#0a0e15');
      Px.rectA(ctx, x0 + 1, y - 2, cw - 2, 10, C.accent, 0.08);
      Px.frame(ctx, x0, y - 3, cw, 12, Px.mix(C.accent, '#000000', 0.15));
      Font.text(ctx, 'КЛАСС ' + car.cls, x0 + Math.round(cw / 2), y - 1, {
        color: C.accent, align: 'center',
      });

      // car name
      Font.text(ctx, car.name, x0 + cw + 7, y, {
        color: '#eef3fb', shadow: '#05070c',
      });
    },

    drawBar(ctx) {
      Px.rectA(ctx, 0, 150, W, 30, '#070a10', 0.94);
      Px.rectA(ctx, 0, 150, W, 1, '#1e2836', 1);
      for (let i = 0; i < this.buttons.length; i++) {
        const b = this.buttons[i];
        UI.iconButton(ctx, b, {
          focus: this.focus === i,
          pressed: this.press === i,
          time: this.t,
        });
      }

      // tooltips for the icon-only buttons so they stay discoverable
      const fb = this.buttons[this.focus];
      if (fb && !fb.label) {
        const names = { settings: 'НАСТРОЙКИ', exit: 'ВЫХОД' };
        const label = names[fb.id] || '';
        const w = Font.width(label) + 10;
        const x = fb.x + fb.w / 2 - w / 2;
        const y = fb.y - 14;
        Px.rectA(ctx, x, y, w, 13, '#0b0f16', 0.95);
        Px.frame(ctx, x, y, w, 13, C.accent);
        Font.text(ctx, label, x + w / 2, y + 3, { color: '#ffe9c4', align: 'center' });
        // little arrow
        Px.rectA(ctx, fb.x + fb.w / 2 - 1, y + 12, 3, 1, C.accent, 0.9);
      }
    },

    drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const k = 1 - p.age / p.life;
        const r = p.r * (0.6 + (1 - k) * 1.5);
        Px.rectA(ctx, p.x - r, p.y - r, r * 2, r * 2, '#c8d4e8', 0.28 * k);
      }
    },

    drawToast(ctx) {
      if (this.toastTimer <= 0) return;
      const k = Math.min(1, this.toastTimer / 0.25);
      const w = Math.min(260, Font.width(this.toastText) + 16);
      const x = 160 - w / 2;
      const y = 116;
      Px.rectA(ctx, x, y, w, 15, '#0b0f16', 0.94 * k);
      Px.frame(ctx, x, y, w, 15, C.accent);
      Font.text(ctx, this.toastText, 160, y + 4, { color: '#ffe9c4', align: 'center', alpha: k });
    },

    draw(ctx) {
      const s = global.Game ? global.Game.settings : { rain: false, quality: 'high' };
      const t = this.t;

      Street.draw(ctx, t, { quality: s.quality || 'high', rain: s.rain });

      // hero car
      const rumble = Math.sin(t * 24) > 0.8 ? 1 : 0;
      Car.draw(ctx, this.carX(), Street.GROUND - Car.GROUND_Y + rumble, {
        t,
        palette: this.car.palette,
        lights: 0.9,
        headlights: true,
      });
      this.drawParticles(ctx);

      this.drawCarousel(ctx);
      this.drawCarPlate(ctx);
      this.drawHud(ctx);
      this.drawBar(ctx);
      this.drawToast(ctx);

      // screen framing
      Px.vignette(ctx, W, H);
      const fade = Math.max(0, 1 - this.t / 0.3);
      if (fade > 0) Px.rectA(ctx, 0, 0, W, H, '#000000', fade);
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
