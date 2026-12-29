// 물건, 조합법, 어디서 무엇이 나오는지
const ITEMS = { can: '통조림', cloth: '천', bottle: '빈 병', alcohol: '알코올', scrap: '고철', wood: '나무판', tape: '테이프', powder: '화약', ammo: '탄약', bandage: '붕대', molotov: '화염병', bomb: '조잡한 폭탄', trap: '가시 덫', veg: '채소', rice: '쌀', water: '생수', potion: '회복 물약', grill: '통조림 구이', porridge: '채소죽', fried: '매콤 볶음밥', stew: '든든한 전골', feast: '생존자 한 상' };
const GEAR = { knife: '칼', bat: '못 박힌 방망이', gun: '권총', shotgun: '조잡한 산탄총', spear: '긴 창', axe: '소방 도끼', vest: '누더기 방호복' };
// 쓰면 차는 체력(요리는 2칸과 버프), 퀵버튼에 넣을 수 있는 물건
const HEAL = { potion: 4, bandage: 2, can: 1 };
const RECIPES = [
  { id: 'potion', n: 1, need: { water: 1, alcohol: 1, veg: 1 }, tip: '체력 4칸 회복' },
  { id: 'bandage', n: 1, need: { cloth: 2 }, tip: '체력 2칸 회복 (Q)' }, { id: 'ammo', n: 6, need: { scrap: 1, powder: 1 }, tip: '권총과 산탄총에 사용' },
  { id: 'molotov', n: 1, need: { bottle: 1, alcohol: 1, cloth: 1 }, tip: '던진 곳에 불길이 남음' }, { id: 'bomb', n: 1, need: { scrap: 2, powder: 2, tape: 1 }, tip: '잠시 뒤 넓게 폭발' },
  { id: 'trap', n: 1, need: { wood: 2, scrap: 1 }, tip: '발밑에 깔아 지나가는 좀비를 찌름' }, { id: 'bat', gear: 1, need: { wood: 2, scrap: 2 }, tip: '칼 대신 사용, 더 넓고 강함' },
  { id: 'shotgun', gear: 1, need: { scrap: 4, wood: 2, tape: 2 }, tip: '여러 발이 퍼짐, 한 번에 탄약 2발' }, { id: 'vest', gear: 1, need: { cloth: 4, tape: 2, scrap: 1 }, tip: '방어구. 착용하면 최대 체력 2칸 증가' }];
// 요리: 먹으면 체력 2칸과 버프. need 재료, buff [종류, 초]
const BUFFS = { atk: ['공격력 +30%', '공격'], spd: ['이동 속도 +25%', '속도'], regen: ['8초마다 체력 1칸 회복', '재생'], guard: ['절반 확률로 피해를 막음', '방어'] };
const DISHES = { grill: { need: { can: 2 }, buff: { atk: 120 } }, porridge: { need: { rice: 1, veg: 1, water: 1 }, buff: { regen: 120 } }, fried: { need: { rice: 1, can: 1, veg: 1 }, buff: { spd: 120 } }, stew: { need: { can: 1, veg: 2, water: 1 }, buff: { guard: 120 } }, feast: { need: { rice: 2, can: 2, veg: 2, water: 2 }, buff: { atk: 180, spd: 180, regen: 180, guard: 180 } } };
// 무기 능력치: atk 공격력, cd 공격 간격(초), range 사거리, mv 이동 속도 배율, crit 치명타 확률
const WEAPONS = {
  none: { n: '맨손', atk: 0, mv: 1.1, crit: 0 }, knife: { n: '칼', atk: 2, cd: .38, range: 34, mv: 1.05, crit: .2, push: 90, arc: 1.1, melee: 1 }, bat: { n: '못 박힌 방망이', atk: 4, cd: .46, range: 40, mv: .97, crit: .08, push: 140, arc: 1.35, melee: 1 },
  spear: { n: '긴 창', atk: 3.4, cd: .44, range: 60, mv: 1, crit: .12, push: 80, arc: .55, melee: 1 }, axe: { n: '소방 도끼', atk: 7, cd: .74, range: 40, mv: .9, crit: .15, push: 120, arc: 1.2, melee: 1 },
  gun: { n: '권총', atk: 2, cd: .24, range: 520, mv: 1, crit: .1, push: 70 }, shotgun: { n: '조잡한 산탄총', atk: 2, pellets: 5, cd: .85, range: 170, mv: .9, crit: .05, push: 120 } };
const FORGE = [{ id: 'spear', need: { wood: 3, scrap: 2, tape: 1 } }, { id: 'axe', need: { wood: 2, scrap: 6, tape: 2 } }], MAXUP = 5;
const upCost = n => ({ scrap: 2 + n * 2, tape: 1 + n, ...(n > 1 ? { powder: n - 1 } : {}) });
const QUICK = ['potion', 'bandage', 'can', ...Object.keys(DISHES), 'molotov', 'bomb', 'trap'], QKEY = ['Z', 'X', 'V'];
const LOOT = { mart: { veg: 3, rice: 3, water: 3, can: 5, bottle: 3, cloth: 2, tape: 1 }, drug: { cloth: 5, alcohol: 5, can: 1 }, snack: { rice: 4, veg: 4, water: 2, can: 4, bottle: 4, alcohol: 1 }, tool: { scrap: 5, wood: 4, tape: 4, powder: 1 }, gun: { ammo: 6, powder: 5, scrap: 2 }, cloth: { cloth: 7, tape: 2 }, garage: { scrap: 6, tape: 3, alcohol: 2 }, pub: { water: 3, veg: 2, alcohol: 5, bottle: 6, can: 1 }, police: { ammo: 6, cloth: 2, powder: 2 }, book: { tape: 5, wood: 4, cloth: 1 },
  clinic: { cloth: 5, alcohol: 5, bandage: 2, water: 1 }, bank: { tape: 3, ammo: 3, powder: 1, scrap: 3, cloth: 1 }, bakery: { rice: 5, water: 3, can: 2, bottle: 2 }, gym: { water: 5, scrap: 5, cloth: 3 }, salon: { alcohol: 4, cloth: 4, bottle: 3, tape: 1 }, arcade: { scrap: 5, tape: 3, can: 2, powder: 1 }, laundry: { cloth: 7, water: 3, bottle: 2 }, inn: { cloth: 5, can: 3, water: 3, alcohol: 1 }, electro: { scrap: 6, tape: 5, powder: 1 }, noodle: { rice: 4, veg: 5, can: 1, water: 2, alcohol: 1 },
  up_flat: { can: 4, rice: 3, cloth: 4, water: 3, bandage: 1, tape: 2 }, up_store: { wood: 5, scrap: 5, tape: 3, powder: 2, ammo: 2 }, up_office: { tape: 4, scrap: 3, ammo: 3, bandage: 1, water: 2 }, up_ward: { bandage: 3, alcohol: 5, cloth: 4, potion: 1 }, up_inn: { cloth: 4, can: 3, water: 3, potion: 1, alcohol: 2 },
  bus: { water: 3, cloth: 4, can: 2, bottle: 3, scrap: 3 }, truck: { rice: 3, wood: 5, cloth: 3, tape: 3, scrap: 2 }, ambulance: { cloth: 5, alcohol: 6 }, car: { water: 2, scrap: 4, tape: 2, can: 2, powder: 1 }, taxi: { scrap: 4, bottle: 3, can: 2 } };
function rollLoot(type, kinds) { const t = LOOT[type] || LOOT.car, out = {}, ks = Object.keys(t); let sum = 0; for (const k of ks) sum += t[k]; for (let i = 0; i < kinds; i++) { let r = Math.random() * sum, k = ks[0]; for (const q of ks) { r -= t[q]; if (r <= 0) { k = q; break; } } out[k] = (out[k] || 0) + (k === 'ammo' ? 4 + (Math.random() * 5 | 0) : 1 + (Math.random() * 2 | 0)); } return out; }
const countText = (k, n) => `${ITEMS[k]} ${n}${k === 'ammo' ? '발' : '개'}`;
const iconCache = {};
function icon(id) { const d = DISHES[id]; return iconCache[id] ||= RL.icon(id, d?.mix ? d : null, d?.mix ? Object.keys(d.need).map(k => MIXC[k] || '#c8a878') : null); }
function iconEl(id, k = 2) { const c = document.createElement('canvas'); c.width = c.height = 112; c.style.cssText = `width:${18 * k}px;height:${18 * k}px`; c.getContext('2d').drawImage(icon(id), 0, 0); if (RARES[id]) c.dataset.g = RARES[id].g; c.setAttribute('aria-hidden', 'true'); return c; }
