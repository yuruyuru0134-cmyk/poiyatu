// 宇宙（82 章）。時空の裂け目の先。まっ暗な空に、月の石の 浮かぶ島。ところどころに こわれた宇宙船。すべてオリジナル
import { createNoise3D } from 'simplex-noise';
import { makeRng, rngFor } from '../core/rng';
import { B, CHUNK } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { Chunk } from './chunk';
import { reservedRegion, spaceSitesIn, specialRocksIn, treasureAt } from './spaceSites';

const S = B.space;
const ID = { rock: blockId('moon_rock'), ore: blockId('star_ore'), hull: blockId('hull_plate'), rift: blockId('rift'), chest: blockId('chest'), glow: blockId('glowstone') };

export interface Rock { x: number; y: number; z: number; r: number }
export interface Wreck { x: number; y: number; z: number }

export class SpaceGenerator {
  private n: ReturnType<typeof createNoise3D>;
  constructor(readonly seed: string) { this.n = createNoise3D(makeRng(seed + ':space')); }
  heightAt(): number { return 64; }
  biomeAt(): string { return 'space'; }
  spawnChunk(): [number, number] { return [0, 0]; }

  /** その区画の 浮かぶ島（1〜2こ）。まん中の区画は 着く島（大きい） */
  rocksIn(rx: number, rz: number): Rock[] {
    const [sx, sy, sz] = S.spawn as number[];
    if (rx === 0 && rz === 0) return [{ x: sx, y: sy - 6, z: sz, r: 11 }];
    // 月・宝の星・ステーション・リングの 区画には 自然の 島を 置かない（107 章）
    if (reservedRegion(rx, rz)) return specialRocksIn(rx, rz);
    const r = rngFor(this.seed, 'rock', rx, rz);
    const out: Rock[] = [];
    if (r() < S.rockChance) out.push({ x: rx * S.region + 12 + Math.floor(r() * (S.region - 24)), y: 40 + Math.floor(r() * 50), z: rz * S.region + 12 + Math.floor(r() * (S.region - 24)), r: 4 + Math.floor(r() * 7) });
    if (r() < 0.3) out.push({ x: rx * S.region + 8 + Math.floor(r() * (S.region - 16)), y: 30 + Math.floor(r() * 70), z: rz * S.region + 8 + Math.floor(r() * (S.region - 16)), r: 2 + Math.floor(r() * 3) });
    return out;
  }
  wreckIn(rx: number, rz: number): Wreck | null {
    if ((rx === 0 && rz === 0) || reservedRegion(rx, rz)) return null;
    const r = rngFor(this.seed, 'wreck', rx, rz);
    if (r() >= S.wreckChance) return null;
    const rock = this.rocksIn(rx, rz)[0];
    if (!rock || rock.r < 6) return null;
    return { x: rock.x, y: rock.y + rock.r - 1, z: rock.z };
  }
  /** 宇宙船の 宝箱の場所 */
  chestAt(x: number, y: number, z: number): boolean {
    const rx = Math.floor(x / S.region), rz = Math.floor(z / S.region);
    const w = this.wreckIn(rx, rz);
    return !!w && x === w.x && y === w.y + 1 && z === w.z + 2 && !treasureAt(x, y, z);
  }
  /** 帰りの裂け目（着く島の上） */
  homeRift(): [number, number, number] { const [sx, sy, sz] = S.spawn as number[]; return [sx, sy - 1, sz + 4]; }

  /** 前の版の 保存には 地面の 帰りの裂け目が 無いので 足す */
  restampHome(c: Chunk) {
    const [hx, hy, hz] = this.homeRift();
    if (c.get(hx, hy, hz) === ID.rift) return;
    for (let dx = -1; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) { const x = hx + dx, z = hz + dz; if (x < 0 || x >= CHUNK || z < 0 || z >= CHUNK) continue; c.set(x, hy, z, ID.rift); c.set(x, hy - 1, z, ID.hull); for (let h = 1; h <= 3; h++) c.set(x, hy + h, z, AIR); }
    c.modified = true;
  }

  generate(cx: number, cz: number): Chunk {
    const c = new Chunk(cx, cz);
    const x0 = cx * CHUNK, z0 = cz * CHUNK;
    const set = (x: number, y: number, z: number, id: number) => { if (x >= x0 && x < x0 + CHUNK && z >= z0 && z < z0 + CHUNK && y > 0 && y < 127) c.set(x - x0, y, z - z0, id); };
    const R = S.region;
    for (let rx = Math.floor((x0 - 20) / R); rx <= Math.floor((x0 + CHUNK + 20) / R); rx++) for (let rz = Math.floor((z0 - 20) / R); rz <= Math.floor((z0 + CHUNK + 20) / R); rz++) {
      for (const k of this.rocksIn(rx, rz)) {
        const rr = rngFor(this.seed, 'ore', k.x, k.z);
        for (let x = Math.max(x0, k.x - k.r - 2); x < Math.min(x0 + CHUNK, k.x + k.r + 3); x++) for (let z = Math.max(z0, k.z - k.r - 2); z < Math.min(z0 + CHUNK, k.z + k.r + 3); z++) for (let y = k.y - k.r - 2; y <= k.y + k.r + 2; y++) {
          // 上は 平らに近く、下は とがった 岩
          const dy = y - k.y, sq = dy > 0 ? dy * 1.8 : dy * 0.7;
          const d = Math.hypot(x - k.x, sq, z - k.z) + this.n(x / 6, y / 6, z / 6) * 1.6;
          if (d > k.r) continue;
          set(x, y, z, (x * 31 + y * 17 + z * 7 + Math.floor(rr() * 3)) % 23 === 0 && d < k.r - 1.2 ? ID.ore : ID.rock);
        }
      }
      const w = this.wreckIn(rx, rz);
      if (w) {
        // こわれた宇宙船：板の床と かべ、まん中に 宝箱、光る石の 明かり
        for (let dx = -3; dx <= 3; dx++) for (let dz = -4; dz <= 4; dz++) {
          set(w.x + dx, w.y, w.z + dz, ID.hull);
          const edge = Math.abs(dx) === 3 || Math.abs(dz) === 4;
          if (edge && (dx + dz) % 3 !== 0) { set(w.x + dx, w.y + 1, w.z + dz, ID.hull); if (dz < 0) set(w.x + dx, w.y + 2, w.z + dz, ID.hull); }
          else if (!edge) { set(w.x + dx, w.y + 1, w.z + dz, AIR); set(w.x + dx, w.y + 2, w.z + dz, AIR); }
        }
        set(w.x, w.y + 1, w.z + 2, ID.chest);
        set(w.x, w.y + 1, w.z - 3, ID.glow);
      }
    }
    // 月の都・ステーション・宝の台・リング（107 章）
    for (const [x, y, z, b] of spaceSitesIn(cx, cz)) set(x, y, z, b);
    // 着く島の 帰りの裂け目（地面の 3×2。84 章）
    const [hx, hy, hz] = this.homeRift();
    for (let dx = -1; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) { set(hx + dx, hy, hz + dz, ID.rift); set(hx + dx, hy - 1, hz + dz, ID.hull); for (let h = 1; h <= 3; h++) set(hx + dx, hy + h, hz + dz, AIR); }
    return c;
  }
}
