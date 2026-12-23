// 最初から建っている建物（13 の 6章）。v0.1 は「木の小屋」だけ。
// 形はデータで持つ（将来 src/data/structures/*.json に移す）
import { CHUNK } from '../core/balance';
import { blockId, AIR } from '../core/registry';
import { rngFor } from '../core/rng';
import { Chunk } from './chunk';
import type { Biome } from './terrain';

const P = blockId('planks');
const L = blockId('log');
const G = blockId('glass');
const C = blockId('chest');
const T = blockId('crafting_table');
const S = blockId('bomb_small');
const R = blockId('repair_table');

/** 7×7、高さ6 の木の小屋。中にチェストと小爆弾を置く */
function hut(c: Chunk, ox: number, oy: number, oz: number) {
  const W = 7;
  for (let x = 0; x < W; x++)
    for (let z = 0; z < W; z++) {
      c.set(ox + x, oy - 1, oz + z, P); // 床
      for (let y = 0; y < 6; y++) c.set(ox + x, oy + y, oz + z, AIR);
    }
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < W; x++)
      for (let z = 0; z < W; z++) {
        const edgeX = x === 0 || x === W - 1;
        const edgeZ = z === 0 || z === W - 1;
        if (!edgeX && !edgeZ) continue;
        const corner = edgeX && edgeZ;
        let id = corner ? L : P;
        if (!corner && y === 1 && (x === 3 || z === 3)) id = G; // 窓
        if (z === 0 && x === 3 && y < 2) id = AIR; // 入口
        c.set(ox + x, oy + y, oz + z, id);
      }
  // 屋根（段になった木材）
  for (let s = 0; s < 3; s++)
    for (let x = s; x < W - s; x++)
      for (let z = s; z < W - s; z++) c.set(ox + x, oy + 4 + s, oz + z, s === 2 ? L : P);
  c.set(ox + 1, oy, oz + 5, C);
  c.set(ox + 5, oy, oz + 5, T);
  c.set(ox + 5, oy, oz + 1, S);
  c.set(ox + 1, oy, oz + 1, R); // 修理台（02 の 8.1）
}

/** 置いた小屋の位置（スポーン地点を小屋の前にするため） */
export const hutOrigins = new Map<string, [number, number, number]>();

export function placeStructure(c: Chunk, seed: string, heights: Int16Array, biomes: Biome[], isSpawnArea: boolean): boolean {
  const r = rngFor(seed, 'structure', c.cx, c.cz);
  // isSpawnArea：試作版はスポーン近くに必ず1軒置いて、すぐ試せるようにする（川や海を避けた最寄りのチャンク）
  if (!isSpawnArea && r() >= 0.04) return false; // 1チャンク最大1つ・確率4%（案）
  const ox = 4;
  const oz = 4;
  // 平らさを確認（7×7 の高さの差が 2 以内、草原か森）
  let min = 999;
  let max = -1;
  for (let x = 0; x < 7; x++)
    for (let z = 0; z < 7; z++) {
      const h = heights[(oz + z) * CHUNK + ox + x];
      const b = biomes[(oz + z) * CHUNK + ox + x];
      if (isSpawnArea ? b === 'ocean' || b === 'beach' : b !== 'plains' && b !== 'forest' && b !== 'birch_forest') return false;
      min = Math.min(min, h);
      max = Math.max(max, h);
    }
  if (max - min > (isSpawnArea ? 5 : 2)) return false;
  // 床の下のすき間を土で埋める
  const D = blockId('dirt');
  for (let x = 0; x < 7; x++)
    for (let z = 0; z < 7; z++)
      for (let y = heights[(oz + z) * CHUNK + ox + x] + 1; y < max; y++) c.set(ox + x, y, oz + z, D);
  hut(c, ox, max + 1, oz);
  hutOrigins.set(c.cx + ',' + c.cz, [c.cx * CHUNK + ox, max + 1, c.cz * CHUNK + oz]);
  return true;
}
