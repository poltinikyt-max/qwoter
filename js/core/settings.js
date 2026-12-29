/* ============================================================
   NEON DRAG — settings (persisted in localStorage)
   ============================================================ */
(function (global) {
  'use strict';

  const KEY = 'neondrag.settings.v2';

  const DEFAULTS = {
    music: 0.55,      // 0..1
    sfx: 0.7,         // 0..1
    scanlines: false, // CRT overlay
    rain: false,      // weather on the menu
    screenshake: true,
    speedUnits: 'kmh', // 'kmh' | 'mph'
    quality: 'high',   // 'high' | 'low'  (glow / particles)
  };

  const Settings = {
    data: Object.assign({}, DEFAULTS),

    load() {
      try {
        const raw = global.localStorage && global.localStorage.getItem(KEY);
        if (raw) Object.assign(this.data, JSON.parse(raw));
      } catch (e) { /* ignore broken storage */ }
      return this.data;
    },

    save() {
      try {
        if (global.localStorage) global.localStorage.setItem(KEY, JSON.stringify(this.data));
      } catch (e) { /* ignore */ }
      if (global.Game && global.Game.audio) global.Game.audio.applySettings(this.data);
    },

    reset() {
      Object.assign(this.data, DEFAULTS);
      this.save();
    },

    get(k) { return this.data[k]; },

    set(k, v) {
      this.data[k] = v;
    },
  };

  global.Settings = Settings;
})(typeof window !== 'undefined' ? window : globalThis);
