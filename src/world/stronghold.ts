// 要塞（77 章）：地下の石レンガの部屋に エンドポータルのわく12こ。ワープの目は いちばん近い要塞の方へ飛ぶ
import { B, CHUNK } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { rngFor } from '../core/rng';
import type { Chunk } from './chunk';
import type { SiteTerrain } from './sites';

const S = B.strongholds;
export interface Stronghold { x: number; y: number; z: number }
const cache = new WeakMap<SiteTerrain, Stronghold[]>();

/** 世界に3つ。まん中から 640〜1152 マスの輪に、120度ずつ */
export function strongholds(t: SiteTerrain): Stronghold[] {
  let s = cache.get(t);
  if (s) return s;
  const r = rngFor(t.seed, 'stronghold', 0, 0);
  const base = r() * Math.PI * 2;
  s = [];
  for (let i = 0; i < S.count; i++) {
    const a = base + (i / S.count) * Math.PI * 2, d = S.minR + r() * (S.maxR - S.minR);
    s.push({ x: Math.round(Math.cos(a) * d), y: S.y, z: Math.round(Math.sin(a) * d) });
  }
  cache.set(t, s);
  return s;
}
export function nearestStronghold(t: SiteTerrain, x: number, z: number): Stronghold {
  return strongholds(t).reduce((a, b) => (Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b));
}

/** わく12こ の場所（まん中の3×3のまわり） */
export function frameCells(s: Stronghold): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = -1; i <= 1; i++) out.push([s.x + i, s.y, s.z - 2], [s.x + i, s.y, s.z + 2], [s.x - 2, s.y, s.z + i], [s.x + 2, s.y, s.z + i]);
  return out;
}

export function stampStronghold(t: SiteTerrain, c: Chunk) {
  const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK;
  const ID = { br: blockId('stone_bricks'), moss: blockId('mossy_stone_bricks'), lava: blockId('lava'), frame: blockId('end_portal_frame'), eye: blockId('end_portal_frame_eye'), chest: blockId('chest'), torch: blockId('torch'), ladder: blockId('ladder_s') };
  for (const s of strongholds(t)) {
    if (Math.abs(s.x - (x0 + 8)) > 24 || Math.abs(s.z - (z0 + 8)) > 24) continue;
    const r = rngFor(t.seed, 'frames', s.x, s.z);
    const eyes = frameCells(s).map(() => r() < 0.1);
    const set = (x: number, y: number, z: number, id: number) => { if (x >= x0 && x < x0 + CHUNK && z >= z0 && z < z0 + CHUNK) c.set(x - x0, y, z - z0, id); };
    // 部屋 11×11、高さ6
    for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) for (let h = -2; h <= 6; h++) {
      const edge = Math.abs(dx) === 5 || Math.abs(dz) === 5 || h === -2 || h === 6;
      set(s.x + dx, s.y + h, s.z + dz, edge ? ((dx + dz + h) % 3 === 0 ? ID.moss : ID.br) : AIR);
    }
    // 溶岩の池（わくの下）とわく
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) set(s.x + dx, s.y - 1, s.z + dz, ID.lava);
    frameCells(s).forEach(([x, y, z], i) => set(x, y, z, eyes[i] ? ID.eye : ID.frame));
    for (let dx = -2; dx <= 2; dx++) set(s.x + dx, s.y - 1, s.z - 3, ID.br);
    set(s.x + 4, s.y + 1, s.z + 4, ID.chest); set(s.x - 4, s.y + 2, s.z - 4, ID.torch); set(s.x + 4, s.y + 2, s.z - 4, ID.torch);
    // 地上へ出る たて穴（はしご）。地上に苔むした石レンガの目じるし
    const top = t.heightAt(s.x - 4, s.z + 4);
    for (let y = s.y - 1; y <= top + 1; y++) {
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) if (y > s.y + 5) set(s.x - 4 + dx, y, s.z + 4 + dz, y >= top ? ID.moss : ID.br);
      if (y > s.y - 1) set(s.x - 4, y, s.z + 4, AIR);
      if (y > s.y - 1) set(s.x - 4, y, s.z + 4, AIR);
    }
    for (let y = s.y; y <= top; y++) set(s.x - 4, y, s.z + 5 - 1, ID.ladder);
    set(s.x - 4, s.y - 1, s.z + 4, ID.br);
  }
}
