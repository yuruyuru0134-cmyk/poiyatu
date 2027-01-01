// 宇宙の イベントの 場所（107 章）：月の都・宝の星 5つ・宇宙ステーション・星のリング
// どれも 決まった 場所（シードに よらない）。月・宝の星・ステーションは 衛星（重さが ある 島）
import { B } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { CHUNK } from '../core/balance';
import type { Rock } from './space';

const id = (k: string) => blockId(k);
const S = B.space.sites;

export type SiteKind = 'moon' | 'station' | 'treasure';
export interface SpecialRock extends Rock { kind: SiteKind; key?: string }

/** 月：大きな 白い 衛星。上に 月の都 */
export const MOON: SpecialRock = { kind: 'moon', x: S.moon[0], y: S.moon[1], z: S.moon[2], r: S.moon[3] };
/** 宇宙ステーション（小さな 衛星の 上） */
export const STATION: SpecialRock = { kind: 'station', x: S.station[0], y: S.station[1], z: S.station[2], r: S.station[3] };
/** かぐや姫の 5つの 宝（竹取物語の 5つの 難題）。それぞれ 光の 柱が 目じるしの 宝の星に ある */
export const TREASURES: SpecialRock[] = (S.treasures as { key: string; at: number[] }[]).map((t) => ({ kind: 'treasure', key: t.key, x: t.at[0], y: t.at[1], z: t.at[2], r: 5 }));
export const SPECIAL_ROCKS: SpecialRock[] = [MOON, STATION, ...TREASURES];

/** 星の リング（まるい 光の 輪。z の 向きに 通りぬける） */
export interface Ring { i: number; x: number; y: number; z: number }
export const RINGS: Ring[] = Array.from({ length: S.rings.count }, (_, i) => ({
  i, x: Math.round(S.rings.swayX * Math.sin(i * 0.9)), y: S.rings.y + Math.round(S.rings.swayY * Math.sin(i * 0.7)), z: S.rings.z0 + i * S.rings.gap,
}));
export const RING_R = S.rings.r;

/** 自然の 島を 置かない 区画（とくべつな 島や リングと 重ならない よう） */
export function reservedRegion(rx: number, rz: number): boolean {
  const R = B.space.region;
  const hit = (x: number, z: number, pad: number) => Math.floor((x - pad) / R) <= rx && rx <= Math.floor((x + pad) / R) && Math.floor((z - pad) / R) <= rz && rz <= Math.floor((z + pad) / R);
  if (SPECIAL_ROCKS.some((r) => hit(r.x, r.z, r.r + 12))) return true;
  return RINGS.some((g) => hit(g.x, g.z, RING_R + 6));
}
export function specialRocksIn(rx: number, rz: number): SpecialRock[] {
  const R = B.space.region;
  return SPECIAL_ROCKS.filter((r) => Math.floor(r.x / R) === rx && Math.floor(r.z / R) === rz);
}

/** 宝の 台の 宝箱の 場所 */
export const treasureChest = (t: SpecialRock): [number, number, number] => [t.x, Math.floor(t.y + t.r / 1.8) + 2, t.z];
export function treasureAt(x: number, y: number, z: number): SpecialRock | null {
  return TREASURES.find((t) => { const c = treasureChest(t); return c[0] === x && c[1] === y && c[2] === z; }) ?? null;
}

export interface SiteHouse { x: number; y: number; z: number; job: string }
let cache: { cells: Map<string, number>; houses: SiteHouse[] } | null = null;
/** 建物の マス（世界の 場所 → ブロック）と 住む人。島の 形が できた あとに 上書き する */
export function spaceSites() {
  if (cache) return cache;
  const cells = new Map<string, number>(), houses: SiteHouse[] = [];
  const put = (x: number, y: number, z: number, b: number) => { if (y > 0 && y < 127) cells.set(`${x},${y},${z}`, b); };
  const top = (r: Rock) => Math.floor(r.y + r.r / 1.8) + 1; // 島の 上の 面の すぐ 上
  // ---- 月の都（白い かべ・金の 屋根・赤い 柱。竹やぶ と もちつきの うす） ----
  {
    const Y = top(MOON) + 1, cx = MOON.x, cz = MOON.z;
    for (let dx = -12; dx <= 12; dx++) for (let dz = -12; dz <= 12; dz++) { put(cx + dx, Y - 1, cz + dz, id('snow_block')); for (let h = 0; h < 14; h++) put(cx + dx, Y + h, cz + dz, AIR); }
    const wall = id('concrete_white'), gold = id('gold_block'), red = id('wata_red');
    for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 3; dz++) for (let h = 0; h < 4; h++) {
      const edge = Math.abs(dx) === 5 || dz === -5 || dz === 3, door = dz === 3 && Math.abs(dx) <= 1 && h < 3;
      put(cx + dx, Y + h, cz + dz, edge && !door ? (Math.abs(dx) === 5 && (dz === -5 || dz === 3) ? red : wall) : AIR);
    }
    for (let k = 0; k < 3; k++) for (let dx = -6 + k; dx <= 6 - k; dx++) for (let dz = -6 + k; dz <= 4 - k; dz++) put(cx + dx, Y + 4 + k, cz + dz, gold);
    put(cx, Y + 7, cz - 1, id('sea_lantern'));
    for (const dx of [-3, 3]) put(cx + dx, Y + 1, cz - 4, id('sea_lantern'));
    // 竹やぶ（月の 都の まわりに 竹。かぐや姫は 光る 竹の 中から 見つかった）
    for (const [dx, dz] of [[-9, -8], [-8, -9], [-10, -6], [9, -8], [10, -7], [8, -10], [-9, 8], [9, 9], [10, 7]]) for (let h = 0; h < 6; h++) put(cx + dx, Y + h, cz + dz, id('bamboo'));
    put(cx - 8, Y, cz + 7, id('stone')); put(cx - 8, Y + 1, cz + 7, id('snow_block')); // もちつきの うす
    houses.push({ x: cx + 0.5, y: Y, z: cz - 1.5, job: 'kaguyahime' });
    houses.push({ x: cx - 6.5, y: Y, z: cz + 7.5, job: 'tsuki_usagi' }, { x: cx - 9.5, y: Y, z: cz + 8.5, job: 'tsuki_usagi' });
  }
  // ---- 宇宙ステーション（宇宙船の 板の 部屋・ガラスの まど・青い 太陽の 板・アンテナ） ----
  {
    const Y = top(STATION) + 1, cx = STATION.x, cz = STATION.z;
    const hull = id('hull_plate'), glass = id('glass'), panel = id('concrete_blue');
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let h = -1; h <= 4; h++) {
      const edge = Math.abs(dx) === 4 || Math.abs(dz) === 4 || h === -1 || h === 4;
      const win = h === 2 && (Math.abs(dx) === 4 || Math.abs(dz) === 4) && (dx + dz) % 2 === 0;
      const door = dz === 4 && dx === 0 && (h === 0 || h === 1);
      put(cx + dx, Y + h, cz + dz, edge && !door ? (win ? glass : hull) : AIR);
    }
    for (const s of [-1, 1]) for (let k = 5; k <= 12; k++) for (let dz = -2; dz <= 2; dz++) put(cx + s * k, Y + 2, cz + dz, k === 5 ? hull : panel);
    for (let h = 5; h <= 9; h++) put(cx, Y + h, cz, id('iron_block'));
    put(cx, Y + 10, cz, id('sea_lantern'));
    put(cx - 2, Y, cz - 2, id('crafting_table')); put(cx + 2, Y, cz - 2, id('furnace'));
    put(cx, Y + 3, cz, id('sea_lantern'));
    houses.push({ x: cx + 0.5, y: Y, z: cz + 0.5, job: 'uchu_hikoushi' });
  }
  // ---- 宝の星：金の 台・宝箱・光の 柱 ----
  for (const t of TREASURES) {
    const [x, y, z] = treasureChest(t);
    put(x, y - 1, z, id('gold_block'));
    put(x, y, z, id('chest'));
    for (let h = 2; h <= 14; h++) put(x + 2, y - 1 + h, z, id('glowstone'));
  }
  // ---- 星の リング：光る 石の 輪（x・y の 面） ----
  for (const g of RINGS) {
    for (let a = 0; a < 64; a++) {
      const th = (a / 64) * Math.PI * 2;
      put(Math.round(g.x + Math.cos(th) * RING_R), Math.round(g.y + Math.sin(th) * RING_R), g.z, id(g.i === 0 ? 'gold_block' : g.i === RINGS.length - 1 ? 'concrete_yellow' : 'glowstone'));
    }
  }
  cache = { cells, houses };
  return cache;
}
let byChunk: Map<string, number[][]> | null = null;
/** その チャンクに 入る 建物の マス（[x, y, z, ブロック]） */
export function spaceSitesIn(cx: number, cz: number): number[][] {
  if (!byChunk) {
    byChunk = new Map();
    for (const [k, b] of spaceSites().cells) {
      const [x, y, z] = k.split(',').map(Number);
      const ck = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK);
      let a = byChunk.get(ck); if (!a) byChunk.set(ck, (a = []));
      a.push([x, y, z, b]);
    }
  }
  return byChunk.get(cx + ',' + cz) ?? [];
}
