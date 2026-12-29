// Minimal software framebuffer with a CanvasRenderingContext2D-compatible
// subset (fillStyle / globalAlpha / fillRect), used to preview pixel art in Node
// and export PNGs without any dependencies.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function parseColor(css) {
  if (typeof css !== 'string') return [255, 0, 255];
  let s = css.trim();
  if (s[0] === '#') {
    s = s.slice(1);
    if (s.length === 3) s = s.split('').map((c) => c + c).join('');
    const n = parseInt(s, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',').map((v) => parseFloat(v));
    return [p[0] | 0, p[1] | 0, p[2] | 0];
  }
  return [255, 0, 255];
}

export class Frame {
  constructor(w, h) {
    this.width = w;
    this.height = h;
    this.data = new Uint8Array(w * h * 3);
    this.fillStyle = '#000000';
    this.globalAlpha = 1;
  }

  fillRect(x, y, w, h) {
    const a = this.globalAlpha;
    const [r, g, b] = parseColor(this.fillStyle);
    let x0 = Math.round(x), y0 = Math.round(y);
    let x1 = Math.round(x + w), y1 = Math.round(y + h);
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    x0 = Math.max(0, x0); y0 = Math.max(0, y0);
    x1 = Math.min(this.width, x1); y1 = Math.min(this.height, y1);
    for (let yy = y0; yy < y1; yy++) {
      let i = (yy * this.width + x0) * 3;
      for (let xx = x0; xx < x1; xx++) {
        if (a >= 1) {
          this.data[i] = r; this.data[i + 1] = g; this.data[i + 2] = b;
        } else {
          this.data[i] = this.data[i] + (r - this.data[i]) * a;
          this.data[i + 1] = this.data[i + 1] + (g - this.data[i + 1]) * a;
          this.data[i + 2] = this.data[i + 2] + (b - this.data[i + 2]) * a;
        }
        i += 3;
      }
    }
  }

  // no-ops so shared code can call them safely
  save() {}
  restore() {}
  translate() {}
  scale() {}
  clearRect(x, y, w, h) {
    const old = this.fillStyle;
    this.fillStyle = '#000000';
    this.fillRect(x, y, w, h);
    this.fillStyle = old;
  }

  toPNG() {
    const { width: w, height: h, data } = this;
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y++) {
      raw[y * (w * 3 + 1)] = 0;
      for (let x = 0; x < w * 3; x++) {
        raw[y * (w * 3 + 1) + 1 + x] = data[y * w * 3 + x];
      }
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0);
    ihdr.writeUInt32BE(h, 4);
    ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }

  savePNG(path, zoom = 1) {
    let out = this;
    if (zoom > 1) {
      out = new Frame(this.width * zoom, this.height * zoom);
      for (let y = 0; y < this.height; y++) {
        for (let x = 0; x < this.width; x++) {
          const i = (y * this.width + x) * 3;
          out.fillStyle = `rgb(${this.data[i]},${this.data[i + 1]},${this.data[i + 2]})`;
          out.fillRect(x * zoom, y * zoom, zoom, zoom);
        }
      }
    }
    writeFileSync(path, out.toPNG());
  }
}
