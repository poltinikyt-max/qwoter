// Headless smoke test: boots every scene, simulates input and renders frames.
// Catches runtime errors that would break the browser build.
//   node tools/smoke.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { Frame } from './frame.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);

const sandbox = {
  console, Math, Date, JSON, Object, Array, String, Number, Boolean,
  parseInt, parseFloat, isNaN,
  performance: { now: () => 0 },
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  setInterval: () => 0,
  clearInterval: () => {},
  setTimeout: () => 0,
  addEventListener: () => {},
  removeEventListener: () => {},
  localStorage: {
    store: {},
    getItem(k) { return this.store[k] == null ? null : this.store[k]; },
    setItem(k, v) { this.store[k] = String(v); },
  },
  document: {
    body: { classList: { toggle() {}, add() {}, remove() {} } },
    getElementById: () => null,
    addEventListener: () => {},
    fullscreenElement: null,
    exitFullscreen: () => Promise.resolve(),
    documentElement: { requestFullscreen: () => Promise.resolve() },
  },
  window: null,
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.window.close = () => { sandbox.__closed = true; };
vm.createContext(sandbox);

for (const src of scripts) {
  vm.runInContext(fs.readFileSync(path.join(root, src), 'utf8'), sandbox, { filename: src });
}

const { Game, Settings, Audio, Scenes } = sandbox;
Game.settings = Settings.load();
Game.audio = Audio;

const errors = [];
const frame = new Frame(320, 180);

function drawOnce(label) {
  try {
    frame.globalAlpha = 1;
    frame.fillStyle = '#05040c';
    frame.fillRect(0, 0, 320, 180);
    Game.scene.draw(frame);
    // sanity: the frame should not be a single flat color
    let uniq = new Set();
    for (let i = 0; i < frame.data.length; i += 3 * 97) {
      uniq.add(frame.data[i] + ',' + frame.data[i + 1] + ',' + frame.data[i + 2]);
    }
    if (uniq.size < 4) errors.push(`${label}: frame looks blank (${uniq.size} colors)`);
  } catch (e) {
    errors.push(`${label}: draw failed -> ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
  }
}

function tick(seconds, label) {
  const dt = 1 / 60;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    try {
      Game.update(dt);
    } catch (e) {
      errors.push(`${label}: update failed -> ${e.message}`);
      return;
    }
  }
}

function key(code, label) {
  try {
    Game.scene.key(code);
  } catch (e) {
    errors.push(`${label}: key(${code}) failed -> ${e.message}`);
  }
}

function pointer(type, x, y, label) {
  try {
    const fn = Game.scene['pointer' + type];
    if (fn) fn.call(Game.scene, x, y);
  } catch (e) {
    errors.push(`${label}: pointer${type} failed -> ${e.message}`);
  }
}

function step(label, seconds = 0.5) {
  tick(seconds, label);
  drawOnce(label);
  console.log('ok  ', label, '->', Game.sceneName);
}

// --- menu ---------------------------------------------------------
Game.go('menu');
step('menu boot', 1.0);
key('ArrowDown', 'menu');
key('ArrowDown', 'menu');
key('ArrowUp', 'menu');
pointer('Move', 60, 96, 'menu');
pointer('Move', 60, 116, 'menu');
step('menu navigate', 0.6);
// hover every button
[96, 116, 136].forEach((y, i) => pointer('Move', 60, y, 'menu hover ' + i));
step('menu hover', 0.5);

// play -> garage
Game.scene.focus = 0;
key('Enter', 'menu play');
step('garage', 0.8);
key('Escape', 'garage');
step('back to menu', 0.4);

// settings
Game.scene.focus = 1;
key('Enter', 'menu settings');
step('settings', 0.5);
for (const code of ['ArrowDown', 'ArrowRight', 'ArrowRight', 'Enter', 'ArrowDown', 'ArrowLeft', 'ArrowDown', 'Enter']) {
  key(code, 'settings adjust');
  step('settings adjust ' + code, 0.05);
}
step('settings after adjust', 0.4);
// toggle CRT off and back on
Settings.data.scanlines = false;
Settings.save();
step('settings crt off', 0.1);
Settings.data.scanlines = true;
Settings.save();
key('Escape', 'settings back');
step('menu again', 0.4);

// quit flow
Game.scene.focus = 2;
key('Enter', 'menu exit');
step('exit ask', 0.5);
key('ArrowRight', 'exit');
step('exit focus quit', 0.3);
key('ArrowLeft', 'exit');
key('Escape', 'exit cancel');
step('menu after cancel', 0.3);

Game.scene.focus = 2;
key('Enter', 'menu exit 2');
step('exit ask 2', 0.2);
Game.scene.focus = 1;
key('Enter', 'exit confirm');
step('power off', 1.5);
step('thanks screen', 1.0);
key('Enter', 'thanks -> menu');
step('menu from thanks', 0.5);

// mouse-only path: click ИГРАТЬ
pointer('Down', 60, 96, 'menu click play');
step('garage via click', 0.6);
pointer('Down', 160, 90, 'garage click');
step('garage deny', 0.4);
key('Escape', 'garage esc');

// long run stability
step('menu long run', 8);

// settings persistence
const saved = JSON.parse(sandbox.localStorage.store['neondrag.settings.v1'] || '{}');
console.log('\nsaved settings:', saved);
console.log('audio ready:', Audio.ready, '| closed:', !!sandbox.__closed);

if (errors.length) {
  console.error('\nFAILURES:');
  errors.forEach((e) => console.error(' -', e));
  process.exit(1);
}
console.log('\nall scenes rendered without errors');
