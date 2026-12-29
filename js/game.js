/* ============================================================
   NEON DRAG — game shell: canvas scaling, input, scene manager
   ============================================================ */
(function (global) {
  'use strict';

  const W = 320, H = 180;

  const Game = {
    W, H,
    canvas: null,
    ctx: null,
    scale: 4,
    t: 0,
    last: 0,
    scene: null,
    sceneName: '',
    settings: null,
    audio: null,
    pointer: { x: -1, y: -1, down: false },

    /** last-resort visible error instead of a silent black canvas */
    fatal(err) {
      const msg = (err && (err.message || err.reason || err)) + '';
      console.error('[NEON DRAG]', err);
      try {
        const ctx = this.ctx || (this.canvas && this.canvas.getContext('2d'));
        if (!ctx) return;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#0b0d11';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#c8503a';
        ctx.fillRect(0, 0, W, 2);
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = '#e6e9ee';
        ctx.fillText('ОШИБКА ЗАПУСКА', 8, 16);
        ctx.font = '8px monospace';
        ctx.fillStyle = '#c9a0a0';
        const lines = String(msg).match(/.{1,54}/g) || [];
        lines.slice(0, 6).forEach((l, i) => ctx.fillText(l, 8, 30 + i * 10));
        ctx.fillStyle = '#8b929e';
        ctx.fillText('обновите страницу (Ctrl+F5)', 8, 110);
      } catch (e) { /* nothing else we can do */ }
    },

    init() {
      this.settings = global.Settings.load();
      this.audio = global.Audio;
      this.audio.applySettings(this.settings);

      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.canvas.width = W;
      this.canvas.height = H;
      this.ctx.imageSmoothingEnabled = false;

      this.resize();
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => this.resize());

      this.bindInput();

      this.applySettingsToDom();
      this.go('menu');

      this.last = performance.now();
      let failed = false;
      const loop = (now) => {
        const dt = Math.min(0.05, (now - this.last) / 1000) || 0;
        this.last = now;
        this.t += dt;
        try {
          this.update(dt);
          this.render();
        } catch (e) {
          if (!failed) {
            failed = true;
            this.fatal(e);
          }
          return;
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },

    applySettingsToDom() {
      const crt = document.getElementById('crt');
      if (crt) crt.style.display = this.settings.scanlines ? 'block' : 'none';
      document.body.classList.toggle('no-crt', !this.settings.scanlines);
    },

    resize() {
      const pad = 24;
      const availW = Math.max(160, window.innerWidth - pad);
      const availH = Math.max(120, window.innerHeight - pad);
      let s = Math.min(availW / W, availH / H);
      // keep pixels square on big screens, allow a fractional fit on phones
      if (s >= 2) s = Math.floor(s * 2) / 2;
      this.scale = Math.max(0.5, s);
      this.canvas.style.width = Math.round(W * this.scale) + 'px';
      this.canvas.style.height = Math.round(H * this.scale) + 'px';
    },

    toCanvasCoords(ev) {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - r.left) / r.width) * W,
        y: ((ev.clientY - r.top) / r.height) * H,
      };
    },

    bindInput() {
      const unlock = () => {
        this.audio.unlock();
        this.audio.applySettings(this.settings);
      };

      this.canvas.addEventListener('pointermove', (ev) => {
        const p = this.toCanvasCoords(ev);
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        if (this.scene && this.scene.pointerMove) this.scene.pointerMove(p.x, p.y);
      });

      this.canvas.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        unlock();
        const p = this.toCanvasCoords(ev);
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        this.pointer.down = true;
        if (this.canvas.setPointerCapture && ev.pointerId != null) {
          try { this.canvas.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
        }
        if (this.scene && this.scene.pointerDown) this.scene.pointerDown(p.x, p.y);
      });

      const up = (ev) => {
        if (!this.pointer.down) return;
        this.pointer.down = false;
        let p = this.pointer;
        if (ev && ev.clientX != null) p = this.toCanvasCoords(ev);
        if (this.scene && this.scene.pointerUp) this.scene.pointerUp(p.x, p.y);
      };
      this.canvas.addEventListener('pointerup', up);
      this.canvas.addEventListener('pointercancel', up);

      window.addEventListener('keydown', (ev) => {
        unlock();
        const code = ev.code;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Tab'].indexOf(code) >= 0) {
          ev.preventDefault();
        }
        if (code === 'KeyM') {
          this.settings.music = this.settings.music > 0 ? 0 : 0.55;
          global.Settings.save();
          return;
        }
        if (code === 'KeyF') {
          this.toggleFullscreen();
          return;
        }
        if (this.scene && this.scene.key) this.scene.key(code, ev);
      });
    },

    toggleFullscreen() {
      const el = document.documentElement;
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    },

    go(name, params) {
      const next = global.Scenes[name];
      if (!next) {
        console.warn('unknown scene', name);
        return;
      }
      if (this.scene && this.scene.exit) this.scene.exit();
      this.scene = next;
      this.sceneName = name;
      if (next.enter) next.enter(params || {});
    },

    update(dt) {
      if (this.scene && this.scene.update) this.scene.update(dt);
    },

    render() {
      const ctx = this.ctx;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#05040c';
      ctx.fillRect(0, 0, W, H);
      if (this.scene && this.scene.draw) this.scene.draw(ctx);
      ctx.globalAlpha = 1;
    },
  };

  global.Game = Game;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.addEventListener('error', (e) => {
      if (Game.ctx && !Game.__errored) {
        Game.__errored = true;
        Game.fatal(e.message || 'unknown error');
      }
    });
    window.addEventListener('DOMContentLoaded', () => {
      try {
        Game.init();
      } catch (e) {
        Game.fatal(e);
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
