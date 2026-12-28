// 도트 그리기 도구
const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => (v + .5) / 16);
const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const cache = new Map();
const pack = h => { if (typeof h === 'number') return h; let v = cache.get(h); if (v === undefined) { const [r, g, b] = rgb(h); v = (255 << 24 | b << 16 | g << 8 | r) >>> 0; cache.set(h, v); } return v; };
const mixP = (a, b, t) => { const f = s => { const p = a >>> s & 255, q = b >>> s & 255; return Math.round(p + (q - p) * t) << s; }; return (0xff000000 | f(16) | f(8) | f(0)) >>> 0; };
function hash(x, y, s = 0) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647 - 5) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
function noise(x, y, s = 0) { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(X, Y, s) * (1 - u) + hash(X + 1, Y, s) * u) * (1 - v) + (hash(X, Y + 1, s) * (1 - u) + hash(X + 1, Y + 1, s) * u) * v; }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pick = (ramp, v, x, y, soft = .6) => ramp[clamp(Math.floor(v * ramp.length + (bayer(x, y) - .5) * soft), 0, ramp.length - 1)];

class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = pack(c); }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  outline(c) { const o = this.d.slice(), g = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && o[y * this.w + x];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!o[y * this.w + x] && (g(x - 1, y) || g(x + 1, y) || g(x, y - 1) || g(x, y + 1))) this.set(x, y, c); return this; }
  poly(pts, col) { let y0 = Infinity, y1 = -Infinity; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y + .5) !== (by <= y + .5)) xs.push(ax + (y + .5 - ay) * (bx - ax) / (by - ay)); }
      xs.sort((a, b) => a - b); for (let i = 0; i < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) { const c = typeof col === 'function' ? col(x, y) : col; if (c) this.set(x, y, c); } } return this; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = typeof c === 'function' ? c(x + i, y + j) : c; if (k) this.set(x + i, y + j, k); } return this; }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) for (let k = 0; k < t; k++) this.set(Math.round(x0 + (x1 - x0) * i / n) + k, Math.round(y0 + (y1 - y0) * i / n), c); return this; }
  oval(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const nx = (x - cx) / rx, ny = (y - cy) / ry; if (nx * nx + ny * ny <= 1) { const k = typeof c === 'function' ? c(x, y, nx, ny) : c; if (k) this.set(x, y, k); } } return this; }
  // 불빛이 닿는 쪽 테두리를 밝힌다 (dir: 불이 있는 방향 -1 왼쪽, 1 오른쪽)
  rim(dir, c, t = .5) { const o = this.d.slice(), P = pack(c); for (let y = 0; y < this.h; y++) { const xs = dir < 0 ? [0, this.w, 1] : [this.w - 1, -1, -1]; let n = 0; for (let x = xs[0]; x !== xs[1]; x += xs[2]) { if (o[y * this.w + x]) { n++; if (n === 2 || n === 3) this.d[y * this.w + x] = mixP(o[y * this.w + x], P, n === 2 ? t : t * .5); if (n > 3) break; } } } return this; }
  tint(c, t) { const P = pack(c); for (let i = 0; i < this.d.length; i++) if (this.d[i]) this.d[i] = mixP(this.d[i], P, t); return this; }
  canvas() { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0); return c; }
  blit(p, x, y, flip) { for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) { const c = p.d[j * p.w + (flip ? p.w - 1 - i : i)]; if (c) this.set(x + i, y + j, c); } return this; }
}

