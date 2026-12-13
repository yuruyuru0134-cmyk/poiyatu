// 地形生成（09 地形生成仕様書）。同じシードなら必ず同じ地形になる
import { createNoise2D, createNoise3D } from 'simplex-noise';
import { makeRng, rngFor, randInt, type Rand } from '../core/rng';
import { CHUNK, HEIGHT, SEA } from '../core/balance';
import { blockId, AIR } from '../core/registry';
import { Chunk } from './chunk';
import { placeStructure } from './structures';

const ID = {
  grass: blockId('grass'),
  dirt: blockId('dirt'),
  stone: blockId('stone'),
  sand: blockId('sand'),
  gravel: blockId('gravel'),
  water: blockId('water'),
  bedrock: blockId('bedrock'),
  log: blockId('log'),
  leaves: blockId('leaves'),
  coal: blockId('coal_ore'),
  iron: blockId('iron_ore'),
};

export type Biome = 'plains' | 'forest' | 'beach' | 'ocean' | 'mountain';

/** 小数を決まった桁で丸めて、端末による計算の差を消す（09 の 1章） */
function q(v: number): number {
  return Math.round(v * 1e6) / 1e6;
}

export class TerrainGenerator {
  private hNoise: (x: number, y: number) => number;
  private mNoise: (x: number, y: number) => number;
  private tNoise: (x: number, y: number) => number;
  private wNoise: (x: number, y: number) => number;
  private cave: (x: number, y: number, z: number) => number;
  private cave2: (x: number, y: number, z: number) => number;

  constructor(readonly seed: string) {
    this.hNoise = createNoise2D(makeRng(seed + ':height'));
    this.mNoise = createNoise2D(makeRng(seed + ':mountain'));
    this.tNoise = createNoise2D(makeRng(seed + ':temp'));
    this.wNoise = createNoise2D(makeRng(seed + ':wet'));
    this.cave = createNoise3D(makeRng(seed + ':cave'));
    this.cave2 = createNoise3D(makeRng(seed + ':cave2'));
  }

  /** 地面の高さ（周波数違いのノイズを重ねる＝オクターブ） */
  heightAt(x: number, z: number): number {
    let n = 0;
    let amp = 1;
    let freq = 1 / 160;
    let norm = 0;
    for (let o = 0; o < 4; o++) {
      n += this.hNoise(x * freq, z * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    n = q(n / norm); // -1〜1
    const m = q(Math.max(0, this.mNoise(x / 300, z / 300))); // 山の強さ 0〜1
    const base = SEA + 4 + n * 14;
    const mountain = m * m * 46;
    return Math.max(2, Math.min(HEIGHT - 20, Math.floor(base + mountain)));
  }

  biomeAt(x: number, z: number, h: number): Biome {
    if (h < SEA - 1) return 'ocean';
    if (h <= SEA + 1) return 'beach';
    if (h > SEA + 26) return 'mountain';
    const temp = q(this.tNoise(x / 400, z / 400));
    const wet = q(this.wNoise(x / 350, z / 350));
    if (temp < -0.45) return 'mountain';
    return wet > 0.1 ? 'forest' : 'plains';
  }

  generate(cx: number, cz: number): Chunk {
    const c = new Chunk(cx, cz);
    const heights = new Int16Array(CHUNK * CHUNK);
    const biomes: Biome[] = new Array(CHUNK * CHUNK);

    // 1〜4：高さ・バイオーム・地層・水
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx;
        const wz = cz * CHUNK + lz;
        const h = this.heightAt(wx, wz);
        const biome = this.biomeAt(wx, wz, h);
        heights[lz * CHUNK + lx] = h;
        biomes[lz * CHUNK + lx] = biome;
        for (let y = 0; y <= Math.max(h, SEA); y++) {
          let id = AIR;
          if (y === 0) id = ID.bedrock;
          else if (y <= h - 4) id = ID.stone;
          else if (y < h) id = biome === 'beach' || biome === 'ocean' ? ID.sand : ID.dirt;
          else if (y === h) {
            if (biome === 'ocean') id = (wx * 7 + wz * 13) % 5 === 0 ? ID.gravel : ID.sand;
            else if (biome === 'beach') id = ID.sand;
            else if (biome === 'mountain' && h > SEA + 34) id = ID.stone;
            else id = ID.grass;
          } else if (y <= SEA) id = ID.water;
          c.set(lx, y, lz, id);
        }
      }
    }

    // 5：洞窟（3D ノイズ2枚が両方 0 に近い所＝細長いトンネル）
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx;
        const wz = cz * CHUNK + lz;
        const h = heights[lz * CHUNK + lx];
        const top = Math.min(h - 1, h <= SEA + 1 ? h - 6 : h - 1);
        for (let y = 4; y <= top; y++) {
          const a = q(this.cave(wx / 40, y / 28, wz / 40));
          const b = q(this.cave2(wx / 40, y / 28, wz / 40));
          if (a * a + b * b < 0.012) c.set(lx, y, lz, AIR);
        }
      }
    }

    // 6：鉱石
    const r = rngFor(this.seed, 'ore', cx, cz);
    this.veins(c, r, ID.coal, 15, 5, 90, 4, 12);
    this.veins(c, r, ID.iron, 8, 5, 60, 3, 8);

    // 7：木（チャンクの端から2マス内側だけに置き、隣のチャンクにはみ出さない）
    const tr = rngFor(this.seed, 'tree', cx, cz);
    const tries = 10;
    for (let i = 0; i < tries; i++) {
      const lx = randInt(tr, 2, CHUNK - 3);
      const lz = randInt(tr, 2, CHUNK - 3);
      const roll = tr();
      const biome = biomes[lz * CHUNK + lx];
      const chance = biome === 'forest' ? 0.55 : biome === 'plains' ? 0.06 : biome === 'mountain' ? 0.08 : 0;
      if (roll < chance) {
        const h = heights[lz * CHUNK + lx];
        if (c.get(lx, h, lz) === ID.grass) this.tree(c, lx, h + 1, lz, tr);
      }
    }

    // 8：建物（13 の 6章）
    placeStructure(c, this.seed, heights, biomes);

    c.dirty = true;
    return c;
  }

  private veins(c: Chunk, r: Rand, id: number, count: number, minY: number, maxY: number, minSize: number, maxSize: number) {
    for (let i = 0; i < count; i++) {
      let x = randInt(r, 0, CHUNK - 1);
      let y = randInt(r, minY, maxY);
      let z = randInt(r, 0, CHUNK - 1);
      const size = randInt(r, minSize, maxSize);
      for (let k = 0; k < size; k++) {
        if (c.get(x, y, z) === ID.stone) c.set(x, y, z, id);
        x = Math.min(CHUNK - 1, Math.max(0, x + randInt(r, -1, 1)));
        y = Math.min(HEIGHT - 1, Math.max(1, y + randInt(r, -1, 1)));
        z = Math.min(CHUNK - 1, Math.max(0, z + randInt(r, -1, 1)));
      }
    }
  }

  private tree(c: Chunk, x: number, y: number, z: number, r: Rand) {
    const trunk = randInt(r, 4, 6);
    for (let dy = -2; dy <= 1; dy++) {
      const ly = y + trunk + dy;
      const rad = dy >= 0 ? 1 : 2;
      for (let dx = -rad; dx <= rad; dx++)
        for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) === rad && Math.abs(dz) === rad && (dy === 1 || r() < 0.4)) continue;
          if (c.get(x + dx, ly, z + dz) === AIR) c.set(x + dx, ly, z + dz, ID.leaves);
        }
    }
    for (let i = 0; i < trunk; i++) c.set(x, y + i, z, ID.log);
  }
}
