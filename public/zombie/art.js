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
const pick = (ramp, v, x, y, soft = .6) => ramp[clamp(Math.floor(v * ramp.length + (hash(x * 2, y * 2, 991) - .5) * soft), 0, ramp.length - 1)];

// 화면은 960×540칸이고 게임 좌표는 480×270이다. 그림마다 게임 좌표로 잰 크기(lw, lh)를 달아 둔다
const toCanvas = (d, W, H, k = .5) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.lw = W * k; c.lh = H * k; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.buffer), W, H), 0, 0); return c; };
const INK = '#1d131f';
// 색 하나를 그늘, 어두움, 바탕, 밝음 네 단으로 나눈다
const toneC = new Map(), P_DK = pack('#22121f'), P_LT = pack('#ffe4a8');
const tones = c => { const k = pack(c); let r = toneC.get(k); if (!r) { const l = (k & 255) * .3 + (k >> 8 & 255) * .59 + (k >> 16 & 255) * .11; r = l < 46 ? [k, k, k, k] : [mixP(k, P_DK, .4), mixP(k, P_DK, .17), k, mixP(k, P_LT, .3)]; r.flat = l < 46; toneC.set(k, r); } return r; };
const tone = (r, v) => { const R = r.P || (r.P = r.map(pack)); return R[clamp(Math.floor(v * R.length), 0, R.length - 1)]; };
const blotch = (X, Y, s) => noise(X / 9, Y / 6, s) * .7 + hash(X, Y, s) * .3;
// 가구, 물건, 무기를 그리는 판. 좌표는 게임 좌표 그대로 받고 안에서 두 배로 촘촘하게 그린다. 한 색으로 칠해도 빛과 얼룩이 생긴다
class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.W = Math.round(w * 2); this.H = Math.round(h * 2); this.d = new Uint32Array(this.W * this.H); }
  px(X, Y, c) { if (X >= 0 && Y >= 0 && X < this.W && Y < this.H) this.d[Y * this.W + X] = typeof c === 'number' ? c : pack(c); }
  ps(x, y, c) { this.px(Math.round(x * 2), Math.round(y * 2), c); }
  gx(X, Y) { return X >= 0 && Y >= 0 && X < this.W && Y < this.H ? this.d[Y * this.W + X] : 0; }
  set(x, y, c) { x = Math.floor(x) * 2; y = Math.floor(y) * 2; for (let i = 0; i < 4; i++) this.px(x + (i & 1), y + (i >> 1), c); }
  get(x, y) { return this.gx(Math.floor(x * 2), Math.floor(y * 2)); }
  outline(c) { const o = this.d.slice(), W = this.W, H = this.H, k = pack(c === '#2a1d26' ? INK : c); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!o[i] && (x && o[i - 1] || x < W - 1 && o[i + 1] || y && o[i - W] || y < H - 1 && o[i + W])) this.d[i] = k; } return this; }
  // 색 함수가 돌려준 색에도 얼룩을 조금 준다
  tx(k, X, Y) { if (typeof k === 'number') return k; const r = tones(k); if (r.flat) return r[2]; const n = blotch(X, Y, 77); return n > .66 ? r[1] : r[2]; }
  poly(pts, col) { const Q = pts.map(p => [p[0] * 2, p[1] * 2]), fn = typeof col === 'function'; let a = 1e9, b = -1e9; for (const p of Q) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } const r = fn ? 0 : tones(col), big = b - a > 7; for (let y = Math.floor(a); y <= b; y++) { const xs = []; Q.forEach(([ax, ay], i) => { const [bx, by] = Q[(i + 1) % Q.length]; if ((ay <= y + .5) !== (by <= y + .5)) xs.push(ax + (y + .5 - ay) * (bx - ax) / (by - ay)); }); xs.sort((p, q) => p - q); for (let i = 0; i + 1 < xs.length; i += 2) { const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]); for (let x = x0; x < x1; x++) { if (fn) { const c = col(x / 2, y / 2); if (c) this.px(x, y, this.tx(c, x, y)); } else this.px(x, y, !big ? r[2] : r[clamp(Math.floor(2.62 - (y - a) / (b - a) * .9 - (x > x1 - 3 ? .5 : 0) + (x < x0 + 2 ? .7 : 0) + (blotch(x, y, 41) - .5) * 1.1), 0, 3)]); } } } return this; }
  rect(x, y, w, h, c) { const x0 = Math.round(x * 2), y0 = Math.round(y * 2), x1 = x0 + Math.round(w * 2), y1 = y0 + Math.round(h * 2), W = x1 - x0, H = y1 - y0; if (typeof c === 'function') { for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const k = c(i / 2, j / 2); if (k) this.px(i, j, this.tx(k, i, j)); } return this; }
    const r = tones(c), sm = Math.min(W, H) < 5; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { let t = 2; if (!r.flat) { if (sm) { if (H > 3 && j === y1 - 1 || W > 3 && i === x1 - 1) t = 1; else if (H > 2 && j === y0 && W > 2) t = 3; } else { if (j === y0) t = 3; else if (j >= y1 - 1) t = 0; else if (j === y1 - 2 || i === x1 - 1) t = 1; else if (i === x0) t = 3; else { const n = blotch(i, j, 41) + (j - y0) / H * .16; t = n > .63 ? 1 : n < .26 ? 3 : 2; } } } this.px(i, j, r[t]); } return this; }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) || 1, T = Math.max(1, Math.round(t * 2)), r = tones(c); for (let i = 0; i <= n; i++) { const X = Math.round((x0 + (x1 - x0) * i / n) * 2), Y = Math.round((y0 + (y1 - y0) * i / n) * 2); for (let k = 0; k < T; k++) for (let q = 0; q < 2; q++) this.px(X + k, Y + q, r[T > 2 && k === T - 1 ? 1 : q || T < 3 ? 2 : 3]); } return this; }
  oval(cx, cy, rx, ry, c) { const fn = typeof c === 'function', r = fn ? 0 : tones(c), sm = Math.min(rx, ry) < 1.6; for (let Y = Math.floor((cy - ry) * 2); Y <= (cy + ry) * 2 + 1; Y++) for (let X = Math.floor((cx - rx) * 2); X <= (cx + rx) * 2 + 1; X++) { const x = X / 2, y = Y / 2, nx = (x - cx - .1) / (rx + .15), ny = (y - cy - .1) / (ry + .15); if (nx * nx + ny * ny > 1) continue; if (fn) { const k = c(x, y, nx, ny); if (k) this.px(X, Y, this.tx(k, X, Y)); } else this.px(X, Y, sm ? r[2] : r[clamp(Math.floor(2.45 - nx * .75 - ny * .95 + (blotch(X, Y, 41) - .5) * .7), 0, 3)]); } return this; }
  tint(c, t) { const P = pack(c); for (let i = 0; i < this.d.length; i++) if (this.d[i]) this.d[i] = mixP(this.d[i], P, t); return this; }
  canvas() { return toCanvas(this.d, this.W, this.H); }
  blit(p, x, y, flip) { const X = Math.round(x * 2), Y = Math.round(y * 2); for (let j = 0; j < p.H; j++) for (let i = 0; i < p.W; i++) { const c = p.d[j * p.W + (flip ? p.W - 1 - i : i)]; if (c) this.px(X + i, Y + j, c); } return this; }
}
// 펫은 화면의 한 칸을 그대로 한 점으로 쓴다
class Pix1 {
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
  canvas() { return toCanvas(this.d, this.w, this.h, .5); }
}

// 사람, 좀비, 거리를 그리는 판. 960×540칸을 직접 찍는다
const dith = (x, y) => (hash(x, y, 991) - .5) * .9;
class B {
  constructor(W, H) { this.W = W; this.H = H; this.d = new Uint32Array(W * H); this.a = W; this.c = H; this.b = this.e = -1; this.sub = 0; }
  // a~b, c~e: 칠한 자리의 범위. 나머지는 살피지 않아 빨라진다
  p(x, y, c) { x |= 0; y |= 0; if (c && x >= 0 && y >= 0 && x < this.W && y < this.H) { this.d[y * this.W + x] = typeof c === 'number' ? c : pack(c); if (x < this.a) this.a = x; if (x > this.b) this.b = x; if (y < this.c) this.c = y; if (y > this.e) this.e = y; } return this; }
  g(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.W && y < this.H ? this.d[y * this.W + x] : 0; }
  mix(x, y, c, t) { const o = this.g(x, y); if (o) this.p(x, y, mixP(o, pack(c), clamp(t, 0, 1))); return this; }
  rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.p(i, j, typeof c === 'function' ? c(i, j) : c); return this; }
  box(x, y, w, h, c, o = INK) { this.rect(x - 1, y - 1, w + 2, h + 2, o); return this.rect(x, y, w, h, c); }
  poly(q, c) { let a = 1e9, b = -1e9; for (const p of q) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } for (let y = Math.floor(a); y <= b; y++) { const xs = []; q.forEach(([ax, ay], i) => { const [bx, by] = q[(i + 1) % q.length]; if ((ay <= y + .5) !== (by <= y + .5)) xs.push(ax + (y + .5 - ay) * (bx - ax) / (by - ay)); }); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.p(x, y, typeof c === 'function' ? c(x, y) : c); } return this; }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let k = 0; k < t; k++) for (let j = 0; j < t; j++) this.p(x + k, y + j, c); } return this; }
  oval(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / (rx + .3), v = (y - cy) / (ry + .3); if (u * u + v * v <= 1) this.p(x, y, typeof c === 'function' ? c(x, y, u, v) : c); } return this; }
  out(c = INK) { const o = this.d, W = this.W, H = this.H, k = pack(c), L = [], a = Math.max(0, this.a - 1), b = Math.min(W - 1, this.b + 1), e = Math.min(H - 1, this.e + 1); for (let y = Math.max(0, this.c - 1); y <= e; y++) for (let x = a; x <= b; x++) { const i = y * W + x; if (!o[i] && (x && o[i - 1] || x < W - 1 && o[i + 1] || y && o[i - W] || y < H - 1 && o[i + W])) L.push(i); } for (const i of L) o[i] = k; if (this.b >= 0) { this.a = a; this.b = b; this.c = Math.max(0, this.c - 1); this.e = e; } return this; }
  blit(b, X, Y, f) { const w = b.a === undefined, i0 = w || f ? 0 : b.a, i1 = w || f ? b.W - 1 : b.b, j0 = w ? 0 : b.c, j1 = w ? b.H - 1 : b.e; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = b.d[j * b.W + (f ? b.W - 1 - i : i)]; if (c) this.p(X + i, Y + j, c); } return this; }
  edge(c = INK) { const o = this.d, W = this.W, H = this.H, k = pack(c), L = []; for (let y = this.c; y <= this.e; y++) for (let x = this.a; x <= this.b; x++) { const i = y * W + x; if (o[i] && (!x || !o[i - 1] || x === W - 1 || !o[i + 1] || !y || !o[i - W] || y === H - 1 || !o[i + W])) L.push(i); } for (const i of L) o[i] = k; return this; }
  part(f, c) { const key = this.W + 'x' + this.H + '_' + this.sub, t = B.pool[key] ||= new B(this.W, this.H); t.sub = this.sub + 1; f(t); t.out(c); this.blit(t, 0, 0); if (t.b >= 0) { for (let y = t.c; y <= t.e; y++) t.d.fill(0, y * t.W + t.a, y * t.W + t.b + 1); t.a = t.W; t.c = t.H; t.b = t.e = -1; } return this; }
  canvas() { return toCanvas(this.d, this.W, this.H); }
  // 빈 둘레를 잘라 낸다. (ox, oy)는 발 자리
  crop(ox, oy) { const W = this.W, H = this.H; const a = this.a, b = this.b, c = this.c, d = this.e; const w = Math.max(1, b - a + 1), h = Math.max(1, d - c + 1), o = new Uint32Array(w * h); for (let y = 0; y < h; y++) o.set(this.d.subarray((y + c) * W + a, (y + c) * W + a + w), y * w); const q = toCanvas(o, w, h); q.ax = (ox - a) / 2; q.ay = (oy - c) / 2; return q; }
}
const label = (b, s, x, y, c, f = '15px Galmuri14', bold = 1) => { const H = f.includes('48px') ? 60 : 30, k = document.createElement('canvas'); k.width = 200; k.height = H; const g = k.getContext('2d', { willReadFrequently: true }); g.font = f; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(s, 1, 2); const d = g.getImageData(0, 0, 200, H).data; for (let j = 0; j < H; j++) for (let i = 0; i < 200; i++) if (d[(j * 200 + i) * 4 + 3] > 120) { const q = typeof c === 'function' ? c(x + i, y + j) : c; b.p(x + i, y + j, q); if (bold) b.p(x + i + 1, y + j, q); } return g.measureText(s).width; };
B.pool = {};
// 다 그린 그림을 다시 판에 얹을 때 쓴다
const bits = c => ({ W: c.width, H: c.height, d: new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer) });
