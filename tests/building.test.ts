import { describe, it, expect } from 'vitest';
import { blockId, block } from '../src/core/registry';
import { TerrainGenerator } from '../src/world/terrain';
import recipes from '../src/data/recipes.json';

type R = { type: string; result: { item: string; count: number }; input?: string; pattern?: string[] };
const find = (k: string) => (recipes as R[]).find((r) => r.result.item === k && r.type !== 'smelt');

describe('建築ブロック（57 章）', () => {
  it('T-57-1：作り方と数は本家と同じ', () => {
    expect(find('stone_bricks')?.result.count).toBe(4); // 石4 → 石レンガ4
    expect(find('bricks')?.result.count).toBe(1); // レンガ4 → レンガブロック1
    expect(find('sandstone')?.result.count).toBe(1);
    expect((recipes as R[]).some((r) => r.type === 'smelt' && r.input === 'clay_ball' && r.result.item === 'brick')).toBe(true);
    expect((recipes as R[]).some((r) => r.type === 'smelt' && r.input === 'stone' && r.result.item === 'smooth_stone')).toBe(true);
    expect(block(blockId('clay'))!.drops[0]).toEqual({ item: 'clay_ball', count: 4 });
  });
  it('T-57-2：海の底に粘土ができる（同じシードなら同じ）', { timeout: 20000 }, () => {
    const count = (seed: string) => {
      const g = new TerrainGenerator(seed);
      let n = 0;
      for (let cx = -4; cx < 4; cx++) for (let cz = -4; cz < 4; cz++) {
        const c = g.generate(cx, cz);
        for (let y = 20; y < 70; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (c.get(x, y, z) === blockId('clay')) n++;
      }
      return n;
    };
    const a = count('clay-test');
    expect(a).toBeGreaterThan(0);
    expect(count('clay-test')).toBe(a);
  });
});
