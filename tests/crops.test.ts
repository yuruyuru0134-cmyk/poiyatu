import { describe, it, expect } from 'vitest';
import { item, block, blockId } from '../src/core/registry';
import { smeltOf } from '../src/gameplay/crafting';

describe('作物（64 章）', () => {
  it('T-64-1：ニンジン・ジャガイモ・ビーツは 8段階で育ち、どの段階も「名前_段階」のブロックがある', () => {
    for (const c of ['wheat', 'carrot', 'potato', 'beetroot']) for (let i = 0; i < 8; i++) {
      const d = block(blockId(`${c}_${i}`))!;
      expect(d.crop).toBe(i);
      expect(d.cropOf).toBe(c);
    }
    expect(item('carrot')!.plant).toBe('carrot_0');
    expect(item('potato')!.plant).toBe('potato_0');
    expect(item('beetroot_seeds')!.plant).toBe('beetroot_0');
  });
  it('T-64-2：食べ物の数値は本家と同じ', () => {
    expect(item('carrot')!.food).toEqual({ hunger: 3, saturation: 3.6 });
    expect(item('potato')!.food).toEqual({ hunger: 1, saturation: 0.6 });
    expect(item('baked_potato')!.food).toEqual({ hunger: 5, saturation: 6 });
    expect(item('beetroot')!.food).toEqual({ hunger: 1, saturation: 1.2 });
    expect(smeltOf('potato')?.result.item).toBe('baked_potato');
  });
  it('T-64-3：育ちきると収穫が増える（ジャガイモは たまに毒のあるジャガイモ）', () => {
    expect(block(blockId('carrot_7'))!.drops[0].count).toBeGreaterThan(1);
    expect(block(blockId('potato_7'))!.drops.some((d) => d.item === 'poisonous_potato')).toBe(true);
    expect(block(blockId('beetroot_7'))!.drops.map((d) => d.item)).toEqual(['beetroot', 'beetroot_seeds']);
  });
});

import { TILE_NAMES, COLS, ROWS } from '../src/render/atlas';
describe('絵の表（atlas）', () => {
  it('T-64-4：絵の数が表のマスに入りきる（入りきらないと別の絵が出る）', () => {
    expect(TILE_NAMES.length).toBeLessThanOrEqual(COLS * ROWS);
  });
});

import { CRAFT_RECIPES, craft } from '../src/gameplay/crafting';
import { countOf } from '../src/gameplay/inventory';
import { TerrainGenerator } from '../src/world/terrain';
import { B } from '../src/core/balance';
describe('ケーキ（65 章）', () => {
  it('T-65-1：ケーキは ミルク3・砂糖2・卵1・小麦3。作るとバケツが3つもどる（本家と同じ）', () => {
    const r = CRAFT_RECIPES.find((x) => x.result.item === 'cake')!;
    const slots = [{ key: 'milk_bucket', count: 1 }, { key: 'milk_bucket', count: 1 }, { key: 'milk_bucket', count: 1 }, { key: 'sugar', count: 2 }, { key: 'egg', count: 1 }, { key: 'wheat', count: 3 }, ...Array.from({ length: 6 }, () => ({ key: '', count: 0 }))];
    expect(craft(slots, r)).toBe(0);
    expect(countOf(slots, 'cake')).toBe(1);
    expect(countOf(slots, 'bucket')).toBe(3);
  });
  it('T-65-2：ケーキは7切れ、1切れ 満腹2・もち0.4。食べるほど欠ける。ニワトリの卵は 5〜10分ごと', () => {
    expect(B.cake.slices).toBe(7);
    expect([B.cake.sliceHunger, B.cake.sliceSat]).toEqual([2, 0.4]);
    expect(block(blockId('cake_3'))!.boxes![0][0]).toBeGreaterThan(block(blockId('cake'))!.boxes![0][0]);
    expect([B.cake.eggMin, B.cake.eggMax]).toEqual([6000, 12000]);
    expect(CRAFT_RECIPES.find((x) => x.result.item === 'sugar')?.ingredients).toEqual(['sugar_cane']);
  });
  it('T-65-3：サトウキビが 水のとなりに生える', { timeout: 30000 }, () => {
    const g = new TerrainGenerator('cane-test');
    let n = 0;
    for (let cx = -6; cx < 6; cx++) for (let cz = -6; cz < 6; cz++) {
      const c = g.generate(cx, cz);
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) for (let y = 60; y < 68; y++) if (c.get(x, y, z) === blockId('sugar_cane')) n++;
    }
    expect(n).toBeGreaterThan(0);
  });
});
