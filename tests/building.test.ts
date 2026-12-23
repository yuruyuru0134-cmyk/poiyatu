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

import { collisionBoxes, item } from '../src/core/registry';
import { Player } from '../src/entity/player';
import type { World } from '../src/world/world';

describe('ハーフブロックと階段（58 章）', () => {
  it('T-58-1：作り方は本家と同じ（3つで ハーフ6、6つで 階段4）。向きちがいは持ち物にならない', () => {
    for (const m of ['planks', 'cobblestone', 'stone', 'stone_bricks', 'bricks', 'sandstone']) {
      expect(find(`${m}_slab`)?.result.count).toBe(6);
      expect(find(`${m}_stairs`)?.result.count).toBe(4);
      expect(item(`${m}_slab_top`)).toBeUndefined();
      expect(item(`${m}_stairs_e`)).toBeUndefined();
      expect(block(blockId(`${m}_stairs_e`))!.drops[0].item).toBe(`${m}_stairs`);
    }
  });
  it('T-58-2：ハーフは下半分だけぶつかる。階段は2つの箱', () => {
    expect(collisionBoxes(blockId('stone_slab'))).toEqual([[0, 0, 0, 1, 0.5, 1]]);
    expect(collisionBoxes(blockId('stone_slab_top'))).toEqual([[0, 0.5, 0, 1, 1, 1]]);
    expect(collisionBoxes(blockId('stone_stairs'))!.length).toBe(2);
    expect(collisionBoxes(blockId('stone'))).toEqual([[0, 0, 0, 1, 1, 1]]);
  });
  it('T-58-3：ハーフの段差は歩くだけで上がる（ジャンプしない）', () => {
    const STONE = blockId('stone'), SLAB = blockId('stone_slab');
    const world = { get: (x: number, y: number, _z: number) => (y < 70 ? STONE : y === 70 && x >= 2 ? SLAB : 0) } as unknown as World;
    const p = new Player();
    p.autoJump = false;
    p.x = 0.5; p.z = 0.5; p.y = 70; p.vy = 0; p.onGround = true;
    for (let i = 0; i < 40; i++) p.update(world, { forward: 0, strafe: 1, jump: false, sneak: false, sprint: false }, 0.05);
    expect(p.x).toBeGreaterThan(2.5);
    expect(p.y).toBeCloseTo(70.5, 1);
  });
});
