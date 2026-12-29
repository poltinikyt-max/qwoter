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
    { name: 'NAVY 320', palette: 'navy', cls: 'B', power: '480', time: '11.8' },
    { name: 'BORDEAUX', palette: 'burgundy', cls: 'A', power: '610', time: '10.4' },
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
      // neutral top strip
      Px.rectA(ctx, 0, 0, W, 26, '#080a0d', 0.72);
      Px.rectA(ctx, 0, 26, W, 1, '#2a313a', 0.85);

      // avatar + level
      Px.rect(ctx, 4, 5, 17, 16, '#14181e');
      Px.frame(ctx, 4, 5, 17, 16, '#39424d');
      Icons.draw(ctx, 'avatar', 7, 7, { main: '#98a3b0' }, 1);
      Font.text(ctx, 'УР.', 25, 6, { color: C.textDim });
      Font.text(ctx, String(p.level), 25 + Font.width('УР.') + 2, 6, { color: '#d9dee5' });

      // xp
      const xw = 52;
      Px.rect(ctx, 25, 15, xw, 4, '#0b0e12');
      Px.rect(ctx, 25, 15, Math.round(xw * p.xp), 2, '#6f8b7c');
      Px.frame(ctx, 25, 15, xw, 4, '#2a313a');

      // wordmark
      Font.text(ctx, 'NEON DRAG', 160, 6, { color: '#e9edf2', align: 'center', tracking: 2 });
      Px.rectA(ctx, 160 - Font.width('NEON DRAG', { tracking: 2 }) / 2, 14, Font.width('NEON DRAG', { tracking: 2 }), 1, '#4a5563', 1);

      // currencies
      const cashW = 74, goldW = 42;
      const goldX = W - 4 - goldW;
      const cashX = goldX - 4 - cashW;
      Px.rect(ctx, cashX, 5, cashW, 13, '#10141a');
      Px.frame(ctx, cashX, 5, cashW, 13, '#2d353f');
      Icons.draw(ctx, 'cash', cashX + 3, 6, { main: '#8faa87' }, 1);
      Font.text(ctx, p.cash.toLocaleString('ru-RU').replace(/\u00a0|\u202f/g, ' '), cashX + cashW - 4, 7, {
        color: '#cfdcc9', align: 'right',
      });

      Px.rect(ctx, goldX, 5, goldW, 13, '#10141a');
      Px.frame(ctx, goldX, 5, goldW, 13, '#2d353f');
      Icons.draw(ctx, 'coin', goldX + 2, 6, { main: '#bda36d', second: '#7a6636' }, 1);
      Font.text(ctx, String(p.gold), goldX + goldW - 4, 7, { color: '#d8c9a4', align: 'right' });
    },

    drawCarousel(ctx) {
      const t = this.t;
      for (let i = 0; i < this.arrows.length; i++) {
        const a = this.arrows[i];
        const hovered = UI.hit({ x: a.x - 2, y: a.y - 4, w: a.w + 4, h: a.h + 8 }, global.Game.pointer.x, global.Game.pointer.y);
        const bob = hovered ? Math.round(Math.sin(t * 9) * 1) : 0;
        Px.rectA(ctx, a.x, a.y, a.w, a.h, '#0b0e12', hovered ? 0.75 : 0.4);
        Px.frame(ctx, a.x, a.y, a.w, a.h, hovered ? '#5a6470' : '#262d36');
        Icons.draw(ctx, a.id === 'prev' ? 'left' : 'right', a.x + 1 + bob, a.y + 4, {
          main: hovered ? '#e9edf2' : '#8b95a2',
        }, 1);
      }
    },

    drawCarPlate(ctx) {
      const car = this.car;
      const y = 139;
      const cw = Font.width('КЛ. ' + car.cls) + 10;
      const nameW = Font.width(car.name);
      const total = cw + 7 + nameW;
      const x0 = Math.round(160 - total / 2);

      Px.rectA(ctx, x0 - 6, y - 5, total + 12, 17, '#080a0d', 0.55);
      // class tag
      Px.rect(ctx, x0, y - 3, cw, 11, '#12161c');
      Px.frame(ctx, x0, y - 3, cw, 11, '#39424d');
      Font.text(ctx, 'КЛ. ' + car.cls, x0 + Math.round(cw / 2), y - 1, { color: '#adb6c1', align: 'center' });

      Font.text(ctx, car.name, x0 + cw + 7, y, { color: '#dde2e9', shadow: '#05070a' });
    },

    drawBar(ctx) {
      Px.rectA(ctx, 0, 150, W, 30, '#07090c', 0.95);
      Px.rectA(ctx, 0, 150, W, 1, '#242b33', 1);
      for (let i = 0; i < this.buttons.length; i++) {
        const b = this.buttons[i];
        UI.iconButton(ctx, b, {
          focus: this.focus === i,
          pressed: this.press === i,
          time: this.t,
        });
      }

      // quiet tooltip for the icon-only buttons
      const fb = this.buttons[this.focus];
      if (fb && !fb.label) {
        const names = { settings: 'НАСТРОЙКИ', exit: 'ВЫХОД' };
        const label = names[fb.id] || '';
        const w = Font.width(label) + 10;
        const x = fb.x + fb.w / 2 - w / 2;
        const y = fb.y - 13;
        Px.rectA(ctx, x, y, w, 12, '#0e1116', 0.95);
        Px.frame(ctx, x, y, w, 12, '#39424d');
        Font.text(ctx, label, x + w / 2, y + 3, { color: '#cfd6de', align: 'center' });
      }
    },

    drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        const k = 1 - p.age / p.life;
        const r = p.r * (0.6 + (1 - k) * 1.4);
        Px.rectA(ctx, p.x - r, p.y - r, r * 2, r * 2, '#aab4c0', 0.10 * k);
      }
    },

    drawToast(ctx) {
      if (this.toastTimer <= 0) return;
      const w = Math.min(260, Font.width(this.toastText) + 18);
      const x = 160 - w / 2;
      const y = 116;
      Px.rectA(ctx, x, y, w, 15, '#0b0e12', 0.95);
      Px.frame(ctx, x, y, w, 15, '#3d4652');
      Font.text(ctx, this.toastText, 160, y + 4, { color: '#c9d1da', align: 'center' });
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

      // photographic vignette, very light
      Px.rectA(ctx, 0, 0, W, 3, '#000000', 0.18);
      Px.rectA(ctx, 0, H - 3, W, 3, '#000000', 0.22);

      const fade = Math.max(0, 1 - this.t / 0.3);
      if (fade > 0) Px.rectA(ctx, 0, 0, W, H, '#000000', fade);
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
