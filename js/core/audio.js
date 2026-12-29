/* ============================================================
   NEON DRAG — chiptune audio engine (WebAudio, no assets)
   Music: 4-chord synthwave loop. SFX: short square/noise blips.
   ============================================================ */
(function (global) {
  'use strict';

  const NOTES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

  function freq(name) {
    // "A3", "C#5"
    const m = /^([A-G]#?)(-?\d)$/.exec(name);
    if (!m) return 440;
    const n = 12 * (parseInt(m[2], 10) + 1) + NOTES[m[1]];
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  // ---- track data -------------------------------------------------
  const BPM = 112;
  const STEP = 60 / BPM / 4; // 16th note

  // one chord per bar, 4 bars
  const CHORDS = [
    { bass: 'A1', pad: ['A3', 'C4', 'E4'], arp: ['A4', 'C5', 'E5', 'C5'] },
    { bass: 'F1', pad: ['F3', 'A3', 'C4'], arp: ['F4', 'A4', 'C5', 'A4'] },
    { bass: 'C2', pad: ['C4', 'E4', 'G4'], arp: ['C5', 'E5', 'G5', 'E5'] },
    { bass: 'G1', pad: ['G3', 'B3', 'D4'], arp: ['G4', 'B4', 'D5', 'B4'] },
  ];

  const BASS_STEPS = [0, 3, 6, 8, 11, 14];
  const KICK_STEPS = [0, 8];
  const SNARE_STEPS = [4, 12];
  const HAT_STEPS = [2, 6, 10, 14];

  const Audio = {
    ctx: null,
    master: null,
    musicBus: null,
    sfxBus: null,
    noiseBuf: null,
    ready: false,
    musicOn: false,
    step: 0,
    nextTime: 0,
    timer: null,
    settings: { music: 0.55, sfx: 0.7 },

    init() {
      if (this.ctx) return this.ctx;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch (e) {
        return null;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      this.master.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.settings.music;
      this.musicBus.connect(this.master);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.settings.sfx;
      this.sfxBus.connect(this.master);

      // shared noise buffer
      const len = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

      this.ready = true;
      return this.ctx;
    },

    unlock() {
      const ctx = this.init();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (!this.musicOn) this.startMusic();
    },

    applySettings(s) {
      this.settings.music = s.music;
      this.settings.sfx = s.sfx;
      if (this.musicBus) this.musicBus.gain.value = s.music;
      if (this.sfxBus) this.sfxBus.gain.value = s.sfx;
    },

    // ---- synth primitives ----------------------------------------
    tone(opts) {
      if (!this.ready) return;
      const ctx = this.ctx;
      const t0 = opts.when != null ? opts.when : ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = opts.type || 'square';
      osc.frequency.setValueAtTime(opts.freq, t0);
      if (opts.freqTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqTo), t0 + opts.dur);

      const vol = opts.vol == null ? 0.2 : opts.vol;
      const atk = opts.attack == null ? 0.005 : opts.attack;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);

      osc.connect(g);
      g.connect(opts.bus || this.sfxBus);
      osc.start(t0);
      osc.stop(t0 + opts.dur + 0.02);
    },

    noise(opts) {
      if (!this.ready) return;
      const ctx = this.ctx;
      const t0 = opts.when != null ? opts.when : ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const g = ctx.createGain();
      const f = ctx.createBiquadFilter();
      f.type = opts.filter || 'highpass';
      f.frequency.value = opts.cutoff || 6000;
      const vol = opts.vol == null ? 0.12 : opts.vol;
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + opts.dur);
      src.connect(f);
      f.connect(g);
      g.connect(opts.bus || this.sfxBus);
      src.start(t0);
      src.stop(t0 + opts.dur + 0.02);
    },

    // ---- sfx -----------------------------------------------------
    sfx(name) {
      if (!this.ready) return;
      const ctx = this.ctx;
      const t = ctx.currentTime;
      switch (name) {
        case 'move':
          this.tone({ freq: 520, freqTo: 700, dur: 0.05, vol: 0.12, type: 'square' });
          break;
        case 'select':
          this.tone({ freq: 660, dur: 0.06, vol: 0.16, when: t });
          this.tone({ freq: 990, dur: 0.10, vol: 0.14, when: t + 0.06 });
          break;
        case 'back':
          this.tone({ freq: 420, freqTo: 260, dur: 0.12, vol: 0.14 });
          break;
        case 'start':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.tone({ freq: f, dur: 0.14, vol: 0.15, when: t + i * 0.07 });
          });
          break;
        case 'deny':
          this.tone({ freq: 180, freqTo: 90, dur: 0.22, vol: 0.18, type: 'sawtooth' });
          break;
        case 'toggle':
          this.tone({ freq: 880, dur: 0.05, vol: 0.12, type: 'square' });
          break;
        case 'tick':
          this.noise({ dur: 0.03, vol: 0.05, cutoff: 9000 });
          break;
        case 'shutdown':
          this.tone({ freq: 440, freqTo: 55, dur: 0.9, vol: 0.16, type: 'square' });
          break;
        default:
          break;
      }
    },

    // ---- music sequencer -----------------------------------------
    startMusic() {
      if (!this.ready || this.musicOn) return;
      this.musicOn = true;
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.1;
      this.timer = setInterval(() => this.schedule(), 25);
    },

    stopMusic() {
      this.musicOn = false;
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    },

    schedule() {
      if (!this.ready || !this.musicOn) return;
      const ctx = this.ctx;
      const horizon = ctx.currentTime + 0.15;
      while (this.nextTime < horizon) {
        this.playStep(this.step, this.nextTime);
        this.step = (this.step + 1) % 64; // 4 bars x 16 steps
        this.nextTime += STEP;
      }
    },

    playStep(step, when) {
      const bar = Math.floor(step / 16) % 4;
      const s = step % 16;
      const chord = CHORDS[bar];

      // drums
      if (KICK_STEPS.indexOf(s) >= 0) {
        this.tone({ freq: 120, freqTo: 45, dur: 0.16, vol: 0.32, type: 'sine', when, bus: this.musicBus });
      }
      if (SNARE_STEPS.indexOf(s) >= 0) {
        this.noise({ dur: 0.12, vol: 0.09, cutoff: 2200, filter: 'bandpass', when, bus: this.musicBus });
      }
      if (HAT_STEPS.indexOf(s) >= 0) {
        this.noise({ dur: 0.035, vol: 0.035, cutoff: 8000, when, bus: this.musicBus });
      }

      // bass
      if (BASS_STEPS.indexOf(s) >= 0) {
        this.tone({
          freq: freq(chord.bass), dur: 0.16, vol: 0.16,
          type: 'square', when, bus: this.musicBus,
        });
      }

      // arpeggio (every 2nd 16th)
      if (s % 2 === 0) {
        const idx = (s / 2) % chord.arp.length;
        this.tone({
          freq: freq(chord.arp[idx]), dur: 0.1, vol: 0.055,
          type: 'square', when, bus: this.musicBus,
        });
      }

      // pad on bar start
      if (s === 0) {
        chord.pad.forEach((n) => {
          this.tone({
            freq: freq(n), dur: STEP * 15, vol: 0.028,
            type: 'triangle', attack: 0.25, when, bus: this.musicBus,
          });
        });
      }
    },
  };

  global.Audio = Audio;
})(typeof window !== 'undefined' ? window : globalThis);
