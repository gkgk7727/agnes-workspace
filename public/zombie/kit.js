// 공통: 관절 인물, 글자, 등각 상자
const R = (...a) => a;
function capsule(p, x0, y0, x1, y1, r, ramp, lx = -1, r1 = r) { const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
  for (let y = Math.floor(Math.min(y0, y1) - r - 1); y <= Math.max(y0, y1) + r + 1; y++) for (let x = Math.floor(Math.min(x0, x1) - r - 1); x <= Math.max(x0, x1) + r + 1; x++) {
    const t = clamp(((x - x0) * dx + (y - y0) * dy) / L, 0, 1), ex = x - x0 - dx * t, ey = y - y0 - dy * t, rr = r + (r1 - r) * t, d = Math.hypot(ex, ey); if (d > rr + .25) continue;
    const v = .52 + (ex * lx - ey * .7) / (rr + .5) * .42; p.set(x, y, ramp[clamp(Math.floor(v * ramp.length), 0, ramp.length - 1)]); } }
// o: h 키, head 머리 반지름, dir 방향, pose, pal{skin,hair,top,leg,boot,out}, lx 빛 방향
function figure(b, fx, fy, o) {
  const h = o.h, hr = o.head, P = o.pal, S = 40, p = new Pix(h * 2 + S * 2, h + 30), cx = h + S, gy = h + 22, z = o.zombie, lx = (o.lx ?? -1) * (o.dir || 1);
  const body = h - hr * 2, leg = body * .52, tor = body * .5, w = o.w || Math.max(2, h * .075), hipY = gy - leg, lean = o.lean ?? (z ? 5 : 1) * h / 60, shY = hipY - tor, sx = cx + lean, dk = P.out;
  const limb = (a, r, ramp, r1) => { capsule(p, ...a, r + .9, [dk], lx, (r1 ?? r) + .9); capsule(p, ...a, r, ramp, lx, r1); };
  const st = o.stride ?? .3, kn = leg * .5;
  const legAt = (s, dark) => { const kx = cx + s * leg * .55 + leg * .12, ax = cx + s * leg * 1.05 - (s < 0 ? leg * .1 : 0), ay = gy - 1.5 - (s < 0 ? (o.lift ?? 1) : 0), rm = dark ? P.leg.slice(0, -1) : P.leg; limb([cx, hipY, kx, hipY + kn], w * 1.15, rm, w); limb([kx, hipY + kn, ax, ay - 1], w, rm, w * .85); o.chibi ? limb([ax - .4, ay, ax + 2.2, ay + .2], 1.3, P.boot) : limb([ax - w * .3, ay, ax + w * 1.3, ay + .4], w * .85, P.boot); };
  const arm = (ex, ey, hx, hy, dark) => { const rm = dark ? P.top.slice(0, -1) : P.top, a = w * .92; limb([sx, shY + a + 1, ex, ey], a, rm); limb([ex, ey, hx, hy], a * .9, z && !dark ? P.skin : rm); limb([hx, hy, hx + .6, hy], a * .75, P.skin); };
  const gun = (x, y) => { p.rect(x, y - 2, h * .16, 2, '#8d93a5'); p.rect(x, y, h * .13, 1, '#3a3d4c'); p.rect(x, y, 2, 3, '#23222d'); };
  const reach = tor * (o.chibi ? .72 : .55), A = (o.arm ?? 0) + (o.chibi && z ? .3 : 0); // A: 팔 높이 보정
  let far, near;
  if (o.pose === 'aim') { far = [sx + reach * .8, shY + tor * .42, sx + reach * 1.75, shY + tor * .24]; near = [sx + reach * .35, shY + tor * .58, sx + reach * 1.5, shY + tor * .3]; }
  else if (z) { far = [sx + reach * .9, shY + tor * (.18 + A), sx + reach * 1.8, shY + tor * (.02 + A)]; near = [sx + reach * .85, shY + tor * (.45 + A), sx + reach * 1.75, shY + tor * (.4 + A * .4)]; }
  else { far = [sx + reach * .5, shY + tor * .55, sx + reach * .9, shY + tor * .75]; near = [sx - reach * .15, shY + tor * .6, sx + reach * .3, shY + tor * .95]; }
  if (o.pose === 'swing') near = [sx - reach * .5, shY - tor * .1, sx - reach * .1, shY - tor * .6];
  arm(...far, true); if (o.pose === 'aim') gun(Math.round(far[2]), Math.round(far[3]));
  legAt(-st, true); 
  if (P.pack) { capsule(p, cx - w * 2.3 + lean * .5, shY + tor * .3, cx - w * 2.3, hipY - tor * .22, w * 1.9, [dk], lx); capsule(p, cx - w * 2.3 + lean * .5, shY + tor * .3, cx - w * 2.3, hipY - tor * .22, w * 1.9 - .9, P.pack, lx); }
  legAt(st, false);
  limb([sx, shY + w * 1.3, cx, hipY - w * .4], w * 1.75, P.top, w * 1.45);
  p.rect(cx - w * 1.4, hipY - 1, w * 2.8, 1.4, P.leg[0]);
  // 머리
  const hx = sx + (z ? hr * .35 : hr * .12), hy = shY - hr * .72 + (z ? hr * .15 : 0);
  p.oval(hx, hy, hr + .9, hr + .9, dk); p.oval(hx, hy, hr, hr, (x, y, nx, ny) => P.skin[clamp(Math.floor((.55 + nx * lx * .35 - ny * .3) * P.skin.length), 0, P.skin.length - 1)]);
  const ex = Math.round(hx + hr * .42), ey = Math.round(hy + hr * .12), eh = hr > 5 ? 2 : 1;
  p.rect(ex, ey, 1, eh, z ? (P.eye || '#ffdf5a') : dk); if (hr > 5) { p.rect(ex - Math.round(hr * .55), ey, 1, eh, z ? (P.eye || '#ffdf5a') : dk); }
  if (z) { p.rect(hx + hr * .25, hy + hr * .6, Math.max(2, hr * .45), 1, '#7a1420'); }
  p.oval(hx - hr * .12, hy - hr * .2, hr * 1.06, hr * .96, (x, y, nx, ny) => { const face = x > hx - hr * .28 && y > hy - hr * .22 + ((x & 1) && hr > 4 ? 1 : 0); if (face || y > hy + hr * (o.hair ?? .55)) return 0; if (z && hash(x >> 1, y >> 1, fx) > .72) return 0; return P.hair[clamp(Math.floor((.5 + nx * lx * .3 - ny * .45 + (hash(x, y >> 1, 4) - .5) * .35) * P.hair.length), 0, P.hair.length - 1)]; });
  if (o.tail) { capsule(p, hx - hr * .9, hy - hr * .3, hx - hr * 1.6, hy + hr * .9, hr * .34, P.hair, lx, hr * .2); }
  if (o.pose === 'swing') { const [, , mx, my] = near; p.line(mx, my, mx + h * .28, my - h * .3, dk, 4); p.line(mx + 1, my, mx + h * .28 + 1, my - h * .3, '#b9bccb', 2); }
  arm(...near, false);
  if (z) for (let i = 0; i < h / 6; i++) { const bx = cx + (hash(i, 1, fx) - .3) * w * 3, by = shY + hash(i, 2, fx) * (tor + leg * .5); if (p.get(bx | 0, by | 0)) p.rect(bx, by, h > 40 ? 2 : 1, 1, i % 2 ? '#8e1c28' : '#5d1320'); }
  p.outline(dk); if (o.rim) p.rim(o.rim[0] * (o.dir || 1), o.rim[1], o.rim[2] ?? .6); if (o.tint) p.tint(...o.tint);
  b.blit(p, Math.round(fx - (o.dir === -1 ? p.w - 1 - cx : cx)), Math.round(fy - gy), o.dir === -1);
  const D = o.dir || 1; return { gx: fx + D * (far[2] - cx + h * .16), gy: fy - gy + far[3] - 1 };
}
function text(b, s, x, y, c, k = 1, vert) { const t = document.createElement('canvas'); t.width = 200; t.height = 24; const g = t.getContext('2d', { willReadFrequently: true });
  (vert ? [...s] : [s]).forEach((q, n) => { g.clearRect(0, 0, 200, 24); g.font = '12px Galmuri11'; g.textBaseline = 'top'; g.fillStyle = '#fff'; g.fillText(q, 1, 2); const d = g.getImageData(0, 0, 200, 24).data; for (let j = 0; j < 24; j++) for (let i = 0; i < 200; i++) if (d[(j * 200 + i) * 4 + 3] > 120) b.rect(x + i * k, y + j * k + n * 13 * k, k, k, c); }); }
const blend = (b, x, y, c, t) => { x |= 0; y |= 0; const o = b.get(x, y); if (o) b.set(x, y, mixP(o, pack(c), clamp(t, 0, 1))); };
const addP = (a, r, g, bl) => (0xff000000 | Math.min(255, (a >>> 16 & 255) + bl) << 16 | Math.min(255, (a >>> 8 & 255) + g) << 8 | Math.min(255, (a & 255) + r)) >>> 0;
function glowAt(b, cx, cy, rx, ry, [r, g, bl], pow = 1.6, st = 7) { for (let y = Math.max(0, cy - ry | 0); y < Math.min(b.h, cy + ry); y++) for (let x = Math.max(0, cx - rx | 0); x < Math.min(b.w, cx + rx); x++) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d >= 1) continue; const q = Math.floor((1 - d) ** pow * st + bayer(x, y)) / st; b.d[y * b.w + x] = addP(b.d[y * b.w + x], r * q, g * q, bl * q); } }
function shadow(b, cx, cy, rx, ry, c = '#15131f', t = .5) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) blend(b, x, y, c, t); }
function splat(b, cx, cy, r, c, s, sq = .6) { for (let y = -r; y <= r; y++) for (let x = -r * 1.6 | 0; x <= r * 1.6; x++) if (Math.hypot(x / 1.6, y / sq) / r + (noise((x + 50) / 2.5, (y + 50) / 2, s) - .5) * .9 < .62) blend(b, cx + x, cy + y, c, .8); for (let i = 0; i < 9; i++) blend(b, cx + (hash(i, 1, s) - .5) * r * 5, cy + (hash(i, 2, s) - .5) * r * 2.4, c, .8); }
