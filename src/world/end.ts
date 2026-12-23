// ジ・エンド（77 章）。何もない空の中に、まん中の大きな島と、遠くの島々。黒曜石の柱の上にエンドクリスタル（本家の形。R-177）
import { createNoise2D } from 'simplex-noise';
import { makeRng, rngFor } from '../core/rng';
import { B, CHUNK } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { Chunk } from './chunk';

const E = B.end;
const ID = { stone: blockId('end_stone'), obs: blockId('obsidian'), bedrock: blockId('bedrock'), crystal: blockId('end_crystal'), purpur: blockId('purpur_block'), chorus: blockId('chorus_plant'), chest: blockId('chest'), rod: blockId('end_rod') };

/** 柱：まん中から半径43の輪に10本。高さと太さは柱ごとにちがう */
export function pillars(): { x: number; z: number; r: number; top: number }[] {
  const out = [];
  for (let i = 0; i < E.pillars; i++) {
    const a = (i / E.pillars) * Math.PI * 2;
    out.push({ x: Math.round(Math.cos(a) * E.pillarR), z: Math.round(Math.sin(a) * E.pillarR), r: 2 + (i % 4), top: 76 + ((i * 7) % 10) * 3 });
  }
  return out;
}

export interface City { x: number; y: number; z: number }

export class EndGenerator {
  private n: ReturnType<typeof createNoise2D>;
  constructor(readonly seed: string) { this.n = createNoise2D(makeRng(seed + ':end')); }
  heightAt(): number { return 64; }
  biomeAt(): string { return 'end'; }
  spawnChunk(): [number, number] { return [6, 0]; }

  /** そのマスの島の上と下（無ければ null） */
  island(x: number, z: number): [number, number] | null {
    const r = Math.hypot(x, z);
    if (r < E.islandR + this.n(x / 40, z / 40) * 12) {
      const f = Math.min(1, r / E.islandR);
      const top = Math.round(64 - f * f * 6 + this.n(x / 18, z / 18) * 1.5);
      return [Math.round(64 - (1 - f * f) * 34), top];
    }
    if (r > E.outerR) {
      const v = this.n(x / 90, z / 90) + this.n(x / 30 + 9, z / 30) * 0.35;
      if (v > 0.35) { const top = Math.round(62 + (v - 0.35) * 14); return [Math.round(top - (v - 0.35) * 40 - 4), top]; }
    }
    return null;
  }

  cityIn(rx: number, rz: number): City | null {
    const r = rngFor(this.seed, 'endcity', rx, rz);
    if (r() >= E.cityChance) return null;
    const x = rx * E.cityRegion + 30 + Math.floor(r() * (E.cityRegion - 60)), z = rz * E.cityRegion + 30 + Math.floor(r() * (E.cityRegion - 60));
    if (Math.hypot(x, z) < E.outerR + 40) return null;
    const isl = this.island(x, z);
    return isl ? { x, y: isl[1] + 1, z } : null;
  }
  cityNear(x: number, z: number): City | null {
    const rx = Math.floor(x / E.cityRegion), rz = Math.floor(z / E.cityRegion);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = this.cityIn(rx + a, rz + b); if (c && Math.abs(c.x - x) < 40 && Math.abs(c.z - z) < 40) return c; }
    return null;
  }

  generate(cx: number, cz: number): Chunk {
    const c = new Chunk(cx, cz);
    const r = rngFor(this.seed, 'endchunk', cx, cz);
    for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
      const x = cx * CHUNK + lx, z = cz * CHUNK + lz;
      const isl = this.island(x, z);
      if (isl) for (let y = Math.max(1, isl[0]); y <= isl[1]; y++) c.set(lx, y, lz, ID.stone);
      // 遠くの島：コーラスプラント
      if (isl && Math.hypot(x, z) > E.outerR && r() < 0.004) { const h = 2 + Math.floor(r() * 5); for (let y = 1; y <= h; y++) c.set(lx, isl[1] + y, lz, ID.chorus); }
    }
    // 柱とクリスタル
    for (const p of pillars()) {
      for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
        const x = cx * CHUNK + lx, z = cz * CHUNK + lz;
        const d = Math.hypot(x - p.x, z - p.z);
        if (d > p.r + 0.5) continue;
        for (let y = 40; y <= p.top; y++) c.set(lx, y, lz, ID.obs);
        if (x === p.x && z === p.z) { c.set(lx, p.top + 1, lz, ID.bedrock); c.set(lx, p.top + 2, lz, ID.crystal); }
      }
    }
    // 着く所の黒曜石の台（本家と同じ 100,48,0）
    const [px, py, pz] = E.platform;
    for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
      const x = cx * CHUNK + lx, z = cz * CHUNK + lz;
      if (Math.abs(x - px) <= 2 && Math.abs(z - pz) <= 2) { c.set(lx, py, lz, ID.obs); for (let y = py + 1; y <= py + 3; y++) c.set(lx, y, lz, AIR); }
    }
    this.stampCity(c);
    return c;
  }

  /** エンドシティ：プルパーの塔（上に宝箱）と、そばに浮かぶ船（宝箱にエリトラ） */
  private stampCity(c: Chunk) {
    const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK;
    const city = this.cityNear(x0 + 8, z0 + 8);
    if (!city) return;
    const set = (x: number, y: number, z: number, id: number) => { if (x >= x0 && x < x0 + CHUNK && z >= z0 && z < z0 + CHUNK && y > 0 && y < 127) c.set(x - x0, y, z - z0, id); };
    const H = 22;
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) for (let h = 0; h <= H; h++) {
      const edge = Math.abs(dx) === 4 || Math.abs(dz) === 4, floor = h % 6 === 0;
      const door = dz === -4 && dx === 0 && h > 0 && h < 3;
      set(city.x + dx, city.y + h, city.z + dz, door ? AIR : edge || floor ? ID.purpur : AIR);
    }
    for (let h = 1; h <= H; h++) set(city.x + 3, city.y + h, city.z, blockId('ladder_e'));
    for (let h = 6; h < H; h += 6) set(city.x + 3, city.y + h, city.z, blockId('ladder_e'));
    set(city.x - 2, city.y + H + 1, city.z, ID.chest);
    set(city.x, city.y + H + 1, city.z - 2, ID.rod);
    // 船
    const sx = city.x + 18, sy = city.y + 12, sz = city.z;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -7; dz <= 7; dz++) {
      const w = Math.abs(dz) > 5 ? 0 : Math.abs(dz) > 3 ? 1 : 2;
      if (Math.abs(dx) > w) continue;
      set(sx + dx, sy, sz + dz, ID.purpur);
      if (Math.abs(dx) === w) set(sx + dx, sy + 1, sz + dz, ID.purpur);
    }
    set(sx, sy + 1, sz + 3, ID.chest); // エリトラの宝箱
    for (let h = 1; h <= 5; h++) set(sx, sy + h, sz, ID.purpur);
  }

  /** そのチェストがエリトラの宝箱か・塔の宝箱か */
  chestKind(x: number, y: number, z: number): 'ship' | 'city' | null {
    const city = this.cityNear(x, z);
    if (!city) return null;
    if (x === city.x + 18 && y === city.y + 13 && z === city.z + 3) return 'ship';
    if (Math.abs(x - city.x) <= 4 && Math.abs(z - city.z) <= 4) return 'city';
    return null;
  }
}
