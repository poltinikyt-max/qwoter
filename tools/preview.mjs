// Offline previewer: renders a game scene into a PNG so the pixel art can be
// checked without a browser.
//   node tools/preview.mjs            -> all scenes, 3x zoom, into /tmp/preview
//   node tools/preview.mjs menu 2.4   -> one scene at t=2.4s
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { Frame } from './frame.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1].split("?")[0]);

const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Object,
  Array,
  String,
  Number,
  Boolean,
  parseInt,
  parseFloat,
  isNaN,
  performance: { now: () => 0 },
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  setInterval: () => 0,
  clearInterval: () => {},
  setTimeout: () => 0,
  addEventListener: () => {},
  removeEventListener: () => {},
  localStorage: { store: {}, getItem(k) { return this.store[k] || null; }, setItem(k, v) { this.store[k] = v; } },
  document: {
    body: { classList: { toggle() {}, add() {}, remove() {} } },
    getElementById: () => null,
    addEventListener: () => {},
    fullscreenElement: null,
  },
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const src of scripts) {
  const file = path.join(root, src);
  const code = fs.readFileSync(file, 'utf8');
  try {
    vm.runInContext(code, sandbox, { filename: src });
  } catch (e) {
    console.error('FAILED loading', src, '\n', e);
    process.exit(1);
  }
}

const outDir = process.env.OUT || '/tmp/preview';
fs.mkdirSync(outDir, { recursive: true });

const argScene = process.argv[2] || null;
const argTime = process.argv[3] ? parseFloat(process.argv[3]) : 1.6;
const zoom = process.env.ZOOM ? parseInt(process.env.ZOOM, 10) : 3;

sandbox.Game.settings = sandbox.Settings.load();
sandbox.Game.audio = sandbox.Audio;

function render(sceneName, time, suffix) {
  if (sceneName !== 'menu' && sandbox.Scenes.menu) {
    const m = sandbox.Scenes.menu;
    if (!m.buttons || !m.buttons.length) m.enter();
    m.t = 3;
  }
  const scene = sandbox.Scenes[sceneName];
  if (!scene) throw new Error('no scene ' + sceneName);
  if (scene.enter) scene.enter({ from: 'menu' });
  const dt = 1 / 60;
  const steps = Math.round(time / dt);
  for (let i = 0; i < steps; i++) {
    if (scene.update) scene.update(dt);
  }
  if (process.env.FOCUS && scene.buttons) scene.focus = parseInt(process.env.FOCUS, 10);
  const f = new Frame(320, 180);
  scene.draw(f);
  let outFrame = f;
  if (process.env.CROP) {
    const [cx, cy, cw, ch] = process.env.CROP.split(',').map(Number);
    outFrame = new Frame(cw, ch);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const i = ((cy + y) * 320 + (cx + x)) * 3;
        outFrame.fillStyle = `rgb(${f.data[i]},${f.data[i + 1]},${f.data[i + 2]})`;
        outFrame.fillRect(x, y, 1, 1);
      }
    }
  }
  const file = path.join(outDir, `${sceneName}${suffix || ''}.png`);
  outFrame.savePNG(file, zoom);
  console.log('wrote', file);
}

if (argScene === 'car') {
  for (const pal of ['silver', 'navy', 'burgundy']) {
    const g = new Frame(176, 70);
    g.fillStyle = '#141033';
    g.fillRect(0, 0, 176, 70);
    sandbox.Car.draw(g, 10, 8, { t: 0.5, palette: pal, lights: 1, headlights: true });
    g.savePNG(path.join(outDir, `car-${pal}.png`), 6);
    console.log('wrote', path.join(outDir, `car-${pal}.png`));
  }
} else if (argScene) {
  render(argScene, argTime);
} else {
  render('menu', 2.4);
  render('settings', 1.0);
  render('exit', 1.0);
}

