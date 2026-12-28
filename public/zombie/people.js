// 사람과 좀비: 정면·옆·뒤 세 방향을 관절로 그린다. 머리 모양은 HAIR 표에서 바꾼다.
const HAIR_COLORS = [
  { id: 'black', name: '검정', c: ['#1d1a28', '#383547', '#5f5d74'] }, { id: 'brown', name: '갈색', c: ['#4a2623', '#7c4631', '#b57645'] },
  { id: 'blond', name: '금발', c: ['#a8682f', '#dda34a', '#f8da84'] }, { id: 'red', name: '빨강', c: ['#8a2a26', '#cf5230', '#f59a58'] },
  { id: 'silver', name: '은색', c: ['#767a94', '#b3b7c7', '#f0f1f4'] }, { id: 'blue', name: '파랑', c: ['#23458f', '#3f82cc', '#86c6ef'] },
  { id: 'pink', name: '분홍', c: ['#a5437c', '#e0769f', '#ffb9c8'] }, { id: 'green', name: '초록', c: ['#24604e', '#46956a', '#93cf83'] }];
// fr: 앞머리 선, side: 옆머리가 내려오는 길이, back: 뒷머리 길이 (머리 반지름 단위)
const jag = (x, k = 1) => (Math.abs(Math.floor(x * 3.4)) % 2) * .16 * k;
const HAIR = {
  m1: { g: 'm', name: '짧은 머리', fr: x => -.42 + jag(x), side: .05, back: .5 },
  m2: { g: 'm', name: '가르마', fr: x => x < -.25 ? -.62 : -.5 + (x + .25) * .42, side: .22, back: .6, wide: .05, part: -.3 },
  m3: { g: 'm', name: '헝클어진 머리', fr: x => -.22 + jag(x, 1.7), side: .6, back: .95, wide: .1, spike: 1 },
  m4: { g: 'm', name: '올려 묶은 머리', fr: () => -.58, side: -.05, back: .35, bun: 1 },
  f1: { g: 'f', name: '단발', fr: x => -.3 + jag(x, .6), side: 1.15, back: 1.2, wide: .16 },
  f2: { g: 'f', name: '포니테일', fr: x => -.36 + (x + .5) * .16 + jag(x), side: .35, back: .5, tail: 1 },
  f3: { g: 'f', name: '긴 생머리', fr: x => -.68 + Math.abs(x) * .55, side: 2.5, back: 2.6, wide: .12, part: 0 },
  f4: { g: 'f', name: '양갈래 땋은 머리', fr: () => -.26, side: .3, back: .55, braid: 1 } };
const OUT = '#2a1d26';
const HERO = { skin: ['#c07a55', '#eeb07e', '#ffd3a2'], top: ['#a3672a', '#d8983a', '#f3c561'], leg: ['#2c3f5e', '#41608a', '#5a7fa8'], boot: ['#33252b', '#5a4038'], pack: ['#3c5636', '#5b7d48', '#84a35c'], shirt: '#f2ead6' };
const ZTOP = [[['#5b3b52', '#835370', '#a8738a'], ['#343347', '#4c4c63', '#65657c']], [['#7c5a37', '#a9804a', '#cfa765'], ['#33435a', '#4a6079', '#647c94']], [['#39546b', '#517790', '#79a0ad'], ['#46372f', '#6a5342', '#87705a']], [['#a89a83', '#cfc2a4', '#ece2c4'], ['#39333f', '#554c58', '#6f6672']]];
const zombiePal = i => ({ skin: ['#4d6b4c', '#76955c', '#a5bf78'], top: ZTOP[i][0], leg: ZTOP[i][1], boot: ['#2b2029', '#4b3532'], shirt: '#8a7f6a' });

const PW = 72, PH = 68, FX = 36, FY = 62; // 한 장 크기와 발 위치
// o: view f/s/b, step 0~3 또는 -1(서 있음), hair, hc, pal, act none/gun/knife, ang(옆모습 팔 각도), zombie
function person(o) {
  const p = new Pix(PW, PH), P = o.pal, z = o.zombie, r = 6.8, w = 2.5, cx = FX, gy = FY, up = o.step === 1 || o.step === 3 ? 1 : 0, hipY = gy - 13 - up, shY = hipY - 13, v = o.view, ramp = o.hc, H = HAIR[o.hair];
  const limb = (a, rr, c) => { capsule(p, ...a, rr + .9, [OUT], -1); capsule(p, ...a, rr, c, -1); };
  const lean = v === 's' ? (o.lean ?? (z ? 3 : .8)) : 0, sx = cx + lean, hx = sx + (v === 's' ? (z ? 2 : .8) : 0), hy = shY - r * .72 + (z ? 1 : 0);
  const at = (nx, ny) => [hx + nx * r, hy + ny * r];
  const lock = (a, b2, rr, rr2) => { const [x0, y0] = at(...a), [x1, y1] = at(...b2); capsule(p, x0, y0, x1, y1, rr * r + .9, [OUT], -1, rr2 * r + .9); capsule(p, x0, y0, x1, y1, rr * r, ramp, -1, rr2 * r); };
  const braid = (x, y0, y1) => { lock([x, y0], [x * 1.04, y1], .27, .2); for (let y = y0; y < y1; y += .42) { const [X, Y] = at(x, y); p.line(X - 1, Y, X + 1, Y + 1, ramp[0]); } const [X, Y] = at(x * 1.04, y1 - .12); p.rect(X - 1, Y, 3, 1, '#d8433f'); };
  // 머리카락 덩어리: 얼굴 자리를 비우고 칠한다
  const mass = (backOnly) => { const rx = r * (1.08 + (H.wide || 0)), top = r * 1.12, cyy = hy - r * .1, len = v === 'b' ? H.back : Math.max(H.side, v === 's' ? H.back : H.side), mk = new Pix(PW, PH);
    for (let y = Math.floor(hy - r * 1.7); y <= hy + r * len + 1; y++) for (let x = Math.floor(hx - rx - 3); x <= hx + rx + 3; x++) {
      const nx = (x - hx) / r, ny = (y - hy) / r, ry = (y - cyy) / top; let wid = ry < 0 ? Math.sqrt(Math.max(0, 1 - ry * ry)) * rx : rx * (ny > .5 && len > 1 ? 1 - Math.max(0, ny - len + .35) * .7 : ny > .35 && len < 1 ? .92 : 1);
      if (H.spike) wid += (hash(y >> 1, x > hx ? 1 : 0, 5) - .3) * 2.6; if (ry < -1 - (H.spike ? .12 * (x & 1) : 0) || Math.abs(x - hx) > wid) continue;
      let ok; if (v === 'b') ok = ny < H.back - (Math.abs(nx) > .8 && H.back < 1 ? .2 : 0);
      else if (v === 'f') ok = Math.abs(nx) > .8 ? ny < H.side : ny < H.fr(nx);
      else ok = nx < -.55 ? ny < H.back : nx < -.12 ? ny < Math.max(H.side, -.05) : ny < H.fr(nx * .8 + .1) + .04;
      if (!ok || (z && hash(x >> 1, y >> 1, o.seed || 1) > .8)) continue;
      const sh = .56 - nx * .24 - ry * .3 * (ry < 0 ? 1 : .35) + (hash(x, y >> 2, 4) - .5) * .4 - (H.part !== undefined && v !== 's' && ny < -.3 && Math.abs(nx - H.part) < .09 ? 1 : 0);
      mk.set(x, y, ramp[clamp(Math.floor(sh * 3), 0, 2)]); }
    // 몸 위로 내려온 긴 머리는 테두리를 둘러 구분한다
    if (len > 1) { const o2 = mk.d.slice(); for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) if (!o2[y * PW + x] && y > hy + r * .5 && (o2[y * PW + x - 1] || o2[y * PW + x + 1] || o2[(y - 1) * PW + x])) p.set(x, y, OUT); } p.blit(mk, 0, 0); };
  const blade = (x, y, a, l, rr, c) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; capsule(p, x, y, X, Y, rr + .9, [OUT], -1); capsule(p, x, y, X, Y, rr, c, -1); };
  const gunAt = (x, y, a) => { p.rect(x - 1, y, 3, 4, OUT); p.rect(x, y, 1, 3, '#6b4238'); blade(x, y, a, 6.5, .9, ['#5b6072', '#a5abbb']); };
  const knifeAt = (x, y, a) => blade(x, y, a, 9, .5, ['#cfd5da', '#ffffff']);
  const batAt = (x, y, a) => { blade(x, y, a, 13, 1.5, ['#6b4238', '#a9764c', '#d2a06a']); for (let i = 7; i < 14; i += 3) { const X = x + Math.cos(a) * i, Y = y + Math.sin(a) * i; p.set(X - Math.sin(a) * 3, Y + Math.cos(a) * 3, '#e8ecef'); p.set(X + Math.sin(a) * 3, Y - Math.cos(a) * 3, '#e8ecef'); } };
  const axeAt = (x, y, a) => { blade(x, y, a, 13, 1, ['#8f6040', '#c99a5f']); const X = x + Math.cos(a) * 11, Y = y + Math.sin(a) * 11, q = a + Math.PI / 2; blade(X, Y, q, 4.5, 2.3, ['#8c2f2a', '#d8433f']); p.line(X + Math.cos(q) * 6 - Math.cos(a) * 2, Y + Math.sin(q) * 6 - Math.sin(a) * 2, X + Math.cos(q) * 6 + Math.cos(a) * 2, Y + Math.sin(q) * 6 + Math.sin(a) * 2, '#f2f5f7'); };
  const spearAt = (x, y, a) => { blade(x - Math.cos(a) * 7, y - Math.sin(a) * 7, a, 19, .6, ['#8f6040', '#c99a5f']); blade(x + Math.cos(a) * 14, y + Math.sin(a) * 14, a, 4, 1, ['#cfd5da', '#ffffff']); };
  const shotAt = (x, y, a) => { blade(x - Math.cos(a) * 6, y - Math.sin(a) * 6 + 1, a, 6, 1.3, ['#6b4238', '#a9764c']); blade(x, y, a, 11, 1.2, ['#4b5062', '#8d93a5']); };
  const heldAt = (x, y) => { capsule(p, x, y - 3, x, y - 4, 3.2, [OUT], -1); capsule(p, x, y - 3, x, y - 4, 2.2, ['#3f5a34', '#86a548'], -1); p.rect(x, y - 8, 1, 2, '#e4572e'); };
  const weapon = (x, y, a) => ARM_NEW(o.act) ? drawArm(p, o.act, x, y, a) : o.act === 'gun' ? gunAt(x, y, a) : o.act === 'knife' ? knifeAt(x, y, a) : o.act === 'bat' ? batAt(x, y, a) : o.act === 'shotgun' ? shotAt(x, y, a) : o.act === 'axe' ? axeAt(x, y, a) : o.act === 'spear' ? spearAt(x, y, a) : o.act === 'throw' ? heldAt(x, y) : 0, isGun = !!o.act && isGunId(o.act);
  const dkT = P.top.slice(0, 2);
  if (v === 's') {
    if (H.tail) lock([-.95, -.5], [-1.7, .85], .34, .18);
    const st = o.step < 0 ? .14 : [.5, .12, -.5, -.12][o.step], lift = o.step === 1 ? 2.5 : o.step === 3 ? 2.5 : 0;
    const leg = (s, dark, li) => { const c = dark ? P.leg.slice(0, 2) : P.leg, ax = cx + s * 13, ay = gy - 2 - li; limb([cx, hipY, cx + s * 6 + 1.4, hipY + 6], w * 1.05, c); limb([cx + s * 6 + 1.4, hipY + 6, ax, ay - 1], w * .9, c); limb([ax, ay, ax + 2.2, ay + .2], 1.3, P.boot); };
    const a = o.ang || 0, sw = o.step < 0 ? 0 : [-3, 0, 3, 0][o.step], sy = shY + 3.4;
    const arm = (hxx, hyy, dark) => { const c = dark ? dkT : P.top, mx = (sx + hxx) / 2 + 0, my = (sy + hyy) / 2 + (o.act || z ? 1 : 1.2); limb([sx, sy, mx, my], 2.1, c); limb([mx, my, hxx, hyy], 1.9, z ? P.skin : c); limb([hxx, hyy, hxx + .5, hyy], 1.5, P.skin); };
    if (z) arm(sx + 11, sy + 2 + (o.step & 1), true); else if (isGun) { const X = sx + Math.cos(a) * 11.5, Y = sy + Math.sin(a) * 11.5; arm(X, Y, true); weapon(Math.round(X), Math.round(Y) - 1, a); } else arm(sx + 1.5 - sw, sy + 9, true);
    leg(-st, true, o.step === 1 ? 0 : lift);
    if (P.pack) limb([cx - 5.4, shY + 4.5, cx - 6, hipY - 3.5], 3.4, P.pack);
    leg(st, false, o.step === 1 ? lift : 0);
    capsule(p, sx, shY + 3.4, cx, hipY - 2.6, 5.1, [OUT], -1, 4.6); capsule(p, sx, shY + 3.4, cx, hipY - 2.6, 4.2, P.top, -1, 3.7); p.rect(cx - 3, hipY + 1, 7, 1, P.leg[0]);
    o.near = () => { if (z) arm(sx + 10.5, sy + 5 - (o.step & 1), false); else if (isGun) arm(sx + Math.cos(a) * 10, sy + Math.sin(a) * 10 + 1, false); else if (o.act) { const X = sx + Math.cos(a) * 9, Y = sy + Math.sin(a) * 9; weapon(X, Y, a - .25); arm(X, Y, false); } else arm(sx + .5 + sw, sy + 9, false); };
  } else {
    const f = v === 'f', la = o.step === 1 ? 3 : 0, lb = o.step === 3 ? 3 : 0, sw = o.step < 0 ? 0 : [0, 1.6, 0, -1.6][o.step];
    if (H.back > 1 && f) { lock([-.2, .4], [-.2, H.back - .5], .8, .7); lock([.2, .4], [.2, H.back - .5], .8, .7); }
    if (H.tail && f) lock([.75, -.75], [1.45, .75], .33, .18);
    if (!f && o.act) { const X = cx + 8, Y = shY + 1; weapon(X, Y - 1, -Math.PI / 2 + .1); }
    for (const [s, li] of [[-1, la], [1, lb]]) { limb([cx + s * 2.5, hipY, cx + s * 2.9, gy - 3 - li], 2.4, s < 0 ? P.leg : P.leg.slice(0, 2)); limb([cx + s * 3.1 - .5, gy - 2 - li, cx + s * 3.1 + .5, gy - 1.8 - li], 1.5, P.boot); }
    const hang = (s, d) => { const x0 = cx + s * 5.6; limb([x0, shY + 4, x0 + s * 1.3, shY + 8], 2, s > 0 ? dkT : P.top); limb([x0 + s * 1.3, shY + 8, x0 + s * .9, shY + 12 + d], 1.8, z ? P.skin : s > 0 ? dkT : P.top); limb([x0 + s * .9, shY + 13.4 + d, x0 + s * .9, shY + 13.6 + d], 1.3, P.skin); };
    const bodyArms = !(f && (o.act || z)) ; if (bodyArms) { hang(-1, sw); if (!(!f && o.act)) hang(1, -sw); else { limb([cx + 5.6, shY + 4, cx + 8, shY + 3], 2, dkT); limb([cx + 8, shY + 2, cx + 8, shY + 1.6], 1.4, P.skin); } }
    capsule(p, cx, shY + 3.6, cx, hipY - 3, 6, [OUT], -1, 5.7); capsule(p, cx, shY + 3.6, cx, hipY - 3, 5.1, P.top, -1, 4.8);
    p.rect(cx - 4, hipY + 2, 9, 1, P.leg[0]);
    if (f) { p.rect(cx - 1, shY + 1, 3, hipY - shY + 1, P.shirt); p.rect(cx - 2, shY + 1, 1, hipY - shY + 1, P.top[0]); p.rect(cx + 2, shY + 1, 1, hipY - shY + 1, P.top[0]); if (P.pack) { p.rect(cx - 4, shY + 1, 1, 8, P.pack[0]); p.rect(cx + 4, shY + 1, 1, 8, P.pack[0]); } p.rect(cx - 3, hipY + 2, 7, 1, '#3a2a30'); p.set(cx, hipY + 2, '#e3c46a'); }
    else if (P.pack) { limb([cx, shY + 4.5, cx, hipY - 3], 4.2, P.pack); p.rect(cx - 3, hipY - 5, 7, 1, P.pack[0]); p.rect(cx - 2, hipY - 4, 5, 3, P.pack[2]); p.rect(cx, hipY - 5, 1, 2, '#e3c46a'); }
    o.near = () => { if (!f) return; if (z) for (const s of [-1, 1]) { limb([cx + s * 5.4, shY + 4, cx + s * 5.6, shY + 8 + (s > 0 ? o.step & 1 : 0)], 2.2, P.top); limb([cx + s * 5.6, shY + 9, cx + s * 4.8, shY + 12 + (s > 0 ? o.step & 1 : 0)], 2.1, P.skin); }
      else if (o.act) { limb([cx + 5.4, shY + 4, cx + 6, shY + 7], 2, dkT); limb([cx + 6, shY + 7, cx + 1.5, shY + 9.5], 1.8, dkT); limb([cx - 5.4, shY + 4, cx - 6, shY + 7], 2, P.top); limb([cx - 6, shY + 7, cx - 1, shY + 9.5], 1.8, P.top); weapon(cx, shY + 10, Math.PI / 2 - (isGun ? 0 : o.ang || 0)); limb([cx, shY + 10, cx + .5, shY + 10], 1.4, P.skin); } };
  }
  // 얼굴
  p.oval(hx, hy, r + .8, r + .8, OUT); p.oval(hx, hy, r, r, (x, y, nx, ny) => P.skin[clamp(Math.floor((.62 - nx * .22 - ny * .24) * 3), 0, 2)]);
  const X = Math.round(hx), Y = Math.round(hy), eye = z ? '#fff07a' : OUT, bl = o.blink;
  const eyes = v === 'f' ? [X - 3, X + 3] : v === 's' ? [X + 1, X + 5] : [];
  for (const e of eyes) { if (bl) p.rect(e, Y + 2, 1, 1, P.skin[0]); else { p.rect(e, Y + 1, 1, 2, eye); if (z) p.set(e, Y + 2, '#8e1c28'); else if (H.g === 'f') p.set(e + (e < X + 1 && v === 'f' ? -1 : 1), Y + 1, OUT); } }
  if (v !== 'b') { const m = v === 'f' ? X : X + 3; if (z) p.rect(m - 1, Y + 4, 3, 1, '#7a1420'); else { p.rect(m, Y + 5, v === 'f' ? 1 : 2, 1, '#a8564a'); for (const c of v === 'f' ? [X - 4, X + 4] : [X + 1]) p.set(c, Y + 4, '#ee9474'); } }
  if (H.bun) lock([v === 's' ? -.35 : 0, -1.32], [v === 's' ? -.35 : 0, -1.36], .32, .32);
  mass();
  if (H.tail && v === 'b') lock([0, -.45], [0, 1.6], .34, .18);
  if (H.tail && v !== 'f') { const [a, c] = at(v === 's' ? -.95 : 0, v === 's' ? -.5 : -.4); p.rect(a - 1, c - 1, 3, 2, '#d8433f'); }
  if (H.braid) { if (v === 's') braid(-.45, .5, 2.2); else { braid(-.98, .5, 2.2); braid(.98, .5, 2.2); } }
  o.near();
  if (z) for (let i = 0; i < 9; i++) { const a = cx + (hash(i, 1, o.seed) - .5) * 10 | 0, c = shY + 2 + hash(i, 2, o.seed) * 20 | 0; if (p.get(a, c) && p.get(a, c) !== pack(OUT)) p.rect(a, c, 1 + i % 2, 1, i % 2 ? '#8e1c28' : '#5d1320'); }
  return p.outline(OUT);
}

// 특수 좀비: 뛰는 좀비, 날아다니는 좀비, 거대 좀비. {c 그림, ax, ay 발 위치}
