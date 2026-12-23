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
