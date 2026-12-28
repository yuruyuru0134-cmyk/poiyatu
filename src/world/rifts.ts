// 地面の 時空の裂け目（84 章）。いつも 開いている。世界の 決まった場所に できる（毎回同じ）
import { cityNear } from './japan';
import { B, CHUNK, SEA } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { rngFor } from '../core/rng';
import type { Chunk } from './chunk';
import type { SiteTerrain } from './sites';

const R = B.rifts;
export interface RiftSite { x: number; y: number; z: number }

const cache = new Map<string, RiftSite | null>();
/** その区画の 裂け目（なければ null）。スポーンの区画には かならず 1つ（近くに） */
export function riftIn(t: SiteTerrain, rx: number, rz: number): RiftSite | null {
  const key = `${t.seed}|${rx}|${rz}`;
  if (cache.has(key)) return cache.get(key)!;
  const r = rngFor(t.seed, 'rift', rx, rz);
  let x: number, z: number;
  if (rx === 0 && rz === 0) {
    // スポーンの近く：海や川なら 向きを かえて さがす（かならず 見つかるように）
    const [sx, sz] = t.spawnChunk();
    const a0 = r() * Math.PI * 2;
    for (let i = 0; i < 24; i++) {
      const a = a0 + i * 0.9, d = R.spawnDist[0] + ((r() + i * 0.37) % 1) * (R.spawnDist[1] - R.spawnDist[0]);
      const xx = Math.floor(sx * CHUNK + 8 + Math.cos(a) * d), zz = Math.floor(sz * CHUNK + 8 + Math.sin(a) * d), h = t.heightAt(xx, zz);
      if (h > SEA + 1) { const s = { x: xx, y: h, z: zz }; cache.set(key, s); return s; }
    }
    x = sx * CHUNK + 8 + R.spawnDist[0]; z = sz * CHUNK + 8;
  } else {
    if (r() >= R.chance) { cache.set(key, null); return null; }
    x = rx * R.region + 16 + Math.floor(r() * (R.region - 32)); z = rz * R.region + 16 + Math.floor(r() * (R.region - 32));
  }
  let site: RiftSite | null = null;
  for (let k = 0; k < 8 && !site; k++) {
    const xx = x + k * 7, h = t.heightAt(xx, z);
    if (h > SEA + 1 && !cityNear(xx, z, 16)) site = { x: xx, y: h, z }; // 日本列島の都市には 置かない（96 章）
  }
  cache.set(key, site);
  return site;
}
const regionOf = (v: number) => Math.floor(v / R.region);
/** 近くの 裂け目（rad マス以内） */
export function riftsNear(t: SiteTerrain, x: number, z: number, rad: number): RiftSite[] {
  const out: RiftSite[] = [];
  for (let rx = regionOf(x - rad) - 1; rx <= regionOf(x + rad) + 1; rx++) for (let rz = regionOf(z - rad) - 1; rz <= regionOf(z + rad) + 1; rz++) {
    const s = riftIn(t, rx, rz);
    if (s && Math.hypot(s.x - x, s.z - z) <= rad) out.push(s);
  }
  return out;
}
/** 裂け目の 形：3×2 の 紫の割れ目、まわりと 下は 黒曜石。上は あける */
export function riftCells(s: RiftSite): { rift: [number, number, number][]; rim: [number, number, number][] } {
  const rift: [number, number, number][] = [], rim: [number, number, number][] = [];
  for (let dx = -2; dx <= 2; dx++) for (let dz = -1; dz <= 2; dz++) {
    const inner = Math.abs(dx) <= 1 && dz >= 0 && dz <= 1;
    (inner ? rift : rim).push([s.x + dx, s.y, s.z + dz]);
  }
  return { rift, rim };
}
/** 前の版で 保存した チャンクには 裂け目が 無いので、読みこんだ時に 足す（84 章の 直し） */
export function restampRifts(t: SiteTerrain, c: Chunk) {
  const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK, RIFT = blockId('rift');
  for (const s of riftsNear(t, x0 + 8, z0 + 8, CHUNK + 8)) {
    const missing = riftCells(s).rift.some(([x, y, z]) => x >= x0 && x < x0 + CHUNK && z >= z0 && z < z0 + CHUNK && c.get(x - x0, y, z - z0) !== RIFT);
    if (missing) { stampRifts(t, c, s); c.modified = true; }
  }
}

export function stampRifts(t: SiteTerrain, c: Chunk, only?: RiftSite) {
  const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK;
  const RIFT = blockId('rift'), OB = blockId('obsidian');
  const set = (x: number, y: number, z: number, id: number) => { if (x >= x0 && x < x0 + CHUNK && z >= z0 && z < z0 + CHUNK && y > 0 && y < 127) c.set(x - x0, y, z - z0, id); };
  for (const s of only ? [only] : riftsNear(t, x0 + 8, z0 + 8, CHUNK + 8)) {
    const { rift, rim } = riftCells(s);
    for (const [x, y, z] of rift) { set(x, y, z, RIFT); set(x, y - 1, z, OB); for (let h = 1; h <= 4; h++) set(x, y + h, z, AIR); }
    for (const [x, y, z] of rim) { set(x, y, z, OB); for (let h = 1; h <= 3; h++) set(x, y + h, z, AIR); }
  }
}
