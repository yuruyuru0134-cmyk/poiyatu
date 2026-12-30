// 海の上の日本列島（96 章）：島の形・高さ・都市の建物
// 島は「円をならべた形」（data/japan.json）。経度・緯度を ブロックの場所に かえる（1度＝scale マス）
import { B, HEIGHT, SEA } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { rngFor } from '../core/rng';
import JP from '../data/japan.json';
import type { SiteTerrain } from './sites';
import type { Plan } from './villages';

const C = B.japan;
const id = (k: string) => blockId(k);

/** 経度・緯度 → ブロックの x, z（北が −z） */
export const toBlock = (lon: number, lat: number): [number, number] => [Math.round(C.x + (lon - C.lon) * C.scale), Math.round(C.z - (lat - C.lat) * C.scale)];
/** ブロックの z → 緯度 */
export const latOf = (z: number) => C.lat - (z - C.z) / C.scale;

interface Circle { x: number; z: number; r: number; island: string }
const CIRCLES: Circle[] = Object.entries(JP.islands).flatMap(([k, v]) => v.circles.map(([lon, lat, r]) => { const [x, z] = toBlock(lon, lat); return { x, z, r: r * C.scale, island: k }; }));
export interface City { key: string; name: string; kana: string; x: number; z: number; size: number; style: string; island: string }
export const CITIES: City[] = JP.cities.map((c) => { const [x, z] = toBlock(c.lon, c.lat); return { key: c.key, name: c.name, kana: c.kana, x, z, size: c.size, style: c.style, island: c.island }; });
export const ISLAND_NAMES: Record<string, string> = Object.fromEntries(Object.entries(JP.islands).map(([k, v]) => [k, v.name]));

// 日本列島の まわりの四角（ここから はなれると ふつうの世界）
const BOX = { minX: Math.min(...CIRCLES.map((c) => c.x - c.r)), maxX: Math.max(...CIRCLES.map((c) => c.x + c.r)), minZ: Math.min(...CIRCLES.map((c) => c.z - c.r)), maxZ: Math.max(...CIRCLES.map((c) => c.z + c.r)) };
export const JAPAN_BOX = BOX;

/** 日本列島の 海の 強さ（0＝ふつうの世界、1＝日本列島の海）。四角のまわり fade マスで なめらかに */
export function japanInfluence(x: number, z: number): number {
  const F = C.fade, pad = C.pad;
  const dx = Math.max(BOX.minX - pad - x, 0, x - BOX.maxX - pad), dz = Math.max(BOX.minZ - pad - z, 0, z - BOX.maxZ - pad);
  const d = Math.hypot(dx, dz);
  if (d >= F) return 0;
  const k = 1 - d / F;
  return k * k * (3 - 2 * k);
}

/** 島の「内側らしさ」（>0 で 陸。海岸は 0 くらい）と その島 */
export function inland(x: number, z: number, n = 0): { v: number; island: string } {
  let best = -9, isl = '';
  for (const c of CIRCLES) {
    const dx = x - c.x, dz = z - c.z;
    if (Math.abs(dx) > c.r * 3 || Math.abs(dz) > c.r * 3) { continue; }
    const v = 1 - Math.hypot(dx, dz) / c.r;
    if (v > best) { best = v; isl = c.island; }
  }
  return { v: best + n * C.coastNoise, island: isl };
}

/** 都市の近く（中心からの きょり）。無ければ null */
export function cityNear(x: number, z: number, extra = 0): City | null {
  for (const c of CITIES) if (Math.hypot(x - c.x, z - c.z) < c.size + extra) return c;
  return null;
}

/** 日本列島の 地面の高さ。n＝ゆらぎ（-1〜1）、m＝山の強さ（0〜1） */
// ===== 富士山（104 章）=====
const F = B.fuji;
const [FX, FZ] = toBlock(F.lon, F.lat);
/** 火口の ふちの 高さ（いちばん 高い所） */
const RIM = Math.min(HEIGHT - 4, Math.round(SEA + 1 + F.height * Math.pow(1 - F.crater / F.radius, F.pow)));
export const FUJI = { x: FX, z: FZ, rimY: RIM, name: '富士山' };
/** 富士山の 高さ（すそが ひろく、上ほど 急な 形。てっぺんに 火口）。富士山の 外は -1 */
export function fujiHeight(x: number, z: number): number {
  const d = Math.hypot(x - FX, z - FZ);
  if (d >= F.radius) return -1;
  if (d < F.crater) return RIM - F.craterDepth * Math.pow(1 - d / F.crater, 0.7); // 火口：ふちから 下へ くぼむ
  return Math.min(HEIGHT - 4, SEA + 1 + F.height * Math.pow(1 - d / F.radius, F.pow));
}

export function japanHeight(x: number, z: number, n: number, m: number): number {
  const { v } = inland(x, z, n);
  let h: number;
  if (v <= 0) h = SEA - 3 - Math.min(1, -v * 2.5) * C.seaDepth; // 海：はなれるほど 深い
  else {
    const k = Math.min(1, v * 1.8);
    h = SEA + 1 + k * C.landHeight + Math.pow(Math.max(0, v - 0.25), 1.4) * m * C.mountain;
    // 日本アルプス（中部地方）：少し高く
    const [ax, az] = toBlock(137.7, 36.0);
    const al = Math.max(0, 1 - Math.hypot(x - ax, z - az) / (C.scale * 1.2));
    h += al * al * Math.max(0, v - 0.2) * C.alps;
  }
  // 富士山：まわりの 地面より 高い 所だけ 山に する（海の 近くでも 陸に なる）
  const fh = fujiHeight(x, z);
  if (fh > h) h = fh;
  // 都市の所は 平らに（海の上でも 陸にする）
  for (const c of CITIES) {
    const d = Math.hypot(x - c.x, z - c.z), R = c.size + C.cityBlend;
    if (d >= R) continue;
    const w = d <= c.size + 2 ? 1 : 1 - (d - c.size - 2) / (C.cityBlend - 2);
    h = h + (SEA + C.cityAbove - h) * Math.max(0, Math.min(1, w));
  }
  return h;
}

/** 日本列島の バイオーム（緯度で決める。北は 雪、南は 暖かい） */
export function japanBiome(x: number, z: number, h: number, wet: number): string | null {
  if (cityNear(x, z, 4)) return 'plains';
  if (h < SEA - 1) return 'ocean';
  if (h <= SEA + 1) return 'beach';
  if (h > SEA + 26) return 'mountain';
  const lat = latOf(z);
  if (lat > 41.6) return 'snowy';
  if (lat > 39.3) return 'taiga';
  if (lat < 28) return 'plains';
  return wet > 0.15 ? 'birch_forest' : wet > -0.25 ? 'forest' : 'plains';
}

// ======================== 都市の建物 ========================
type Put = (x: number, y: number, z: number, b: number) => void;

export function buildCity(t: SiteTerrain, c: City, put: Put, plan: Plan) {
  const r = rngFor(t.seed, 'city', c.key);
  const Y = SEA + C.cityAbove + 1, R = c.size;
  const snowy = c.style === 'aomori' || c.style === 'sapporo';
  const groundB = id(snowy ? 'snowy_grass' : 'grass'), road = id('smooth_stone'), line = id('concrete_white'), walk = id('stone_bricks');
  // 地面：全体を ならす
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    if (Math.hypot(dx, dz) > R + 0.5) continue;
    const x = c.x + dx, z = c.z + dz;
    for (let y = Y - 5; y < Y - 1; y++) put(x, y, z, id('dirt'));
    put(x, Y - 1, z, groundB);
    for (let y = Y; y < Y + 50; y++) put(x, y, z, AIR);
  }
  // 道：G マスごとの 碁盤の目（京都らしく）。まん中に 白線
  const G = c.size >= 20 ? 11 : c.size >= 14 ? 9 : 7;
  const isRoad = (dx: number, dz: number) => ((dx % G) + G) % G <= 1 || ((dz % G) + G) % G <= 1;
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    if (Math.hypot(dx, dz) > R - 1) continue;
    if (!isRoad(dx, dz)) continue;
    const lineX = ((dz % G) + G) % G === 0 && dx % 3 !== 0, lineZ = ((dx % G) + G) % G === 0 && dz % 3 !== 0;
    put(c.x + dx, Y - 1, c.z + dz, lineX || lineZ ? line : road);
  }
  // 区画（道に かこまれた 四角）
  const lots: [number, number][] = [];
  for (let gx = -Math.floor(R / G); gx <= Math.floor(R / G); gx++) for (let gz = -Math.floor(R / G); gz <= Math.floor(R / G); gz++) {
    const cx = gx * G + Math.floor(G / 2) + 1, cz = gz * G + Math.floor(G / 2) + 1;
    if (Math.hypot(cx, cz) + Math.floor((G - 3) / 2) > R) continue;
    lots.push([cx, cz]);
  }
  lots.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  const half = Math.floor((G - 3) / 2); // 区画の 半分の はば
  const jobs = ['farmer', 'librarian', 'smith', 'fisher', 'shepherd'];
  let n = 0;
  const L = landmark(c.style);
  lots.forEach(([lx, lz], i) => {
    const x = c.x + lx, z = c.z + lz;
    if (i === 0 && L) { L(put, x, Y, z, half, plan); plan.landmark = [x, Y, z]; return; } // まん中は 名物
    if (i === 1 && c.size >= 16 && c.style !== 'town') { park(put, x, Y, z, half, c.style); return; }
    const tall = c.style === 'tokyo' ? 0.75 : c.style === 'osaka' ? 0.55 : c.style === 'hiroshima' || c.style === 'fukuoka' || c.style === 'sapporo' ? 0.35 : 0;
    const job = jobs[n % jobs.length];
    if (r() < tall && i > 2) building(put, x, Y, z, half, r, c.style, plan, job);
    else house(put, x, Y, z, half, r, c.style, plan, job);
    n++;
  });
  // 街灯
  for (let dx = -R + 2; dx <= R - 2; dx += G) for (let dz = -R + 2; dz <= R - 2; dz += G) {
    const x = c.x + dx + 2, z = c.z + dz + 2;
    if (Math.hypot(dx, dz) > R - 3) continue;
    put(x, Y, z, id('fence')); put(x, Y + 1, z, id('fence')); put(x, Y + 2, z, id('lantern'));
  }
  // 住む人の 数を おさえる
  if (plan.houses.length > C.maxResidents) plan.houses.length = C.maxResidents;
  void walk;
}

/** 日本の家：白いかべ・黒い柱・かわらの屋根（少し はみ出す）。中に ベッドと 仕事の道具 */
function house(put: Put, cx: number, Y: number, cz: number, half: number, r: () => number, style: string, plan: Plan, job: string) {
  const w = Math.min(half, 3), snowy = style === 'aomori' || style === 'sapporo', okinawa = style === 'naha';
  const wall = id(okinawa ? 'concrete_white' : r() < 0.5 ? 'wata_block' : 'birch_planks'), post = id('dark_planks');
  const roof = id(okinawa ? 'terracotta_red' : snowy ? 'snow_block' : r() < 0.7 ? 'deepslate_bricks' : 'blackstone');
  const H = 4;
  for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) {
    const x = cx + dx, z = cz + dz, ex = Math.abs(dx) === w, ez = Math.abs(dz) === w;
    put(x, Y - 1, z, id('planks'));
    for (let h = 0; h < H; h++) {
      let b = AIR;
      if (ex && ez) b = post;
      else if (ex || ez) b = h === 0 && dz === w && dx === 0 ? AIR : h === 1 && dz === w && dx === 0 ? AIR : h === 2 && (dx === 0 || dz === 0) ? id('glass_pane') : h === H - 1 ? post : wall;
      put(x, Y + h, z, b);
    }
  }
  // 屋根：1マス はみ出して 2段
  for (let k = 0; k <= 1; k++) for (let dx = -w - 1 + k; dx <= w + 1 - k; dx++) for (let dz = -w - 1 + k; dz <= w + 1 - k; dz++) put(cx + dx, Y + H + k, cz + dz, roof);
  put(cx, Y + H + 2, cz, roof);
  // 中
  put(cx - w + 1, Y, cz - w + 1, id('straw_bed'));
  const st: Record<string, string> = { farmer: 'crafting_table', librarian: 'bookshelf', smith: 'furnace', fisher: 'barrel', shepherd: 'wata_block' };
  put(cx + w - 1, Y, cz - w + 1, id(st[job] ?? 'crafting_table'));
  put(cx + w - 1, Y, cz, id('chest')); plan.chests.push(`${cx + w - 1},${Y},${cz}`);
  put(cx, Y + H - 1, cz, id('lantern'));
  plan.houses.push({ x: cx + 0.5, y: Y, z: cz + w + 1.5, job });
}

/** ビル：コンクリートと ガラス。高さは 町で ちがう（東京が いちばん高い） */
function building(put: Put, cx: number, Y: number, cz: number, half: number, r: () => number, style: string, plan: Plan, job: string) {
  const w = half;
  const maxH = style === 'tokyo' ? 44 : style === 'osaka' ? 30 : 18;
  const H = 8 + Math.floor(r() * (maxH - 8));
  const cols = ['concrete_white', 'concrete_black', 'concrete_blue', 'stone_bricks', 'smooth_stone'];
  const wall = id(cols[Math.floor(r() * cols.length)]), glass = id(r() < 0.5 ? 'glass' : 'tinted_glass');
  for (let h = 0; h < H; h++) for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) {
    const ex = Math.abs(dx) === w, ez = Math.abs(dz) === w;
    if (!ex && !ez) { put(cx + dx, Y + h, cz + dz, h % 4 === 3 ? wall : AIR); continue; } // 4階ごとに床
    const corner = ex && ez;
    const door = h < 2 && dz === w && Math.abs(dx) <= 0;
    put(cx + dx, Y + h, cz + dz, door ? AIR : corner || h % 4 === 3 || h === 0 ? wall : (dx + dz) % 2 === 0 ? glass : wall);
  }
  for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) put(cx + dx, Y + H, cz + dz, wall);
  // 屋上の 赤い灯り（高いビル）
  if (H > 20) { put(cx, Y + H + 1, cz, id('iron_block')); put(cx, Y + H + 2, cz, id('redstone_lamp_on') || id('glowstone')); }
  // 1階に 住む人
  put(cx - w + 1, Y, cz - w + 1, id('straw_bed'));
  put(cx, Y + 2, cz, id('lantern'));
  plan.houses.push({ x: cx + 0.5, y: Y, z: cz + w + 1.5, job });
}

/** 公園：桜の木と ベンチと 池 */
function park(put: Put, cx: number, Y: number, cz: number, half: number, style: string) {
  const snowy = style === 'aomori' || style === 'sapporo';
  for (let dx = -half; dx <= half; dx++) for (let dz = -half; dz <= half; dz++) if (Math.hypot(dx, dz) < 1.6) put(cx + dx, Y - 1, cz + dz, id('water'));
  for (const [dx, dz] of [[-half + 1, -half + 1], [half - 1, half - 1], [-half + 1, half - 1], [half - 1, -half + 1]]) tree(put, cx + dx, Y, cz + dz, snowy ? 'apple' : 'sakura');
  for (let dx = -1; dx <= 1; dx++) put(cx + dx, Y, cz + half, id('planks_slab'));
}

function tree(put: Put, x: number, Y: number, z: number, kind: 'sakura' | 'apple' | 'pine') {
  const log = id(kind === 'sakura' ? 'cherry_log' : 'log'), lv = id(kind === 'sakura' ? 'cherry_leaves' : 'leaves');
  for (let h = 0; h < 4; h++) put(x, Y + h, z, log);
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let h = 3; h <= 5; h++) if (Math.abs(dx) + Math.abs(dz) + (h - 4) * (h - 4) <= 3 && !(dx === 0 && dz === 0 && h < 4)) put(x + dx, Y + h, z + dz, lv);
}

/** 鳥居（赤い2本の柱と 横木） */
function torii(put: Put, x: number, Y: number, z: number, axisX: boolean, size = 1) {
  const red = id('wata_red'), black = id('wata_black');
  const W = 2 * size, H = 4 * size;
  for (let h = 0; h <= H; h++) for (const s of [-W, W]) put(x + (axisX ? s : 0), Y + h, z + (axisX ? 0 : s), red);
  for (let k = -W - 1; k <= W + 1; k++) { put(x + (axisX ? k : 0), Y + H + 1, z + (axisX ? 0 : k), black); if (Math.abs(k) <= W) put(x + (axisX ? k : 0), Y + H - 1, z + (axisX ? 0 : k), red); }
}

type Landmark = (put: Put, x: number, Y: number, z: number, half: number, plan: Plan) => void;
function landmark(style: string): Landmark | null {
  switch (style) {
    case 'kyoto': return (put, x, Y, z) => { pagoda(put, x, Y, z); torii(put, x, Y, z + 5, true); tree(put, x - 4, Y, z - 4, 'sakura'); tree(put, x + 4, Y, z - 4, 'sakura'); };
    case 'osaka': return (put, x, Y, z) => castle(put, x, Y, z, 'concrete_white', 'concrete_green', true);
    case 'tokyo': return (put, x, Y, z) => tower(put, x, Y, z, 56, 'concrete_orange', 'concrete_white');
    case 'hiroshima': return (put, x, Y, z, half) => { for (let dx = -half; dx <= half; dx++) for (let dz = -half; dz <= half; dz++) { put(x + dx, Y - 1, z + dz, id('water')); put(x + dx, Y - 2, z + dz, id('sand')); } torii(put, x, Y - 1, z, true, 1); };
    case 'aomori': return (put, x, Y, z) => { triangle(put, x, Y, z); };
    case 'sapporo': return (put, x, Y, z) => clockTower(put, x, Y, z);
    case 'matsuyama': return (put, x, Y, z) => castle(put, x, Y, z, 'concrete_white', 'blackstone', false);
    case 'fukuoka': return (put, x, Y, z) => tower(put, x, Y, z, 40, 'glass', 'concrete_white');
    case 'naha': return (put, x, Y, z) => gate(put, x, Y, z);
    case 'town': return (put, x, Y, z) => torii(put, x, Y, z, true);
    case 'izumo': return (put, x, Y, z) => { shrine(put, x, Y, z); torii(put, x, Y, z + 7, true, 1); };
  }
  return null;
}

/** 五重の塔（京都） */
function pagoda(put: Put, x: number, Y: number, z: number) {
  let y = Y;
  for (let f = 0; f < 5; f++) {
    const w = 2, eave = 3 - (f > 2 ? 1 : 0);
    for (let h = 0; h < 3; h++) for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) put(x + dx, y + h, z + dz, Math.abs(dx) === w || Math.abs(dz) === w ? (h === 1 && (dx === 0 || dz === 0) ? id('wata_red') : id('dark_planks')) : AIR);
    for (let dx = -eave; dx <= eave; dx++) for (let dz = -eave; dz <= eave; dz++) put(x + dx, y + 3, z + dz, id('deepslate_bricks'));
    y += 4;
  }
  for (let h = 0; h < 4; h++) put(x, y + h, z, id('gold_block'));
}

/** お城（大阪・松山）：石垣の上に 白いかべと 屋根の段、金の かざり */
function castle(put: Put, x: number, Y: number, z: number, wallK: string, roofK: string, gold: boolean) {
  const stone = id('stone_bricks'), wall = id(wallK), roof = id(roofK);
  for (let h = 0; h < 5; h++) { const w = 6 - Math.floor(h / 2); for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) put(x + dx, Y + h, z + dz, stone); }
  let y = Y + 5;
  for (let f = 0; f < 3; f++) {
    const w = 4 - f;
    for (let h = 0; h < 3; h++) for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) put(x + dx, y + h, z + dz, Math.abs(dx) === w || Math.abs(dz) === w ? (h === 1 && (dx + dz) % 2 === 0 ? id('glass_pane') : wall) : AIR);
    for (let dx = -w - 1; dx <= w + 1; dx++) for (let dz = -w - 1; dz <= w + 1; dz++) put(x + dx, y + 3, z + dz, roof);
    y += 4;
  }
  if (gold) { put(x - 1, y, z, id('gold_block')); put(x + 1, y, z, id('gold_block')); }
  put(x, y, z, roof);
  // 入口の階段（石垣に 穴）
  for (let h = 0; h < 5; h++) for (let dz = 3; dz <= 7; dz++) put(x, Y + h, z + dz, h <= dz - 3 ? stone : AIR);
}

/** 電波塔（東京・福岡）：下は 4本足、上へ 細くなる */
function tower(put: Put, x: number, Y: number, z: number, H: number, a: string, b: string) {
  for (let h = 0; h < H; h++) {
    const w = Math.max(0, Math.round(4 * (1 - h / (H * 0.7))));
    const k = id(Math.floor(h / 6) % 2 ? b : a);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(x + sx * w, Y + h, z + sz * w, k);
    if (h % 6 === 0 && w > 0) for (let d = -w; d <= w; d++) { put(x + d, Y + h, z - w, k); put(x + d, Y + h, z + w, k); put(x - w, Y + h, z + d, k); put(x + w, Y + h, z + d, k); }
    if (w === 0) put(x, Y + h, z, k);
    if (h === Math.floor(H * 0.45)) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) put(x + dx, Y + h, z + dz, id('glass')); // 展望台
  }
  put(x, Y + H, z, id('glowstone'));
}

/** 三角のビル（青森）：ガラスの 三角形 */
function triangle(put: Put, x: number, Y: number, z: number) {
  for (let h = 0; h < 16; h++) { const w = Math.floor((16 - h) / 2.2); for (let dx = -w; dx <= w; dx++) { put(x + dx, Y + h, z - 1, id(h % 3 ? 'glass' : 'concrete_white')); put(x + dx, Y + h, z + 1, id(h % 3 ? 'glass' : 'concrete_white')); put(x + dx, Y + h, z, AIR); } }
  // リンゴの木
  for (const [dx, dz] of [[-4, 4], [4, 4], [0, 5]]) tree(put, x + dx, Y, z + dz, 'apple');
}

/** 時計台（札幌）：白い板の 建物と 赤い屋根、時計 */
function clockTower(put: Put, x: number, Y: number, z: number) {
  for (let h = 0; h < 5; h++) for (let dx = -4; dx <= 4; dx++) for (let dz = -3; dz <= 3; dz++) put(x + dx, Y + h, z + dz, Math.abs(dx) === 4 || Math.abs(dz) === 3 ? (h === 2 && dx % 2 === 0 ? id('glass_pane') : id('birch_planks')) : AIR);
  for (let dx = -5; dx <= 5; dx++) for (let dz = -4; dz <= 4; dz++) put(x + dx, Y + 5, z + dz, id('wata_red'));
  for (let h = 6; h < 11; h++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(x + dx, Y + h, z + dz, id('birch_planks'));
  put(x, Y + 8, z + 2, id('gold_block')); // 時計の 文字ばん
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) put(x + dx, Y + 11, z + dz, id('wata_red'));
  put(x, Y + 12, z, id('wata_red'));
  put(x, Y + 0, z + 3, AIR); put(x, Y + 1, z + 3, AIR);
}

/** 赤い門（那覇）：赤い柱と 赤い かわらの屋根 */
function gate(put: Put, x: number, Y: number, z: number) {
  for (let h = 0; h < 5; h++) for (const dx of [-4, -1, 1, 4]) put(x + dx, Y + h, z, id('wata_red'));
  for (let dx = -5; dx <= 5; dx++) for (let dz = -1; dz <= 1; dz++) { put(x + dx, Y + 5, z + dz, id('terracotta_red')); if (Math.abs(dx) <= 3) put(x + dx, Y + 6, z + dz, id('terracotta_red')); }
  for (const dx of [-3, 3]) put(x + dx, Y, z + 2, id('wata_yellow')); // シーサー
}

/** 大きな お社（出雲）：高い床の上の 社と、太い しめなわ。床の まん中が 宝の台 */
function shrine(put: Put, x: number, Y: number, z: number) {
  const post = id('dark_planks'), wall = id('planks'), roof = id('deepslate_bricks'), rope = id('wata_yellow');
  const F = 4; // 床の高さ
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [0, -3], [0, 3], [-3, 0], [3, 0], [0, 0]]) for (let h = 0; h < F; h++) put(x + dx, Y + h, z + dz, post);
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) put(x + dx, Y + F, z + dz, id('planks'));
  for (let h = 1; h <= 4; h++) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const e = Math.abs(dx) === 3 || Math.abs(dz) === 3;
    put(x + dx, Y + F + h, z + dz, e ? (dz === 3 && Math.abs(dx) <= 1 && h <= 2 ? AIR : Math.abs(dx) === 3 && Math.abs(dz) === 3 ? post : wall) : AIR);
  }
  for (let k = 0; k <= 3; k++) for (let dx = -4 + k; dx <= 4 - k; dx++) for (let dz = -4; dz <= 4; dz++) put(x + dx, Y + F + 5 + k, z + dz, roof);
  // しめなわ（入口の上）
  for (let dx = -2; dx <= 2; dx++) { put(x + dx, Y + F + 3, z + 4, rope); if (dx % 2 === 0) put(x + dx, Y + F + 2, z + 4, rope); }
  // 階段
  for (let k = 0; k < F; k++) put(x, Y + k, z + 4 + F - k, id('planks_slab') ) ;
  for (let k = 0; k < F; k++) for (let h = 0; h < k; h++) put(x, Y + h, z + 4 + F - k, id('planks'));
  // 宝の台
  put(x, Y + F + 1, z, id('gold_block'));
}

/** 出雲の お社の 宝の台のとなり（ヤマタノオロチを たおすと ここに 宝箱が出る）。名物の場所から決まる */
export const ALTAR_OFFSET: [number, number, number] = [0, 5, -1];
