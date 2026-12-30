// 村・砂漠のピラミッド・見張りの塔・沼の小屋（72 章）。本家の建物に合わせた形（名前と細かい形はオリジナル）
// 場所はシードと区画で決まる。チャンクを作るたびに、そのチャンクに重なる部分だけを書き込む（31 章の遺跡と同じやり方）
import { B, CHUNK, SEA } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { rngFor } from '../core/rng';
import type { Chunk } from './chunk';
import type { SiteTerrain } from './sites';
import { CITIES, FUJI, buildCity, cityNear, type City } from './japan';
import { buildFuji } from './fuji';

export type StructKind = 'village' | 'pyramid' | 'outpost' | 'hut' | 'mansion' | 'monument' | 'trial';
export interface Struct { kind: StructKind; x: number; y: number; z: number; style: string }
/** 村の家：入口（住人が立つ所）と住人の仕事 */
export interface House { x: number; y: number; z: number; job: string }

const V = B.villages;
const P = { village: V.village, pyramid: V.pyramid, outpost: V.outpost, hut: V.hut, mansion: V.mansion, monument: V.monument, trial: V.trial } as const;
const id = (k: string) => blockId(k);

const cache = new WeakMap<SiteTerrain, Map<string, Struct | null>>();
export function structIn(t: SiteTerrain, kind: StructKind, rx: number, rz: number): Struct | null {
  let m = cache.get(t);
  if (!m) { m = new Map(); cache.set(t, m); }
  const key = kind + rx + ',' + rz;
  if (m.has(key)) return m.get(key)!;
  const p = P[kind];
  const r = rngFor(t.seed, 'struct', kind, rx, rz);
  let s: Struct | null = null;
  if (r() < p.chance) {
    const x = rx * p.region + p.margin + Math.floor(r() * (p.region - 2 * p.margin));
    const z = rz * p.region + p.margin + Math.floor(r() * (p.region - 2 * p.margin));
    const h = t.heightAt(x, z);
    const b = t.biomeAt(x, z, h);
    const [sx, sz] = t.spawnChunk();
    const nearSpawn = Math.hypot(x - (sx * CHUNK + 8), z - (sz * CHUNK + 8)) < 40;
    if (cityNear(x, z, 60) || Math.hypot(x - FUJI.x, z - FUJI.z) < B.fuji.radius + 30) { m.set(key, null); return null; } // 日本列島の都市・富士山とは 重ならない（96・105 章）
    if (p.biomes.includes(b) && (kind === 'hut' || kind === 'trial' || (kind === 'monument' ? h < SEA - 12 : h > SEA)) && !nearSpawn) s = { kind, x, y: kind === 'trial' ? V.trial.y : h, z, style: b };
  }
  m.set(key, s);
  return s;
}

export function structsNear(t: SiteTerrain, kind: StructKind, x: number, z: number, regions = 1): Struct[] {
  const p = P[kind];
  const rx = Math.floor(x / p.region), rz = Math.floor(z / p.region);
  const out: Struct[] = [];
  for (let a = -regions; a <= regions; a++) for (let b = -regions; b <= regions; b++) { const s = structIn(t, kind, rx + a, rz + b); if (s) out.push(s); }
  return out.sort((u, v) => Math.hypot(u.x - x, u.z - z) - Math.hypot(v.x - x, v.z - z));
}

/** 建物の形（ブロックの一覧）。一度作ったら覚えておく */
export interface Plan { cells: Map<string, number>; houses: House[]; chests: string[]; /** 試練の間のスポナーと宝物庫（90 章） */ spawners?: string[]; vaults?: string[]; /** 96 章：都市の名物の場所 */ landmark?: [number, number, number]; minX: number; maxX: number; minZ: number; maxZ: number }
const plans = new WeakMap<SiteTerrain, Map<string, Plan>>();

function hashN(a: number, b: number, c: number): number {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function planOf(t: SiteTerrain, s: Struct): Plan {
  let pm = plans.get(t);
  if (!pm) { pm = new Map(); plans.set(t, pm); }
  const k = `${s.kind}${s.x},${s.z}`;
  let p = pm.get(k);
  if (p) return p;
  p = { cells: new Map(), houses: [], chests: [], minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  const plan = p;
  const put = (x: number, y: number, z: number, b: number) => {
    plan.cells.set(`${x},${y},${z}`, b);
    if (x < plan.minX) plan.minX = x; if (x > plan.maxX) plan.maxX = x;
    if (z < plan.minZ) plan.minZ = z; if (z > plan.maxZ) plan.maxZ = z;
  };
  const r = rngFor(t.seed, 'plan', s.kind, s.x, s.z);
  if (s.kind === 'village') buildVillage(t, s, put, r, plan);
  else if (s.kind === 'pyramid') buildPyramid(s, put, plan);
  else if (s.kind === 'outpost') buildOutpost(t, s, put, plan);
  else if (s.kind === 'mansion') buildMansion(t, s, put, r, plan);
  else if (s.kind === 'monument') buildMonument(s, put, plan);
  else if (s.kind === 'trial') buildTrial(t, s, put, r, plan);
  else buildHut(t, s, put);
  pm.set(k, plan);
  return plan;
}

type Put = (x: number, y: number, z: number, b: number) => void;

/** 地面をならす：(x,z) の 高さ y より上を空け、下を土台で埋める */
function ground(t: SiteTerrain, put: Put, x: number, z: number, y: number, top: number, fill: number) {
  const h = t.heightAt(x, z);
  for (let yy = Math.min(h, y - 1); yy >= y - 4 && yy > 1; yy--) put(x, yy, z, fill);
  for (let yy = y - 1; yy > h; yy--) put(x, yy, z, fill);
  put(x, y - 1, z, top);
  for (let yy = y; yy <= Math.max(h, y) + 8; yy++) put(x, yy, z, AIR);
}

function buildVillage(t: SiteTerrain, s: Struct, put: Put, r: () => number, plan: Plan) {
  const desert = s.style === 'desert', snowy = s.style === 'snowy' || s.style === 'taiga';
  const wall = id(desert ? 'sandstone' : snowy ? 'spruce_planks' : 'planks');
  const post = id(desert ? 'smooth_stone' : snowy ? 'spruce_log' : 'log');
  const roof = id(desert ? 'sandstone_slab' : 'planks_slab');
  const floor = id(desert ? 'smooth_stone' : 'cobblestone');
  const path = id(desert ? 'smooth_stone' : 'gravel');
  const topGround = id(desert ? 'sand' : snowy ? 'snowy_grass' : 'grass');
  const Y = s.y + 1;
  // 道：まん中から4方向
  const L = V.village.path;
  for (let i = -L; i <= L; i++) for (let w = -1; w <= 1; w++) {
    for (const [x, z] of [[s.x + i, s.z + w], [s.x + w, s.z + i]]) { const h = t.heightAt(x, z); put(x, Math.max(h, SEA), z, path); for (let yy = Math.max(h, SEA) + 1; yy <= Math.max(h, SEA) + 4; yy++) put(x, yy, z, AIR); }
  }
  // まん中の井戸
  for (let dx = -2; dx <= 1; dx++) for (let dz = -2; dz <= 1; dz++) {
    const x = s.x + dx, z = s.z + dz, edge = dx === -2 || dx === 1 || dz === -2 || dz === 1;
    ground(t, put, x, z, Y, floor, floor);
    put(x, Y - 1, z, edge ? floor : id('water'));
    put(x, Y - 2, z, edge ? floor : id('water'));
    if (edge) put(x, Y, z, floor);
    if ((dx === -2 || dx === 1) && (dz === -2 || dz === 1)) { put(x, Y + 1, z, id('fence')); put(x, Y + 2, z, id('fence')); }
    put(x, Y + 3, z, roof);
  }
  // 家と畑：道の両側に並べる
  const slots: [number, number, number, number][] = []; // x, z, 道の方向の向き dx,dz（入口が道を向く）
  for (const d of [6, 13]) for (const sign of [-1, 1]) {
    slots.push([s.x + d * sign, s.z - 5, 0, 1], [s.x + d * sign, s.z + 5, 0, -1], [s.x - 5, s.z + d * sign, 1, 0], [s.x + 5, s.z + d * sign, -1, 0]);
  }
  const jobs = ['farmer', 'librarian', 'smith', 'fisher', 'shepherd'];
  let n = 0, farms = 0;
  for (const [hx, hz, fx, fz] of slots) {
    const pick = r();
    if (pick < 0.3) continue; // 空き地
    if (pick < 0.45 && farms < 2) { buildFarm(t, put, hx, hz, desert); farms++; continue; }
    const job = jobs[n % jobs.length];
    n++;
    buildHouse(t, put, plan, hx, hz, fx, fz, { wall, post, roof, floor, topGround }, job);
  }
  // 街灯
  for (const [x, z] of [[s.x + 3, s.z + 3], [s.x - 4, s.z - 4], [s.x + 10, s.z + 2], [s.x - 10, s.z - 2]]) {
    const h = t.heightAt(x, z); if (h < SEA) continue;
    put(x, h + 1, z, id('fence')); put(x, h + 2, z, id('fence')); put(x, h + 3, z, id('lantern'));
  }
}

function buildFarm(t: SiteTerrain, put: Put, cx: number, cz: number, desert: boolean) {
  const y = t.heightAt(cx, cz);
  const crops = ['wheat_7', 'carrot_7', 'potato_7', 'beetroot_7'];
  const crop = id(crops[Math.floor(hashN(cx, cz, 3) * crops.length)]);
  for (let dx = -3; dx <= 3; dx++) for (let dz = -2; dz <= 2; dz++) {
    const x = cx + dx, z = cz + dz, edge = Math.abs(dx) === 3 || Math.abs(dz) === 2;
    ground(t, put, x, z, y + 1, id(desert ? 'sand' : 'dirt'), id('dirt'));
    if (edge) { put(x, y, z, id(desert ? 'sandstone' : 'log')); continue; }
    if (dx === 0) { put(x, y, z, id('water')); continue; }
    put(x, y, z, id('farmland'));
    put(x, y + 1, z, crop);
  }
}

function buildHouse(t: SiteTerrain, put: Put, plan: Plan, cx: number, cz: number, fx: number, fz: number, m: { wall: number; post: number; roof: number; floor: number; topGround: number }, job: string) {
  const y = Math.max(t.heightAt(cx, cz), SEA) + 1;
  const R = 2; // 5×5 の家（中は 3×3）
  for (let dx = -R - 1; dx <= R + 1; dx++) for (let dz = -R - 1; dz <= R + 1; dz++) ground(t, put, cx + dx, cz + dz, y, m.topGround, id('dirt'));
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const x = cx + dx, z = cz + dz;
    put(x, y - 1, z, m.floor);
    const edgeX = Math.abs(dx) === R, edgeZ = Math.abs(dz) === R;
    for (let h = 0; h < 4; h++) {
      if (edgeX && edgeZ) { put(x, y + h, z, m.post); continue; }
      if (edgeX || edgeZ) {
        // 入口：道を向いた面のまん中（2マス）
        const front = (fx !== 0 && dx === fx * R && dz === 0) || (fz !== 0 && dz === fz * R && dx === 0);
        if (front && h < 2) { put(x, y + h, z, AIR); continue; }
        // まど
        const mid = (edgeX && dz === 0) || (edgeZ && dx === 0);
        put(x, y + h, z, mid && h === 1 ? id('glass_pane') : m.wall);
        continue;
      }
      put(x, y + h, z, AIR);
    }
    put(x, y + 4, z, m.roof);
  }
  // 中の物：仕事で変わる
  const ix = cx - fx, iz = cz - fz; // 入口の反対側
  put(ix, y, iz, id('straw_bed'));
  const side = (a: number, b: number): [number, number] => [cx + (fz !== 0 ? a : b), cz + (fz !== 0 ? b : a)];
  const [ax, az] = side(1, -fx - fz); const [bx, bz] = side(-1, -fx - fz);
  const station: Record<string, [number, number]> = { farmer: [id('crafting_table'), id('chest')], librarian: [id('bookshelf'), id('bookshelf')], smith: [id('furnace'), id('anvil')], fisher: [id('barrel'), id('chest')], shepherd: [id('wata_block'), id('chest')] };
  const [s1, s2] = station[job] ?? [id('crafting_table'), id('chest')];
  put(ax, y, az, s1); put(bx, y, bz, s2);
  if (s2 === id('chest')) plan.chests.push(`${bx},${y},${bz}`);
  put(cx, y + 3, cz, id('lantern'));
  plan.houses.push({ x: cx + fx * (R + 1) + 0.5, y, z: cz + fz * (R + 1) + 0.5, job });
}

/** 砂漠のピラミッド：中のまん中の模様の下に深い穴、底に宝箱4つ。床の下に爆弾9つ（本家と同じ形。ふむ板は無い） */
function buildPyramid(s: Struct, put: Put, plan: Plan) {
  const Y = s.y + 1, ss = id('sandstone');
  for (let k = 0; k <= 10; k++) {
    const R = 10 - k;
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
      const inner = Math.abs(dx) < R - 1 && Math.abs(dz) < R - 1 && k < 6 && R > 4;
      put(s.x + dx, Y + k, s.z + dz, inner ? AIR : ss);
    }
  }
  for (let dx = -10; dx <= 10; dx++) for (let dz = -10; dz <= 10; dz++) for (let y = Y - 1; y >= Y - 4; y--) put(s.x + dx, y, s.z + dz, ss);
  // 入口（北）
  for (let dz = -10; dz <= -7; dz++) for (let dx = -1; dx <= 1; dx++) for (let h = 0; h < 3; h++) put(s.x + dx, Y + h, s.z + dz, AIR);
  // 床の模様
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) put(s.x + dx, Y - 1, s.z + dz, Math.abs(dx) + Math.abs(dz) <= 2 ? id('terracotta_orange') : ss);
  put(s.x, Y - 1, s.z, id('terracotta_blue'));
  // 穴と宝の部屋
  const bottom = Y - 14;
  for (let y = bottom + 1; y < Y - 1; y++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(s.x + dx, y, s.z + dz, AIR);
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
    const edge = Math.abs(dx) === 3 || Math.abs(dz) === 3;
    for (let y = bottom; y <= bottom + 3; y++) put(s.x + dx, y, s.z + dz, edge || y === bottom ? ss : AIR);
  }
  for (const [dx, dz] of [[0, -2], [0, 2], [-2, 0], [2, 0]]) { put(s.x + dx, bottom + 1, s.z + dz, id('chest')); plan.chests.push(`${s.x + dx},${bottom + 1},${s.z + dz}`); }
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(s.x + dx, bottom - 1, s.z + dz, id('bomb'));
  // あやしい砂（89 章）：宝の部屋の床の すみ。はけで ほると 宝が出る
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) put(s.x + dx, bottom, s.z + dz, id('suspicious_sand'));
}

/** 森の洋館（90 章）：黒い板材と丸石の 2階建て。中に宝箱、ヨビダシ術師とマサカリ兵が住む */
function buildMansion(t: SiteTerrain, s: Struct, put: Put, r: () => number, plan: Plan) {
  const Y = Math.max(s.y, SEA) + 1, W = 14, D = 10, H = 6;
  const wall = id('dark_planks'), post = id('log'), base = id('cobblestone'), roof = id('dark_planks'), win = id('glass_pane'), floor = id('birch_planks');
  for (let dx = -W - 1; dx <= W + 1; dx++) for (let dz = -D - 1; dz <= D + 1; dz++) ground(t, put, s.x + dx, s.z + dz, Y, base, base);
  for (let fl = 0; fl < 2; fl++) {
    const y0 = Y + fl * H;
    for (let dx = -W; dx <= W; dx++) for (let dz = -D; dz <= D; dz++) {
      const x = s.x + dx, z = s.z + dz, ex = Math.abs(dx) === W, ez = Math.abs(dz) === D, inner = dx % 7 === 0 && !ex;
      put(x, y0 - 1, z, fl === 0 ? base : floor);
      for (let h = 0; h < H - 1; h++) {
        let b = AIR;
        if (ex && ez) b = post;
        else if (ex || ez) b = h >= 1 && h <= 2 && (dx + dz) % 3 === 0 ? win : wall;
        else if (inner && Math.abs(dz) > 1) b = wall; // 部屋のしきり（まん中は通れる）
        put(x, y0 + h, z, b);
      }
    }
  }
  // 屋根
  for (let k = 0; k <= D + 1; k++) for (let dx = -W - 1; dx <= W + 1; dx++) for (const sg of [-1, 1]) put(s.x + dx, Y + 2 * H - 1 + Math.floor(k / 2), s.z + sg * (D + 1 - k), roof);
  // 入口・階段（はしご）
  for (let h = 0; h < 3; h++) { put(s.x, Y + h, s.z - D, AIR); put(s.x + 1, Y + h, s.z - D, AIR); }
  for (let h = 0; h < H + 1; h++) put(s.x + 2, Y + h, s.z + D - 1, id('ladder_s'));
  put(s.x + 2, Y + H - 1, s.z + D - 1, id('ladder_s'));
  for (let dz = D - 3; dz <= D - 1; dz++) put(s.x + 2, Y + H - 1, s.z + dz, AIR);
  // 宝箱：各部屋に1つずつ
  for (const [dx, fl] of [[-10, 0], [10, 0], [-10, 1], [10, 1], [-3, 1], [4, 1]]) { const x = s.x + dx, z = s.z + D - 2, y = Y + fl * H; put(x, y, z, id('chest')); plan.chests.push(`${x},${y},${z}`); }
  // かざり：じゅうたん代わりの羊毛と ランタン
  for (let dx = -W + 2; dx <= W - 2; dx += 4) { put(s.x + dx, Y + H - 2, s.z, id('lantern')); put(s.x + dx, Y + 2 * H - 2, s.z, id('lantern')); }
  for (let dx = -2; dx <= 2; dx++) for (let dz = -3; dz <= 3; dz++) put(s.x + dx, Y + H - 1, s.z + dz, id('wata_red'));
  plan.houses.push({ x: s.x + 0.5, y: Y, z: s.z + 0.5, job: 'mansion' });
  void r;
}

/** 海底神殿（90 章）：海の底の プリズマリンの大きな建物。まん中に金ブロック、すみに スポンジの部屋 */
function buildMonument(s: Struct, put: Put, plan: Plan) {
  const Yb = Math.max(4, s.y - 1), R = 14, H = 10;
  const pr = id('prismarine'), br = id('prismarine_bricks'), dk = id('dark_prismarine'), la = id('sea_lantern'), wa = id('water');
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const x = s.x + dx, z = s.z + dz, ax = Math.abs(dx), az = Math.abs(dz), edge = ax === R || az === R;
    put(x, Yb, z, br);
    for (let h = 1; h <= H; h++) {
      const roofH = H - Math.floor(Math.max(ax, az) / 3);
      let b = wa;
      if (h > roofH) b = wa;
      else if (h === roofH) b = (dx + dz) % 4 === 0 ? la : pr;
      else if (edge) b = h === 2 && (ax < 3 || az < 3) ? wa : br; // 入口
      else if ((ax === 7 || az === 7) && h < roofH - 1 && !(ax < 2 || az < 2)) b = br;
      put(x, Yb + h, z, b);
    }
  }
  // まん中の宝：金ブロック8こ（本家と同じ数）を 暗いプリズマリンで かこむ
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let h = 1; h <= 3; h++) {
    const shell = Math.abs(dx) === 2 || Math.abs(dz) === 2 || h === 3;
    put(s.x + dx, Yb + h, s.z + dz, shell ? dk : h === 1 || h === 2 ? (h === 1 && Math.abs(dx) <= 1 && Math.abs(dz) <= 1 && !(dx === 0 && dz === 0) ? id('gold_block') : wa) : wa);
  }
  put(s.x, Yb + 4, s.z, la);
  // スポンジの部屋（すみ）
  for (const [sx, sz] of [[-10, -10], [10, 10]]) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) put(s.x + sx + dx, Yb + 1, s.z + sz + dz, id('wet_sponge'));
  plan.houses.push({ x: s.x + 0.5, y: Yb + 2, z: s.z + 0.5, job: 'monument' });
}

/** 試練の間（90 章）：地下の 凝灰岩レンガと銅の部屋。試練のスポナーが4つ、宝物庫が2つ */
function buildTrial(t: SiteTerrain, s: Struct, put: Put, r: () => number, plan: Plan) {
  const Y = s.y, R = 11, H = 7;
  const tb = id('tuff_bricks'), cu = id('copper_block'), gt = id('gray_tuff');
  plan.spawners = []; plan.vaults = [];
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const x = s.x + dx, z = s.z + dz, edge = Math.abs(dx) === R || Math.abs(dz) === R;
    put(x, Y - 1, z, (dx + dz) % 2 === 0 ? tb : gt);
    put(x, Y + H, z, Math.abs(dx) % 5 === 0 && Math.abs(dz) % 5 === 0 ? cu : tb);
    for (let h = 0; h < H; h++) put(x, Y + h, z, edge ? (h === 0 || h === H - 1 ? cu : tb) : AIR);
  }
  // まん中の柱と台
  for (let h = 0; h < H; h++) put(s.x, Y + h, s.z, h === 3 ? id('lantern') : cu);
  for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) { const k = `${s.x + dx},${Y},${s.z + dz}`; put(s.x + dx, Y, s.z + dz, id('trial_spawner')); plan.spawners.push(k); }
  for (const [dx, dz] of [[0, -9], [0, 9]]) { const k = `${s.x + dx},${Y},${s.z + dz}`; put(s.x + dx, Y, s.z + dz, id('vault')); plan.vaults.push(k); }
  for (const [dx, dz] of [[-9, 0], [9, 0]]) { const x = s.x + dx, z = s.z + dz; put(x, Y, z, id('chest')); plan.chests.push(`${x},${Y},${z}`); }
  // 地上へ のびる 階段の穴（はしご）
  const top = t.heightAt(s.x + R - 1, s.z);
  for (let y = Y; y <= top; y++) { put(s.x + R - 1, y, s.z, id('ladder_w')); if (y >= Y + H) put(s.x + R, y, s.z, tb); }
  void r;
}

/** 見張りの塔：丸石の土台に トウヒの板の塔。中にはしご、上に宝箱 */
function buildOutpost(t: SiteTerrain, s: Struct, put: Put, plan: Plan) {
  const Y = Math.max(s.y, SEA) + 1, R = 3;
  for (let dx = -R - 1; dx <= R + 1; dx++) for (let dz = -R - 1; dz <= R + 1; dz++) ground(t, put, s.x + dx, s.z + dz, Y, id('cobblestone'), id('cobblestone'));
  const H = 18;
  for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) {
    const x = s.x + dx, z = s.z + dz, ex = Math.abs(dx) === R, ez = Math.abs(dz) === R;
    for (let h = 0; h < H; h++) {
      const floorH = h % 6 === 5;
      if (ex && ez) put(x, Y + h, z, id('spruce_log'));
      else if (ex || ez) put(x, Y + h, z, h % 6 === 2 && (dx === 0 || dz === 0) ? id('glass_pane') : id('spruce_planks'));
      else put(x, Y + h, z, floorH && !(dx === R - 1 && dz === 0) ? id('birch_planks') : AIR);
    }
    put(x, Y + H, z, id('spruce_planks'));
    if (ex || ez) put(x, Y + H + 1, z, id('fence'));
  }
  // 入口と はしご（東のかべの内がわ）
  put(s.x, Y, s.z - R, AIR); put(s.x, Y + 1, s.z - R, AIR);
  for (let h = 0; h <= H; h++) put(s.x + R - 1, Y + h, s.z, id('ladder_e'));
  put(s.x - 1, Y + H + 1, s.z + 1, id('chest'));
  plan.chests.push(`${s.x - 1},${Y + H + 1},${s.z + 1}`);
  put(s.x, Y + H + 1, s.z - 1, id('lantern'));
}

/** 沼の小屋：水の上に 丸太の足4本、トウヒの板の小屋 */
function buildHut(t: SiteTerrain, s: Struct, put: Put) {
  const Y = Math.max(s.y, SEA) + 3;
  for (const [dx, dz] of [[-2, -3], [2, -3], [-2, 3], [2, 3]]) for (let y = Math.min(t.heightAt(s.x + dx, s.z + dz), SEA - 1); y < Y; y++) put(s.x + dx, y, s.z + dz, id('spruce_log'));
  for (let dx = -2; dx <= 2; dx++) for (let dz = -3; dz <= 3; dz++) {
    const x = s.x + dx, z = s.z + dz, edge = Math.abs(dx) === 2 || Math.abs(dz) === 3;
    put(x, Y, z, id('spruce_planks'));
    for (let h = 1; h <= 3; h++) put(x, Y + h, z, edge && !(dz === -3 && dx === 0 && h < 3) ? (h === 2 && dz === 0 ? id('glass_pane') : id('spruce_planks')) : AIR);
    put(x, Y + 4, z, id('spruce_planks'));
  }
  put(s.x + 1, Y + 1, s.z + 2, id('crafting_table'));
  put(s.x - 1, Y + 1, s.z + 2, id('cobblestone_wall'));
  for (let dz = -6; dz <= -4; dz++) put(s.x, Y, s.z + dz, id('spruce_planks'));
}

/** チャンクに重なる建物を書き込む（木のあと） */
/** 日本列島の都市の形（96 章）。一度作ったら覚えておく */
export function cityPlan(t: SiteTerrain, c: City): Plan {
  let pm = plans.get(t);
  if (!pm) { pm = new Map(); plans.set(t, pm); }
  const k = 'city' + c.key;
  let p = pm.get(k);
  if (p) return p;
  p = { cells: new Map(), houses: [], chests: [], minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  const plan = p;
  buildCity(t, c, (x, y, z, b) => {
    plan.cells.set(`${x},${y},${z}`, b);
    if (x < plan.minX) plan.minX = x; if (x > plan.maxX) plan.maxX = x;
    if (z < plan.minZ) plan.minZ = z; if (z > plan.maxZ) plan.maxZ = z;
  }, plan);
  pm.set(k, plan);
  return plan;
}

/** 富士山の 山小屋・頂上（105 章）。一度作ったら覚えておく */
export function fujiPlan(t: SiteTerrain): Plan {
  let pm = plans.get(t);
  if (!pm) { pm = new Map(); plans.set(t, pm); }
  let p = pm.get('fuji');
  if (p) return p;
  p = { cells: new Map(), houses: [], chests: [], minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  const plan = p;
  buildFuji(t, (x, y, z, b) => {
    plan.cells.set(`${x},${y},${z}`, b);
    if (x < plan.minX) plan.minX = x; if (x > plan.maxX) plan.maxX = x;
    if (z < plan.minZ) plan.minZ = z; if (z > plan.maxZ) plan.maxZ = z;
  }, plan);
  pm.set('fuji', plan);
  return plan;
}

export function stampStructures(t: SiteTerrain, c: Chunk) {
  const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK;
  if (Math.abs(FUJI.x - (x0 + 8)) < B.fuji.radius + 16 && Math.abs(FUJI.z - (z0 + 8)) < B.fuji.radius + 16) {
    const p = fujiPlan(t);
    if (!(p.maxX < x0 || p.minX >= x0 + CHUNK || p.maxZ < z0 || p.minZ >= z0 + CHUNK)) for (const [k, b] of p.cells) {
      const [x, y, z] = k.split(',').map(Number);
      if (x < x0 || x >= x0 + CHUNK || z < z0 || z >= z0 + CHUNK || y < 1 || y > 126) continue;
      c.set(x - x0, y, z - z0, b);
    }
  }
  for (const city of CITIES) {
    if (Math.abs(city.x - (x0 + 8)) > city.size + 24 || Math.abs(city.z - (z0 + 8)) > city.size + 24) continue;
    for (const [k, b] of cityPlan(t, city).cells) {
      const [x, y, z] = k.split(',').map(Number);
      if (x < x0 || x >= x0 + CHUNK || z < z0 || z >= z0 + CHUNK || y < 1 || y > 126) continue;
      c.set(x - x0, y, z - z0, b);
    }
  }
  for (const kind of ['village', 'pyramid', 'outpost', 'hut', 'mansion', 'monument', 'trial'] as const) {
    for (const s of structsNear(t, kind, x0 + 8, z0 + 8, 1)) {
      if (Math.abs(s.x - (x0 + 8)) > 64 || Math.abs(s.z - (z0 + 8)) > 64) continue;
      const p = planOf(t, s);
      if (p.maxX < x0 || p.minX >= x0 + CHUNK || p.maxZ < z0 || p.minZ >= z0 + CHUNK) continue;
      for (const [k, b] of p.cells) {
        const [x, y, z] = k.split(',').map(Number);
        if (x < x0 || x >= x0 + CHUNK || z < z0 || z >= z0 + CHUNK || y < 1 || y > 126) continue;
        c.set(x - x0, y, z - z0, b);
      }
    }
  }
}

/** その場所のチェストの中身の表（無ければ null） */
export function structChestTable(t: SiteTerrain, x: number, y: number, z: number): 'village_chest' | 'pyramid_chest' | 'outpost_chest' | 'mansion_chest' | 'trial_chest' | null {
  const ct = cityNear(x, z, 4);
  if (ct && cityPlan(t, ct).chests.includes(`${x},${y},${z}`)) return 'village_chest';
  for (const kind of ['village', 'pyramid', 'outpost', 'mansion', 'trial'] as const) {
    for (const s of structsNear(t, kind, x, z, 1)) {
      if (Math.hypot(s.x - x, s.z - z) > 40) continue;
      if (planOf(t, s).chests.includes(`${x},${y},${z}`)) return `${kind}_chest` as 'village_chest';
    }
  }
  return null;
}
