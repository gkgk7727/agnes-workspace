// 돈, 창고, 구간별 거래소의 값과 그림
ITEMS.gold = '동전';
RICON.gold = p => { for (const [x, y] of [[6, 12], [12, 12], [9, 6]]) p.oval(x, y, 4.4, 4, (X, Y, a, b) => a * a + b * b > .62 ? '#c08a20' : a < -.1 && b < 0 ? '#fff1a8' : '#f3cb62'); };
RICON.pile = p => { p.poly([[3, 8], [6, 5], [12, 5], [15, 8], [16, 16], [2, 16]], (x, y) => x < 6 ? '#9db868' : y > 13 ? '#4f6f42' : '#6f9150'); p.rect(6, 3, 6, 2, '#3c5636'); p.rect(5, 10, 8, 4, '#3c5636'); p.rect(8, 11, 2, 2, '#e3c46a'); p.rect(3, 8, 12, 1, '#3c5636'); };
RICON.chest = p => { p.rect(2, 7, 14, 9, (x, y) => y === 10 ? '#6b4238' : x % 5 === 2 ? '#8f6040' : '#a9764c'); p.poly([[2, 7], [4, 3], [14, 3], [16, 7]], '#c99a5f'); p.rect(2, 7, 14, 1, '#5b6072'); p.rect(8, 7, 2, 4, '#e3c46a'); p.rect(2, 15, 14, 1, '#5b6072'); };
const slotMax = 99, boxSize = lvl => 20 + (lvl - 1) * 2, boxUsed = w => Object.keys(w.box).reduce((a, k) => a + (k === 'gold' ? 0 : Math.ceil(w.box[k] / slotMax)), 0) + Object.keys(w.boxg).length;
// 값: 재료 값을 바탕으로 만든 물건 값을 계산한다
const BASEP = { gold: 1, cloth: 4, bottle: 3, alcohol: 8, scrap: 5, wood: 4, tape: 8, powder: 10, ammo: 2, can: 8, veg: 5, rice: 5, water: 5, potion: 22, bandage: 10, molotov: 18, bomb: 45, trap: 16 }, worthMemo = {};
function worth(k) { if (worthMemo[k]) return worthMemo[k]; let v; if (RARES[k]) v = [0, 300, 900, 4000][RARES[k].g] * (GEAR[k] ? 1.6 : 1); else if (WEAPONS[k]) v = 25 + 22 * (WEAPONS[k].tier || 1) ** 1.6 * (WEAPONS[k].mag ? 1.4 : 1); else if (k === 'vest') v = 60; else if (BASEP[k]) v = BASEP[k]; else if (DISHES[k]) v = Object.entries(DISHES[k].need).reduce((a, [m, n]) => a + worth(m) * n, 0) * 1.2; else v = 7; return worthMemo[k] = v; }
// 5거리가 한 구간이고, 구간마다 거래소가 하나 있다. 파는 물건과 값은 구간과 챕터마다 다르다
const zoneOf = n => Math.floor(n / 5), isShop = n => ((n % 5) + 5) % 5 === 2, SHOPX = 300, SELLERS = ['봉수', '말자', '덕배', '순이', '만득', '옥분', '철구', '복례', '두식', '영자'];
const strSeed = s => { let h = 11; for (const c of String(s)) h = h * 31 + c.charCodeAt(0) | 0; return h; };
const rate = (k, z, c, s) => hash(strSeed(k), z * 7 + c * 13, s), lvRate = l => 1 + (l - 1) * .04;
const buyPrice = (k, z, c, l) => Math.max(2, Math.ceil(worth(k) * (.95 + rate(k, z, c, 5) * .75) * lvRate(l))), sellPrice = (k, z, c, l) => Math.max(1, Math.floor(worth(k) * (.3 + rate(k, z, c, 6) * .4) * lvRate(l)));
function shopStock(z, c, l) { const R = i => hash(i, z * 31 + 7, c * 17 + 3), mats = Object.keys(BASEP).filter(k => k !== 'gold').concat(Object.keys(INGI)), made = Object.keys(DISHES).filter(k => DISHES[k].mix && (DISHES[k].named || DISHES[k].mix === 'p:')), arms = Object.keys(WEAPONS).filter(k => k !== 'none' && k !== 'knife' && !WEAPONS[k].rare && WEAPONS[k].tier <= 2 + l * .4), out = {}; for (let i = 0; i < 7; i++) { const k = mats[R(i) * mats.length | 0]; out[k] = (k === 'ammo' ? 20 : 2) + (R(i + 20) * (k === 'ammo' ? 30 : 6) | 0); } for (let i = 0; i < 3; i++) { const k = made[R(i + 40) * made.length | 0]; out[k] = 1 + (R(i + 50) * 2 | 0); } for (let i = 0; i < 3; i++) out[arms[R(i + 60) * arms.length | 0]] = 1; return out; }
const stallC = {}, seller = (p, c) => p.blit(bits(c), 50 - c.ax, 74 - c.ay);
function stall(z) { const i = ((z % 10) + 10) % 10; if (stallC[i]) return stallC[i]; const p = new Pix(100, 78), hs = Object.keys(HAIR), cs = HAIR_COLORS, A = [['#c8452f', '#fff1cf'], ['#3f8f63', '#fff1cf'], ['#3f6290', '#fff1cf'], ['#b5602c', '#ffe9a8'], ['#7a4a94', '#fff1cf']][i % 5];
  p.rect(8, 20, 4, 54, '#6b4238'); p.rect(88, 20, 4, 54, '#6b4238'); p.rect(12, 26, 76, 34, '#4a3630'); for (const [y, l] of [[34, ['#c98264', '#8fc06a', '#e3c46a', '#7fb0b2']], [46, ['#d8433f', '#efe0b8', '#8d93a5', '#6fae3c']]]) { p.rect(12, y + 6, 76, 2, '#8f6040'); for (let x = 0; x < 12; x++) if (hash(x, y, i) > .25) p.rect(14 + x * 6, y + 1, 4, 5, l[hash(x, i, y) * 4 | 0]); }
  seller(p, person({ view: 'f', step: -1, hair: hs[i % hs.length], hc: cs[(i * 3 + 1) % cs.length].c, pal: { ...HERO, top4: 0, top: [['#3c5636', '#5f7d4a', '#86a86a'], ['#7a2f35', '#a8474a', '#d0716a'], ['#314a72', '#4b6d9e', '#7a9cc8']][i % 3] } }));
  p.rect(4, 56, 92, 20, (x, y) => y < 59 ? '#c99a5f' : x % 13 === 4 ? '#6b4238' : '#a9764c'); p.rect(4, 59, 92, 1, '#6b4238'); for (const [x, c] of [[10, '#d8433f'], [17, '#8fc06a'], [24, '#e3c46a']]) p.oval(x, 54, 3.4, 3, c); p.rect(72, 49, 8, 7, '#8d5236'); p.rect(82, 50, 7, 6, '#7fb0b2');
  for (let x = 0; x < 100; x++) { const c = A[(x / 8 | 0) % 2]; for (let y = 6; y < 22 + ((x % 8) > 1 && (x % 8) < 6 ? 3 : 1); y++) p.set(x, y, y < 8 ? '#6b4238' : c); }
  p.rect(26, 60, 48, 14, '#fff6dc'); text(p, '거래소', 32, 60, '#b83a28'); return stallC[i] = p.outline('#2a1d26').canvas(); }
// 거리 가운데 모래주머니 자리에 거래소를 세운다
let chestC = null; const chestImg = () => { if (chestC) return chestC; const p = new Pix(18, 18); RICON.chest(p); return chestC = p.outline('#2a1d26').canvas(); };
// 아지트 입구 옆에 창고 상자를 둔다. 길을 막지 않는다
function withChest(m) { const y = m.bounds[3] - 2; return { ...m, props: [...m.props, { rl: 'm_chest', x: 277, y, base: y }], targets: [...m.targets, { id: 'chest', kind: 'furn', use: 'box', name: '창고 열기', x: 277, y, box: [264, y - 22, 26, 26], tag: [277, y - 20] }] }; }
