// 입는 물건: 자리, 능력치, 강화, 배낭 단계
const SLOTN = { melee: '근접 무기', gun: '총', armor: '방어구', shirt: '옷', glove: '장갑', boots: '신발', neck: '목걸이', ring: '반지', brace: '팔찌', acc: '악세사리', bag: '배낭' };
const WEAR = { vest: { s: 'armor', v: { hp: 2 } }, r_scale: { s: 'armor' }, r_knight: { s: 'armor' }, r_wing: { s: 'boots' }, r_neck: { s: 'neck' }, r_glove: { s: 'glove' } };
for (const [id, s, g, n, v] of [['g_shirt', 'shirt', 0, '청 작업복', { guard: .04 }], ['g_glove', 'glove', 0, '목장갑', { aspd: .05 }], ['g_boots', 'boots', 0, '가죽 장화', { guard: .05 }], ['g_neck', 'neck', 0, '군번줄', { hp: 1 }], ['g_brace', 'brace', 0, '나무 구슬 팔찌', { hp: 1 }], ['g_ring', 'ring', 1, '붉은 돌 반지', { crit: .06 }], ['g_watch', 'acc', 1, '낡은 손목시계', { time: .2 }], ['g_bag1', 'bag', 0, '천 배낭', { bag: 30 }], ['g_bag2', 'bag', 1, '등산 배낭', { bag: 60 }], ['g_bag3', 'bag', 2, '원정 배낭', { bag: 120 }]]) { GEAR[id] = n; WEAR[id] = { s, v }; if (g) { RELIC[id] = v; RARES[id] = { g, t: s === 'bag' ? 'bag' : 'wear' }; } }
for (const id in RELIC) WEAR[id].v = RELIC[id];
const BAGS = ['g_bag1', 'g_bag2', 'g_bag3'], BAGP = [.06, .02, .005], COMMONW = ['g_shirt', 'g_glove', 'g_boots', 'g_neck', 'g_brace'];
// 강화 한 단계마다: 배낭 +10개, 체력 장비는 막을 확률 +2%(5단계에서 체력 +1), 나머지는 원래 값의 15%씩
function wearVals(id, up = 0) { const v = WEAR[id].v, o = {}; for (const k in v) o[k] = k === 'bag' ? v[k] + up * 10 : k === 'hp' ? v[k] + (up >= 5 ? 1 : 0) : v[k] * (1 + .15 * up); if (v.hp && up) o.guard = (o.guard || 0) + .02 * up; return o; }
const wearText = (id, up = 0) => Object.entries(wearVals(id, up)).map(([k, v]) => k === 'hp' ? `최대 체력 +${v}` : k === 'bag' ? `가방 +${v}개` : k === 'time' ? `버프 시간 +${Math.round(v * 100)}%` : k === 'aspd' ? `공격 속도 +${Math.round(v * 100)}%` : k === 'guard' ? `막을 확률 +${Math.round(v * 100)}%` : buffLine(k, v)).join(', ');
const wearCost = (id, n) => ['armor', 'shirt', 'glove', 'boots', 'bag'].includes(WEAR[id].s) ? { cloth: 2 + n * 2, tape: 1 + n, ...(n > 1 ? { scrap: n } : {}) } : { scrap: 2 + n * 2, tape: 1 + n, ...(n > 1 ? { powder: n - 1 } : {}) };
const wearRank = id => (RARES[id]?.g || 0) * 10 + (id === 'vest' ? 2 : 1);
// 착용 기록 확인. 기록이 없는 예전 저장은 자리마다 가장 좋은 것을 입힌다
function cleanOn(on, gear) { const o = {}; if (on && typeof on === 'object') { for (const s in SLOTN) if (WEAR[on[s]]?.s === s && gear[on[s]]) o[s] = on[s]; } else for (const id in WEAR) if (gear[id]) { const s = WEAR[id].s; if (!o[s] || wearRank(id) > wearRank(o[s])) o[s] = id; } return o; }
