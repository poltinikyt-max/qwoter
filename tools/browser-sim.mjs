// Browser-path simulator: boots the game exactly like the page does
// (DOMContentLoaded -> Game.init -> requestAnimationFrame loop) with a fake
// <canvas> whose 2d context is our software Frame. Any exception that would
// leave the real page black shows up here.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { Frame } from './frame.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split("?")[0]);

const W = 320, H = 180;
const frame = new Frame(W, H);
// CanvasRenderingContext2D surface on top of Frame
const ctx = frame;
ctx.canvas = null;
ctx.imageSmoothingEnabled = true;
ctx.fillStyle = '#000000';
ctx.globalAlpha = 1;

const listeners = { window: {}, canvas: {} };

function makeStyle() {
  return new Proxy({}, { get: (t, k) => t[k], set: (t, k, v) => { t[k] = v; return true; } });
}

const canvasEl = {
  id: 'game',
  width: 320,
  height: 180,
  style: makeStyle(),
  classList: { add() {}, remove() {}, toggle() {} },
  getContext(type, attrs) {
    if (type !== '2d') return null;
    return ctx;
  },
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540, right: 960, bottom: 540 }; },
  addEventListener(type, fn) { (listeners.canvas[type] = listeners.canvas[type] || []).push(fn); },
  removeEventListener() {},
  setPointerCapture() {},
  releasePointerCapture() {},
};

const crtEl = { style: makeStyle(), id: 'crt' };

const bodyClassList = {
  toggle() {}, add() {}, remove() {}, contains() { return false; },
};

let rafCbs = [];
let rafId = 1;

const localStorageData = {};

const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean, Error,
  parseInt, parseFloat, isNaN, isFinite,
  performance: { now: () => sandbox.__now },
  requestAnimationFrame(fn) { rafCbs.push(fn); return rafId++; },
  cancelAnimationFrame() {},
  setInterval: (fn, ms) => 0,
  clearInterval: () => {},
  setTimeout: (fn, ms) => 0,
  clearTimeout: () => {},
  addEventListener(type, fn) { (listeners.window[type] = listeners.window[type] || []).push(fn); },
  removeEventListener() {},
  localStorage: {
    getItem(k) { return localStorageData[k] == null ? null : localStorageData[k]; },
    setItem(k, v) { localStorageData[k] = String(v); },
    removeItem(k) { delete localStorageData[k]; },
  },
  document: {
    body: { classList: bodyClassList },
    documentElement: { requestFullscreen: () => Promise.resolve() },
    fullscreenElement: null,
    getElementById(id) {
      if (id === 'game') return canvasEl;
      if (id === 'crt') return crtEl;
      return null;
    },
    addEventListener(type, fn) { (listeners.window['doc:' + type] = listeners.window['doc:' + type] || []).push(fn); },
    createElement(tag) {
      if (tag === 'canvas') {
        const f = new Frame(W, H);
        f.getContext = () => f;
        return f;
      }
      return {};
    },
  },
  innerWidth: 1280,
  innerHeight: 800,
  devicePixelRatio: 1,
  navigator: { userAgent: 'sim' },
  location: { href: 'http://localhost:8000/' },
  __now: 0,
};
sandbox.window = sandbox;
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
sandbox.close = () => {};
sandbox.AudioContext = undefined; // no audio in the sim

vm.createContext(sandbox);

const loaded = [];
for (const src of scripts) {
  try {
    vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), sandbox, { filename: src });
    loaded.push(src);
  } catch (e) {
    console.error('SCRIPT ERROR in', src, '\n', e);
    process.exit(1);
  }
}
console.log('scripts loaded:', loaded.length);

// fire DOMContentLoaded like a browser
const fire = (type, ev) => {
  const list = listeners.window[type] || [];
  list.forEach((fn) => {
    try {
      fn(ev);
    } catch (e) {
      console.error(`listener for ${type} threw:`, e);
      process.exitCode = 1;
    }
  });
};

sandbox.__now = 16;
fire('DOMContentLoaded', { type: 'DOMContentLoaded' });

// pump animation frames
let simTime = 16;
for (let i = 0; i < 120; i++) {
  sandbox.__now = simTime;
  const cbs = rafCbs;
  rafCbs = [];
  if (!cbs.length) {
    console.log('no more animation frames queued at frame', i);
    break;
  }
  cbs.forEach((fn) => {
    try {
      fn(simTime);
    } catch (e) {
      console.error('RAF callback threw:', e);
      process.exitCode = 1;
    }
  });
  simTime += 16.7;
}

// interactions
function firePointer(el, type, x, y) {
  const list = listeners.canvas[type] || [];
  list.forEach((fn) => fn({
    clientX: x, clientY: y, pointerId: 1, preventDefault() {}, type,
  }));
}
function fireKey(code) {
  const list = listeners.window.keydown || [];
  list.forEach((fn) => fn({ code, preventDefault() {}, type: 'keydown' }));
}

const p = (x, y) => ({ clientX: x * 3, clientY: y * 3 }); // canvas is displayed 3x

try {
  firePointer(canvasEl, 'pointermove', ...Object.values(p(50, 165)));
  firePointer(canvasEl, 'pointerdown', ...Object.values(p(50, 165)));
  firePointer(canvasEl, 'pointerup', ...Object.values(p(50, 165)));
  ['ArrowRight', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'Enter', 'ArrowRight', 'Enter', 'Escape'].forEach(fireKey);
  for (let i = 0; i < 60; i++) {
    sandbox.__now = simTime;
    const cbs = rafCbs;
    rafCbs = [];
    cbs.forEach((fn) => fn(simTime));
    simTime += 16.7;
  }
} catch (e) {
  console.error('interaction threw:', e);
  process.exitCode = 1;
}

// is anything actually drawn?
let colors = new Set();
for (let i = 0; i < frame.data.length; i += 3 * 31) {
  colors.add(frame.data[i] + ',' + frame.data[i + 1] + ',' + frame.data[i + 2]);
}
console.log('distinct sampled colours on canvas:', colors.size);
frame.savePNG('/tmp/browser-sim.png', 2);
console.log('screenshot: /tmp/browser-sim.png');
if (colors.size < 10) {
  console.error('CANVAS LOOKS BLANK — that is the black screen bug');
  process.exitCode = 1;
}
