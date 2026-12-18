// 地上の遺跡「風化の神殿」と地底都市「ふかやみの都」（31 章）
// 場所はシードと区画の番号で決まる。チャンクを作るたびに、そのチャンクに重なる部分だけを書き込む
import { B, CHUNK, SEA } from '../core/balance';
import { AIR, blockId, isSolid } from '../core/registry';
import { rngFor } from '../core/rng';
import type { Chunk } from './chunk';

export type SiteKind = 'ruin' | 'city' | 'mine' | 'sea' | 'sky';
export interface Site { kind: SiteKind; x: number; y: number; z: number }

/** 地形の高さとバイオームを教えてくれるもの（TerrainGenerator） */
export interface SiteTerrain {
  readonly seed: string;
  heightAt(x: number, z: number): number;
  biomeAt(x: number, z: number, h: number): string;
  spawnChunk(): [number, number];
}

const S = B.sites;
const R = S.ruin;
const C = S.city;
const MN = S.mine;
const SE = S.sea;
const SK = S.sky;
const PARAMS = { ruin: R, city: C, mine: MN, sea: SE, sky: SK } as const;
const ID = {
  brick: blockId('ruin_brick'),
  moss: blockId('mossy_ruin_brick'),
  deep: blockId('deep_brick'),
  rock: blockId('ancient_rock'),
  lamp: blockId('hikari_ishi'),
  chest: blockId('chest'),
  glass: blockId('glass'),
  cobble: blockId('cobblestone'),
  grass: blockId('grass'),
  log: blockId('log'),
  planks: blockId('planks'),
  diamond: blockId('diamond_ore'),
  kureria: blockId('kureria_ore'),
  stone: blockId('stone'),
  water: blockId('water'),
  seaBrick: blockId('sea_brick'),
  skyBrick: blockId('sky_brick'),
  cloud: blockId('cloud_stone'),
  kureriaBlock: blockId('kureria_block'),
  dirt: blockId('dirt'),
  tower: blockId('tower_brick'),
  stem: blockId('kinoko_stem'),
  cap: blockId('kinoko_cap'),
  bed: blockId('straw_bed'),
  orichalcum: blockId('orichalcum_ore'),
};
const MO = B.motif;

/** 場所から決まる 0〜1 の数（見た目のばらつき用。シードごとに変わる） */
function hash(seedNum: number, a: number, b: number, c = 0): number {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647) ^ seedNum;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function seedNumber(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return h | 0;
}

const cache = new WeakMap<SiteTerrain, Map<string, Site | null>>();

/** その区画の遺跡（なければ null） */
export function siteIn(t: SiteTerrain, kind: SiteKind, rx: number, rz: number): Site | null {
  let m = cache.get(t);
  if (!m) { m = new Map(); cache.set(t, m); }
  const key = kind + rx + ',' + rz;
  if (m.has(key)) return m.get(key)!;
  const P = PARAMS[kind];
  const r = rngFor(t.seed, 'site', kind, rx, rz);
  let site: Site | null = null;
  if (r() < P.chance) {
    const x = rx * P.region + P.margin + Math.floor(r() * (P.region - 2 * P.margin));
    const z = rz * P.region + P.margin + Math.floor(r() * (P.region - 2 * P.margin));
    const h = t.heightAt(x, z);
    if (kind === 'ruin') {
      const b = t.biomeAt(x, z, h);
      const [sx, sz] = t.spawnChunk();
      const nearSpawn = Math.hypot(x - (sx * CHUNK + 8), z - (sz * CHUNK + 8)) < 48; // スポーンの小屋と重ねない
      if (b !== 'ocean' && b !== 'beach' && h <= SEA + R.maxAboveSea && !nearSpawn) site = { kind, x, y: h, z };
    } else if (kind === 'city') { if (h > C.floorY + C.domeHeight + C.shell + 6) site = { kind, x, y: C.floorY, z }; } // 天井の上に地面が残る所だけ
    else if (kind === 'mine') { // 古代の坑道（33 章）。地底都市とは重ならないようにする
      const nearCity = sitesNear(t, 'city', x, z, 1).some((c) => Math.hypot(c.x - x, c.z - z) < C.radius + C.shell + MN.radius + 4);
      if (h > MN.floorY + 12 && !nearCity) site = { kind, x, y: MN.floorY, z };
    }
    else if (kind === 'sea') {
      // 沈んだ神殿（34 の 1章）：区画の中をいくつか調べて、一番深い海の底に置く
      // まわり（海溝のふち）も全部海である所だけ。川の下には置かない
      const openSea = (cx: number, cz: number) => {
        for (let a = 0; a < 12; a++) for (const rr of SE.seaCheck) {
          if (t.heightAt(Math.round(cx + Math.cos(a * Math.PI / 6) * rr), Math.round(cz + Math.sin(a * Math.PI / 6) * rr)) >= SEA - 1) return false;
        }
        return true;
      };
      // 区画の中を scanStep マスおきに全部調べて、条件に合う一番深い所を選ぶ
      let bx = x, bz = z, bh = 999;
      for (let sx = rx * P.region + P.margin; sx < (rx + 1) * P.region - P.margin; sx += SE.scanStep)
        for (let sz = rz * P.region + P.margin; sz < (rz + 1) * P.region - P.margin; sz += SE.scanStep) {
          const sh = t.heightAt(sx, sz);
          if (sh < bh && sh < SEA - SE.minDepth && openSea(sx, sz)) { bx = sx; bz = sz; bh = sh; }
        }
      // 海底から海溝を掘り下げ、その一番下（高さ floorY）に沈める。地底都市とは重ならないようにする
      const nearCity = sitesNear(t, 'city', bx, bz, 1).some((c) => Math.hypot(c.x - bx, c.z - bz) < C.radius + C.shell + SE.trenchRadius + 12);
      const nearMine = sitesNear(t, 'mine', bx, bz, 1).some((m) => Math.hypot(m.x - bx, m.z - bz) < MN.radius + SE.trenchRadius + 4);
      if (SEA - bh >= SE.minDepth && !nearCity && !nearMine) site = { kind, x: bx, y: SE.floorY, z: bz };
    }
    else {
      const [sx, sz] = t.spawnChunk();
      if (Math.hypot(x - (sx * CHUNK + 8), z - (sz * CHUNK + 8)) >= 48) site = { kind, x, y: SK.baseY, z }; // 天空の都（34 の 2章）
    }
  }
  m.set(key, site);
  return site;
}

/** (x,z) のまわりの遺跡を近い順に */
export function sitesNear(t: SiteTerrain, kind: SiteKind, x: number, z: number, regions: number = S.compassRegions): Site[] {
  const P = PARAMS[kind];
  const rx0 = Math.floor(x / P.region), rz0 = Math.floor(z / P.region);
  const out: Site[] = [];
  for (let dz = -regions; dz <= regions; dz++)
    for (let dx = -regions; dx <= regions; dx++) {
      const s = siteIn(t, kind, rx0 + dx, rz0 + dz);
      if (s) out.push(s);
    }
  return out.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}

/** プレイヤーが遺跡の中にいれば、その遺跡（生き物を出すため。31 の 6章） */
export function siteAround(t: SiteTerrain, x: number, y: number, z: number): Site | null {
  const r = sitesNear(t, 'ruin', x, z, 1)[0];
  if (r && Math.hypot(r.x - x, r.z - z) < R.spawnRadius) return r;
  const c = sitesNear(t, 'city', x, z, 1)[0];
  if (c && Math.hypot(c.x - x, c.z - z) < C.spawnRadius && y < C.spawnMaxY && y > C.floorY - 2) return c;
  const m = sitesNear(t, 'mine', x, z, 1)[0];
  if (m && Math.hypot(m.x - x, m.z - z) < MN.spawnRadius && y < MN.spawnMaxY) return m;
  const se = sitesNear(t, 'sea', x, z, 1)[0];
  if (se && Math.hypot(se.x - x, se.z - z) < SE.spawnRadius && y < SEA + 2) return se;
  const sk = sitesNear(t, 'sky', x, z, 1)[0];
  if (sk && Math.hypot(sk.x - x, sk.z - z) < SK.spawnRadius && y > SK.spawnMinY) return sk;
  return null;
}

/** チャンクに重なる遺跡を探して書き込む */
function overlapping(t: SiteTerrain, kind: SiteKind, c: Chunk, reach: number): Site[] {
  const P = PARAMS[kind];
  const x0 = c.cx * CHUNK - reach, x1 = c.cx * CHUNK + CHUNK + reach;
  const z0 = c.cz * CHUNK - reach, z1 = c.cz * CHUNK + CHUNK + reach;
  const out: Site[] = [];
  for (let rz = Math.floor(z0 / P.region); rz <= Math.floor(z1 / P.region); rz++)
    for (let rx = Math.floor(x0 / P.region); rx <= Math.floor(x1 / P.region); rx++) {
      const s = siteIn(t, kind, rx, rz);
      if (s && s.x >= x0 && s.x < x1 && s.z >= z0 && s.z < z1) out.push(s);
    }
  return out;
}

/** 地底都市を書き込む（鉱石のあと） */
export function stampCities(t: SiteTerrain, c: Chunk) {
  const sn = seedNumber(t.seed);
  for (const s of overlapping(t, 'city', c, C.radius + C.shell + 1)) stampCity(c, s, sn);
}
/** 古代の坑道を書き込む（33 章。鉱石のあと、地底都市の前） */
export function stampMines(t: SiteTerrain, c: Chunk) {
  const sn = seedNumber(t.seed);
  for (const s of overlapping(t, 'mine', c, MN.radius + 2)) stampMine(c, s, sn);
}

const mod = (a: number, n: number) => ((a % n) + n) % n;
/** 坑道の中で空いている所か（dx,dz は中心から。y は床からの高さ 1〜） */
function mineOpen(sn: number, s: Site, dx: number, dz: number, h: number): boolean {
  if (Math.hypot(dx, dz) > MN.radius) return false;
  const g = MN.grid;
  const ci = Math.round(dx / g), cj = Math.round(dz / g);
  const ox = dx - ci * g, oz = dz - cj * g;
  if (ci === 0 && cj === 0 && Math.abs(ox) <= 4 && Math.abs(oz) <= 2) return h <= 4; // 小人の家（37 章）
  if (Math.abs(ox) <= 2 && Math.abs(oz) <= 2 && mineChamber(sn, s, ci, cj)) return h <= 4; // 部屋
  const inX = Math.abs(oz) <= 1, inZ = Math.abs(ox) <= 1; // 東西の通路・南北の通路
  return (inX || inZ) && h <= 3;
}
function mineChamber(sn: number, s: Site, ci: number, cj: number): boolean {
  if (ci === 0 && cj === 0) return true;
  return hash(sn, s.x + ci, s.z + cj, 120) < MN.chamberChance;
}

function stampMine(c: Chunk, s: Site, sn: number) {
  const F = s.y, g = MN.grid;
  for (let lz = 0; lz < CHUNK; lz++)
    for (let lx = 0; lx < CHUNK; lx++) {
      const wx = c.cx * CHUNK + lx, wz = c.cz * CHUNK + lz;
      const dx = wx - s.x, dz = wz - s.z;
      if (Math.hypot(dx, dz) > MN.radius + 1) continue;
      for (let h = 1; h <= 5; h++) {
        const y = F + h;
        if (mineOpen(sn, s, dx, dz, h)) { c.set(lx, y, lz, AIR); continue; }
        // 通路に面した壁：ダイヤとクレリアが見えやすい
        const face = mineOpen(sn, s, dx + 1, dz, h) || mineOpen(sn, s, dx - 1, dz, h) || mineOpen(sn, s, dx, dz + 1, h) || mineOpen(sn, s, dx, dz - 1, h);
        if (face && h <= 4 && isSolid(c.get(lx, y, lz))) {
          const k = hash(sn, wx, wz, y + 130);
          if (k < MN.diamondWall) c.set(lx, y, lz, ID.diamond);
          else if (k < MN.diamondWall + MN.kureriaWall) c.set(lx, y, lz, ID.kureria);
        }
      }
      const open = mineOpen(sn, s, dx, dz, 1);
      if (open && !isSolid(c.get(lx, F, lz))) c.set(lx, F, lz, ID.cobble); // 床
      const ci = Math.round(dx / g), cj = Math.round(dz / g), ox = dx - ci * g, oz = dz - cj * g;
      const room = (ci === 0 && cj === 0 && Math.abs(ox) <= 4 && Math.abs(oz) <= 2) || (Math.abs(ox) <= 2 && Math.abs(oz) <= 2 && mineChamber(sn, s, ci, cj));
      // 木の支え：通路の途中に supportEvery マスおき（交差点はのぞく）
      const along = Math.abs(oz) <= 1 && Math.abs(ox) > 2 ? dx : Math.abs(ox) <= 1 && Math.abs(oz) > 2 ? dz : null;
      if (!room && along !== null && mod(along, MN.supportEvery) === 0 && Math.hypot(dx, dz) < MN.radius - 1) {
        const side = Math.abs(oz) <= 1 && Math.abs(ox) > 2 ? oz : ox;
        if (Math.abs(side) === 1) for (let h = 1; h <= 3; h++) c.set(lx, F + h, lz, ID.log);
        c.set(lx, F + 4, lz, ID.planks);
      }
      // 明かり：交差点と部屋の天井
      if (ox === 0 && oz === 0 && Math.hypot(dx, dz) <= MN.radius) c.set(lx, F + (room ? 5 : 4), lz, ID.lamp);
      if (room && ox === 2 && oz === 2) c.set(lx, F + 1, lz, ID.chest);
      // 白雪姫（37 の 1章）：真ん中の部屋に小さなベッドが 7つ、まん中にテーブル
      if (ci === 0 && cj === 0 && oz === -2 && Math.abs(ox) <= 3) c.set(lx, F + 1, lz, ID.bed);
      if (ci === 0 && cj === 0 && ox === 0 && oz === 1) c.set(lx, F + 1, lz, ID.planks);
    }
}

/** 沈んだ神殿・天空の都を書き込む（34 章。木や遺跡のあと） */
export function stampSeaSky(t: SiteTerrain, c: Chunk) {
  const sn = seedNumber(t.seed);
  for (const s of overlapping(t, 'sea', c, SE.radius + 1)) stampSea(c, s, sn);
  for (const s of overlapping(t, 'sky', c, MO.towerDist + MO.towerRadius + 2)) { stampCraterTower(t, c, s, sn); stampSky(c, s, sn); }
}

/** ダームの塔の中心（天空の都の真下から東へ towerDist） */
export const towerPos = (s: Site) => ({ x: s.x + MO.towerDist, z: s.z });

/** イース（37 の 2章）：天空の都の真下に巨大な穴、ふちにダームの塔。中はらせん階段 */
function stampCraterTower(t: SiteTerrain, c: Chunk, s: Site, sn: number) {
  const CR = MO.craterRadius, tp = towerPos(s), TR = MO.towerRadius, TOP = MO.towerTop;
  const base = t.heightAt(tp.x, tp.z);
  const topStep = ((TOP - 1 - base - 1) % MO.stepsPerTurn + MO.stepsPerTurn) % MO.stepsPerTurn; // 高さ TOP-1 の段の向き
  for (let lz = 0; lz < CHUNK; lz++)
    for (let lx = 0; lx < CHUNK; lx++) {
      const wx = c.cx * CHUNK + lx, wz = c.cz * CHUNK + lz;
      const r = Math.hypot(wx - s.x, wz - s.z);
      if (r < CR) {
        const h = t.heightAt(wx, wz);
        if (h > SEA) {
          const bottom = Math.max(SEA, Math.floor(h - MO.craterDepth * (1 - (r / CR) * (r / CR))));
          for (let y = bottom + 1; y <= h + 16 && y < SK.baseY - 16; y++) c.set(lx, y, lz, AIR); // 木の葉も残さない
          if (bottom < h) { c.set(lx, bottom, lz, ID.grass); c.set(lx, bottom - 1, lz, ID.dirt); }
        }
      }
      const dx = wx - tp.x, dz = wz - tp.z, tr = Math.hypot(dx, dz);
      if (tr > TR + 0.5) continue;
      const a = Math.atan2(dz, dx), turn = MO.stepsPerTurn;
      const step = Math.floor(((a + Math.PI) / (Math.PI * 2)) * turn) % turn;
      for (let y = base - 2; y <= TOP + 1; y++) {
        let id = AIR;
        if (tr > TR - 0.5) {
          id = ID.tower;
          if (y > base && y <= base + 2 && dx < -TR + 1 && Math.abs(dz) <= 1) id = AIR; // 入口（クレーターの側）
          if ((y - base) % 10 === 5 && step % 2 === 0) id = AIR; // 窓
          if ((y - base) % 12 === 8 && step === 3) id = ID.lamp;
          if (y === TOP + 1 && step % 2 === 1) id = AIR; // てっぺんのぎざぎざ
        } else if (y <= base || tr <= 1.2) id = y <= TOP ? ID.tower : AIR; // 床と真ん中の柱
        else if (y === TOP) id = [0, 1, 2].includes(((topStep - step) % turn + turn) % turn) ? AIR : ID.tower; // てっぺんの床（最後の3段の上は空いていて、そこから出られる）
        else if (tr > 1.6 && (y - base - 1) % turn === step) id = ID.tower; // らせん階段
        if (y > TOP && tr <= TR - 0.5) id = AIR;
        c.set(lx, y, lz, id);
      }
      if (dx === 2 && dz === 0) c.set(lx, TOP + 1, lz, ID.chest);
    }
}

/** 近くの「おはなし」（37 の 4章）。図鑑の key を返す */
/** BGM 用：ダームの塔のまわりか（38 の 7章） */
export function towerNear(t: SiteTerrain, x: number, y: number, z: number): boolean {
  const sk = sitesNear(t, 'sky', x, z, 1)[0];
  if (!sk) return false;
  const tp = towerPos(sk);
  return Math.hypot(x - tp.x, z - tp.z) < B.bgm.towerDist && y < MO.towerTop + 6;
}

export function storyNear(t: SiteTerrain, x: number, y: number, z: number): string | null {
  const D = MO.storyDist, near = (a: number, b: number) => Math.hypot(x - a, z - b) < D;
  const r = sitesNear(t, 'ruin', x, z, 1)[0];
  if (r && near(r.x, r.z + 11) && Math.abs(y - r.y) < 8) return 'story:iwato';
  const c = sitesNear(t, 'city', x, z, 1)[0];
  if (c && near(c.x + 14, c.z + 14) && y < c.y + 12) return 'story:verne';
  const m = sitesNear(t, 'mine', x, z, 1)[0];
  if (m && near(m.x, m.z) && y < m.y + 8) return 'story:snowwhite';
  const se = sitesNear(t, 'sea', x, z, 1)[0];
  if (se && near(se.x, se.z) && y < se.y + 14) return 'story:atlantis';
  const sk = sitesNear(t, 'sky', x, z, 1)[0];
  if (sk) { const tp = towerPos(sk); if (near(tp.x, tp.z) && y < MO.towerTop + 4) return 'story:ys'; }
  return null;
}

function stampSea(c: Chunk, s: Site, sn: number) {
  const Y = s.y, RR = SE.radius;
  const open = (lx: number, y: number, lz: number) => c.set(lx, y, lz, y <= SEA ? ID.water : AIR); // 中は水のまま
  // 海溝：海の底から神殿の床まで、上ほど少し広がる深い谷を水で満たす
  for (let lz = 0; lz < CHUNK; lz++)
    for (let lx = 0; lx < CHUNK; lx++) {
      const r = Math.hypot(c.cx * CHUNK + lx - s.x, c.cz * CHUNK + lz - s.z);
      for (let y = Y + 1; y <= SEA; y++) {
        if (r > SE.trenchRadius + (y - Y) * SE.trenchSlope) continue;
        if (c.get(lx, y, lz) !== ID.water) c.set(lx, y, lz, ID.water);
      }
      if (r <= SE.trenchRadius && c.get(lx, Y, lz) !== ID.seaBrick) c.set(lx, Y, lz, ID.stone); // 谷の底
    }
  for (let lz = 0; lz < CHUNK; lz++)
    for (let lx = 0; lx < CHUNK; lx++) {
      const wx = c.cx * CHUNK + lx, wz = c.cz * CHUNK + lz;
      const dx = wx - s.x, dz = wz - s.z;
      if (Math.abs(dx) > RR || Math.abs(dz) > RR) continue;
      const h = hash(sn, wx, wz, 200);
      for (let y = Y - 1; y >= Y - 3; y--) c.set(lx, y, lz, ID.seaBrick);
      c.set(lx, Y, lz, h < 0.12 && Math.max(Math.abs(dx), Math.abs(dz)) > 6 ? ID.stone : ID.seaBrick);
      for (let y = Y + 1; y <= Y + 9; y++) open(lx, y, lz);
      const edge = Math.max(Math.abs(dx), Math.abs(dz));
      // 折れた柱
      if (edge === RR - 1 && mod(dx, 4) === 0 && mod(dz, 4) === 0) {
        const ph = 2 + Math.floor(hash(sn, wx, wz, 201) * 5);
        for (let y = 1; y <= ph; y++) c.set(lx, Y + y, lz, ID.seaBrick);
      }
      // 神殿 11×11
      const ax = Math.abs(dx), az = Math.abs(dz);
      if (ax <= 5 && az <= 5) {
        const wall = ax === 5 || az === 5;
        for (let y = 1; y <= 6; y++) {
          if (!wall) continue;
          if (dz === -5 && ax <= 1 && y <= 3) continue; // 入口
          if (y === 3 && (ax === 2 || az === 2) && !(ax === 5 && az === 5)) continue; // 窓
          if (hash(sn, wx, wz, 210 + y) < (y - 2) * 0.08) continue; // 少し崩れている
          c.set(lx, Y + y, lz, ID.seaBrick);
        }
        if (hash(sn, wx, wz, 220) > 0.5) c.set(lx, Y + 7, lz, ID.seaBrick); // 屋根は半分
      }
      // アトランティス（37 の 1章）：陸の輪 2つ（あいだと外が水の輪）。水路の切れ目は東西南北
      const rr = Math.hypot(dx, dz);
      if (MO.ringLand.some(([a, b]) => rr >= a && rr < b) && Math.abs(dx) > 1 && Math.abs(dz) > 1) for (let y = 1; y <= 2; y++) c.set(lx, Y + y, lz, ID.seaBrick);
      if (dx === 0 && dz === 0) for (let y = 1; y <= 4; y++) c.set(lx, Y + y, lz, ID.orichalcum); // オリハルコンの柱
      if (dx === 3 && dz === 3) c.set(lx, Y + 1, lz, ID.chest);
      if (dx === -3 && dz === 3) c.set(lx, Y + 1, lz, ID.lamp);
      if ((ax === 9 && az === 0) || (ax === 0 && az === 9)) c.set(lx, Y + 1, lz, ID.lamp);
    }
}

/** 天空の都の島（中心からの距離 r、島の半径 rad）の上面と下の深さ */
function islandDepth(r: number, rad: number, k: number): number {
  return r >= rad ? -1 : 2 + Math.floor((1 - r / rad) * (rad * SK.depthFactor) * (0.7 + k * 0.6));
}
/** 小島 i の中心と高さ */
function islet(sn: number, s: Site, i: number) {
  const a = (i / SK.islets) * Math.PI * 2 + hash(sn, s.x, s.z, 300) * Math.PI;
  return { x: Math.round(s.x + Math.cos(a) * SK.isletDist), z: Math.round(s.z + Math.sin(a) * SK.isletDist), y: s.y - 6 + Math.floor(hash(sn, s.x + i, s.z, 301) * 12) };
}
function skyHouse(sn: number, s: Site, ci: number, cj: number): number {
  if (ci === 0 && cj === 0) return 0;
  if (Math.hypot(ci * SK.grid, cj * SK.grid) > SK.radius - 6) return 0;
  return 4 + Math.floor(hash(sn, s.x + ci, s.z + cj, 310) * 3);
}
function skyChest(sn: number, s: Site, ci: number, cj: number): boolean {
  return hash(sn, s.x + ci, s.z + cj, 311) < 0.5;
}

function stampSky(c: Chunk, s: Site, sn: number) {
  const Y = s.y, RA = SK.radius, g = SK.grid;
  const islets = Array.from({ length: SK.islets }, (_, i) => islet(sn, s, i));
  for (let lz = 0; lz < CHUNK; lz++)
    for (let lx = 0; lx < CHUNK; lx++) {
      const wx = c.cx * CHUNK + lx, wz = c.cz * CHUNK + lz;
      const dx = wx - s.x, dz = wz - s.z;
      const k = hash(sn, wx, wz, 320);
      // 小島
      for (const it of islets) {
        const r = Math.hypot(wx - it.x, wz - it.z), d = islandDepth(r, SK.isletRadius, k);
        if (d < 0) continue;
        c.set(lx, it.y, lz, ID.grass);
        c.set(lx, it.y - 1, lz, ID.dirt);
        for (let y = it.y - 2; y >= it.y - d; y--) c.set(lx, y, lz, ID.cloud);
      }
      const r = Math.hypot(dx, dz);
      const d = islandDepth(r, RA, k);
      if (d < 0) continue;
      // 本島：上は草、その下は土、さらに下は雲の石のつらら
      c.set(lx, Y, lz, ID.grass);
      c.set(lx, Y - 1, lz, ID.dirt);
      for (let y = Y - 2; y >= Y - d; y--) c.set(lx, y, lz, ID.cloud);
      // 真ん中の塔（半径3）。てっぺんにクレリアの塊
      if (r <= 3) {
        const wallT = r > 2;
        for (let y = 1; y <= SK.towerHeight; y++) c.set(lx, Y + y, lz, wallT || y === SK.towerHeight ? ID.skyBrick : AIR);
        if (wallT && dz <= -2 && Math.abs(dx) <= 1) { c.set(lx, Y + 1, lz, AIR); c.set(lx, Y + 2, lz, AIR); } // 入口
        if (wallT && (dx === 0 || dz === 0)) for (const y of [6, 11, 16]) c.set(lx, Y + y, lz, AIR); // 窓
        if (r <= 1.5) c.set(lx, Y + SK.towerHeight + 1, lz, ID.kureriaBlock);
        if (dx === 1 && dz === 1) c.set(lx, Y + 1, lz, ID.chest);
        if (dx === 0 && dz === 0) c.set(lx, Y + SK.towerHeight - 1, lz, ID.lamp);
        continue;
      }
      // 家（区画ごとに 5×5）
      const ci = Math.round(dx / g), cj = Math.round(dz / g), u = dx - ci * g, v = dz - cj * g;
      const hb = skyHouse(sn, s, ci, cj);
      if (hb && Math.abs(u) <= 2 && Math.abs(v) <= 2) {
        const wall = Math.abs(u) === 2 || Math.abs(v) === 2;
        for (let y = 1; y <= hb; y++) {
          let id = AIR;
          if (y === hb) id = ID.skyBrick;
          else if (wall) {
            id = ID.skyBrick;
            if (v === -2 && u === 0 && y <= 2) id = AIR; // 入口
            if (y === 2 && (u === 0 || v === 0) && v !== -2) id = ID.lamp; // 光る窓
          }
          c.set(lx, Y + y, lz, id);
        }
        if (u === 1 && v === 1 && skyChest(sn, s, ci, cj)) c.set(lx, Y + 1, lz, ID.chest);
      }
    }
}

/** 地上の遺跡を書き込む（木のあと） */
export function stampRuins(t: SiteTerrain, c: Chunk) {
  const sn = seedNumber(t.seed);
  for (const s of overlapping(t, 'ruin', c, R.radius + 1)) stampRuin(c, s, sn);
}

function stampRuin(c: Chunk, s: Site, sn: number) {
  const Y = s.y, RR = R.radius;
  for (let lz = 0; lz < CHUNK; lz++)
    for (let lx = 0; lx < CHUNK; lx++) {
      const wx = c.cx * CHUNK + lx, wz = c.cz * CHUNK + lz;
      const dx = wx - s.x, dz = wz - s.z;
      if (Math.abs(dx) > RR || Math.abs(dz) > RR) continue;
      const h = hash(sn, wx, wz);
      // 土台：床の下3段は丸石、その下のすき間も少し埋める
      for (let y = Y - 1; y >= Y - 3; y--) c.set(lx, y, lz, ID.cobble);
      for (let y = Y - 4; y >= Math.max(1, Y - 9) && !isSolid(c.get(lx, y, lz)); y--) c.set(lx, y, lz, ID.cobble);
      // 床（苔むしたもの・欠けた所あり）。上は空ける（木などを取りのぞく）
      const edge = Math.max(Math.abs(dx), Math.abs(dz));
      c.set(lx, Y, lz, h < 0.08 && edge > 5 ? ID.grass : h < 0.38 ? ID.moss : ID.brick);
      for (let y = Y + 1; y <= Y + 12; y++) c.set(lx, y, lz, AIR);
      // 折れた柱：外まわりに4マスおき
      if (edge === RR - 2 && dx % R.pillarEvery === 0 && dz % R.pillarEvery === 0) {
        const ph = 2 + Math.floor(hash(sn, wx, wz, 7) * (R.pillarMax - 1));
        for (let y = 1; y <= ph; y++) c.set(lx, Y + y, lz, hash(sn, wx, wz, y) < 0.35 ? ID.moss : ID.brick);
      }
      // 真ん中の祠（9×9）
      const sx = Math.abs(dx), sz = Math.abs(dz);
      if (sx <= 4 && sz <= 4) {
        const wall = sx === 4 || sz === 4;
        for (let y = 1; y <= 4; y++) {
          if (!wall) continue;
          if (dz === -4 && sx <= 1 && y <= 3) continue; // 入口
          if (hash(sn, wx, wz, y + 20) < (y - 1) * 0.14) continue; // 上ほど崩れている
          c.set(lx, Y + y, lz, hash(sn, wx, wz, y + 40) < 0.3 ? ID.moss : ID.brick);
        }
        if (hash(sn, wx, wz, 60) > 0.45 && !(dz === -4 && sx <= 1)) c.set(lx, Y + 5, lz, ID.moss); // 屋根は半分だけ残る
      }
      if (dx === 2 && dz === 2) c.set(lx, Y + 1, lz, ID.chest);
      if (dx === -2 && dz === 2) c.set(lx, Y + 1, lz, ID.lamp);
      if (dx === 0 && dz === 3) c.set(lx, Y + 1, lz, ID.brick); // 祭壇
      // 天岩戸（37 の 1章）：北の岩山と、大きな岩でふさがれたほら穴。中に太陽の石と鏡
      if (dz >= 9 && Math.abs(dx) <= 4) {
        const hm = Math.max(1, 6 - Math.max(0, Math.abs(dx) - 1) - Math.max(0, dz - 12));
        for (let y = 1; y <= hm; y++) c.set(lx, Y + y, lz, ID.stone);
        if (Math.abs(dx) <= 1 && dz >= 10 && dz <= 12) for (let y = 1; y <= 3; y++) c.set(lx, Y + y, lz, AIR); // ほら穴
        if (Math.abs(dx) <= 1 && dz === 9) for (let y = 1; y <= 3; y++) c.set(lx, Y + y, lz, ID.cobble); // 岩戸
        if (dx === 0 && dz === 12) c.set(lx, Y + 1, lz, ID.lamp); // 太陽の石
        if (dx === -1 && dz === 12) c.set(lx, Y + 1, lz, ID.glass); // 鏡
      }
    }
}

/** 都市の中の区画（家・広場）。u,v は区画の中の位置 0〜street-1 */
function cityCell(dx: number, dz: number) {
  const st = C.street, half = st >> 1;
  const ci = Math.floor((dx + half) / st), cj = Math.floor((dz + half) / st);
  const u = dx + half - ci * st, v = dz + half - cj * st;
  return { ci, cj, u, v };
}
function domeTop(r: number, rad: number, h: number): number {
  return r >= rad ? -1 : h * Math.sqrt(1 - (r / rad) * (r / rad));
}
/** 家の高さ（0 なら家なし） */
function houseHeight(sn: number, s: Site, ci: number, cj: number): number {
  if (ci === 0 && cj === 0) return 0; // 広場
  if (ci >= 1 && cj >= 1) return 0; // 地底の海とキノコの森（37 章）
  const r = Math.hypot(ci * C.street, cj * C.street);
  if (r > C.radius - 9) return 0;
  const k = hash(sn, s.x + ci, s.z + cj, 90);
  const tall = k > 0.72;
  const hb = tall ? 9 + Math.floor(k * 6) : 5 + Math.floor(k * 5);
  return Math.min(hb, Math.floor(domeTop(r + 5, C.radius, C.domeHeight)) - 2);
}
function hasChest(sn: number, s: Site, ci: number, cj: number): boolean {
  return hash(sn, s.x + ci, s.z + cj, 91) < 0.4;
}

/** 地底のキノコの森：中心からの位置と高さ */
const VERNE_MUSHROOMS: [number, number, number][] = [[9, 9, 9], [13, 8, 11], [8, 13, 10], [12, 12, 12]];

function stampCity(c: Chunk, s: Site, sn: number) {
  const F = s.y, RA = C.radius, SH = C.shell, H = C.domeHeight;
  for (let lz = 0; lz < CHUNK; lz++)
    for (let lx = 0; lx < CHUNK; lx++) {
      const wx = c.cx * CHUNK + lx, wz = c.cz * CHUNK + lz;
      const dx = wx - s.x, dz = wz - s.z;
      const r = Math.hypot(dx, dz);
      if (r >= RA + SH) continue;
      const outerTop = F + SH + domeTop(r, RA + SH, H + SH);
      const innerTop = F + domeTop(r, RA, H);
      for (let y = F - SH; y <= outerTop; y++) {
        const inside = r < RA && y > F && y <= innerTop;
        if (!inside) c.set(lx, y, lz, r < RA && y === F ? ID.deep : ID.rock);
        else c.set(lx, y, lz, AIR);
      }
      if (r >= RA) continue;
      // 地底旅行（37 の 1章）：南東の一角は地底の海と巨大キノコの森
      if (dx > MO.verneSector && dz > MO.verneSector) {
        if (r >= MO.verneSeaFrom) { c.set(lx, F, lz, ID.water); c.set(lx, F - 1, lz, ID.water); continue; }
        for (const [mx, mz, mh] of VERNE_MUSHROOMS) {
          const d = Math.hypot(dx - mx, dz - mz), top = Math.min(F + mh, Math.floor(innerTop) - 2);
          if (d <= 0.5) for (let y = F + 1; y < top; y++) c.set(lx, y, lz, ID.stem);
          if (d <= 2.6) c.set(lx, top, lz, ID.cap);
          if (d > 1.6 && d <= 3.1) c.set(lx, top - 1, lz, ID.cap);
        }
        continue;
      }
      const { ci, cj, u, v } = cityCell(dx, dz);
      const st = C.street;
      // 広場の光る柱
      if (ci === 0 && cj === 0 && Math.abs(dx) <= 1 && Math.abs(dz) <= 1) {
        for (let y = F + 1; y < innerTop - 1; y++) c.set(lx, y, lz, (y + dx + dz) % 3 === 0 ? ID.deep : ID.lamp);
        continue;
      }
      // 街灯：道の真ん中に lampEvery マスおき
      if ((u === 0 && v % C.lampEvery === 0) || (v === 0 && u % C.lampEvery === 0)) {
        for (let y = F + 1; y <= F + 3; y++) c.set(lx, y, lz, ID.deep);
        c.set(lx, F + 4, lz, ID.lamp);
        continue;
      }
      const hb = houseHeight(sn, s, ci, cj);
      if (!hb || u < 2 || u > st - 4 || v < 2 || v > st - 4) continue;
      const lo = 2, hi = st - 4, mid = (lo + hi) >> 1;
      const wall = u === lo || u === hi || v === lo || v === hi;
      for (let y = 1; y <= hb; y++) {
        let id = AIR;
        if (y === hb) id = ID.deep; // 屋根
        else if (wall) {
          id = ID.deep;
          if (v === lo && u === mid && y <= 2) id = AIR; // 入口
          if (y === 3 && (u === mid || v === mid)) id = AIR; // 窓
        }
        if (id !== AIR || y < hb) c.set(lx, F + y, lz, id);
      }
      if (u === mid && v === mid) c.set(lx, F + hb - 1, lz, ID.lamp); // 天井の明かり
      if ((u === lo || u === hi) && (v === lo || v === hi)) c.set(lx, F + hb, lz, ID.lamp); // 屋根の四すみの明かり
      if (u === lo + 1 && v === hi - 1 && hasChest(sn, s, ci, cj)) c.set(lx, F + 1, lz, ID.chest);
    }
}

/** 遺跡の宝箱なら、その中身の種類（31 の 2〜3章） */
export function siteChestTable(t: SiteTerrain, x: number, y: number, z: number): 'ruin_chest' | 'deep_chest' | 'mine_chest' | 'sea_chest' | 'sky_chest' | 'tower_chest' | null {
  const r = sitesNear(t, 'ruin', x, z, 1)[0];
  if (r && x === r.x + 2 && z === r.z + 2 && y === r.y + 1) return 'ruin_chest';
  const s = sitesNear(t, 'city', x, z, 1)[0];
  if (s && y === s.y + 1 && Math.hypot(x - s.x, z - s.z) < C.radius) {
    const { ci, cj, u, v } = cityCell(x - s.x, z - s.z);
    const sn = seedNumber(t.seed);
    if (u === 3 && v === C.street - 5 && houseHeight(sn, s, ci, cj) && hasChest(sn, s, ci, cj)) return 'deep_chest';
  }
  const m = sitesNear(t, 'mine', x, z, 1)[0];
  if (m && y === m.y + 1) {
    const g = MN.grid, dx = x - m.x, dz = z - m.z, ci = Math.round(dx / g), cj = Math.round(dz / g);
    if (dx - ci * g === 2 && dz - cj * g === 2 && Math.hypot(dx, dz) <= MN.radius && mineChamber(seedNumber(t.seed), m, ci, cj)) return 'mine_chest';
  }
  const se = sitesNear(t, 'sea', x, z, 1)[0];
  if (se && x === se.x + 3 && z === se.z + 3 && y === se.y + 1) return 'sea_chest';
  const sk = sitesNear(t, 'sky', x, z, 1)[0];
  if (sk && y === MO.towerTop + 1 && x === towerPos(sk).x + 2 && z === towerPos(sk).z) return 'tower_chest';
  if (sk && y === sk.y + 1) {
    const dx = x - sk.x, dz = z - sk.z, g = SK.grid;
    if (dx === 1 && dz === 1) return 'sky_chest';
    const ci = Math.round(dx / g), cj = Math.round(dz / g), sn = seedNumber(t.seed);
    if (dx - ci * g === 1 && dz - cj * g === 1 && Math.hypot(dx, dz) > 3 && Math.hypot(dx, dz) < SK.radius && skyHouse(sn, sk, ci, cj) && skyChest(sn, sk, ci, cj)) return 'sky_chest';
  }
  return null;
}

/** 遺跡の中で生き物を置ける場所を1つ選ぶ（なければ null） */
export function siteSpawnSpot(s: Site, rand: () => number, get: (x: number, y: number, z: number) => number, px = Infinity, pz = Infinity): [number, number, number] | null {
  const far = (x: number, z: number) => Math.hypot(x - px, z - pz) >= S.spawnMinDist; // プレイヤーのすぐそばには出さない
  for (let k = 0; k < 10; k++) {
    if (s.kind === 'ruin') {
      const x = s.x + Math.round((rand() * 2 - 1) * (R.radius - 1)), z = s.z + Math.round((rand() * 2 - 1) * (R.radius - 1));
      if ((Math.abs(x - s.x) <= 4 && Math.abs(z - s.z) <= 4) || !far(x, z)) continue; // 祠の中とプレイヤーのそばは避ける
      if (get(x, s.y + 1, z) === AIR && get(x, s.y + 2, z) === AIR && isSolid(get(x, s.y, z))) return [x + 0.5, s.y + 1, z + 0.5];
    } else if (s.kind === 'sea') {
      const x = s.x + Math.round((rand() * 2 - 1) * (SE.radius + 6)), z = s.z + Math.round((rand() * 2 - 1) * (SE.radius + 6));
      if (!far(x, z)) continue;
      const y = s.y + 2 + Math.floor(rand() * 4);
      if (get(x, y, z) === ID.water && get(x, y + 1, z) === ID.water) return [x + 0.5, y, z + 0.5];
    } else if (s.kind === 'sky') {
      const a = rand() * Math.PI * 2, d = 5 + rand() * (SK.radius - 7);
      const x = Math.floor(s.x + Math.cos(a) * d), z = Math.floor(s.z + Math.sin(a) * d);
      if (!far(x, z)) continue;
      if (get(x, s.y + 1, z) === AIR && get(x, s.y + 2, z) === AIR && isSolid(get(x, s.y, z))) return [x + 0.5, s.y + 1, z + 0.5];
    } else if (s.kind === 'mine') {
      const g = MN.grid, n = Math.floor(MN.radius / g) - 1;
      const x = s.x + (Math.floor(rand() * (2 * n + 1)) - n) * g, z = s.z + (Math.floor(rand() * (2 * n + 1)) - n) * g + Math.floor(rand() * 5) - 2;
      if (!far(x, z)) continue;
      if (get(x, s.y + 1, z) === AIR && get(x, s.y + 2, z) === AIR && isSolid(get(x, s.y, z))) return [x + 0.5, s.y + 1, z + 0.5];
    } else {
      const a = rand() * Math.PI * 2, d = rand() * (C.radius - 4);
      const x = Math.floor(s.x + Math.cos(a) * d), z = Math.floor(s.z + Math.sin(a) * d);
      if (!far(x, z)) continue;
      if (get(x, s.y + 1, z) === AIR && get(x, s.y + 2, z) === AIR && get(x, s.y + 3, z) === AIR && isSolid(get(x, s.y, z))) return [x + 0.5, s.y + 1, z + 0.5];
    }
  }
  return null;
}
