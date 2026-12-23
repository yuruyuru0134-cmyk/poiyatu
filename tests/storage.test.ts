import { describe, expect, it } from 'vitest';
import { anvilCombine, anvilRepair, grindCombine, grindXp, mergeEnchants, repairMaterial, maxDur } from '../src/gameplay/anvil';
import { armorReduce } from '../src/gameplay/armor';
import { item, block, blockId } from '../src/core/registry';
import RECIPES from '../src/data/recipes.json';

describe('70 収納・金床・砥石・防具', () => {
  it('T-70-1 金床で2つ合わせる：残り＋残り＋12%', () => {
    const m = maxDur('iron_sword');
    const r = anvilCombine({ key: 'iron_sword', count: 1, dur: 100 }, { key: 'iron_sword', count: 1, dur: 50, ench: { sharp: 1 } })!;
    expect(r.result.dur).toBe(Math.min(m, 150 + Math.floor(m * 0.12)));
    expect(r.levels).toBe(3);
    expect(r.result.ench).toEqual({ sharp: 1 });
  });
  it('T-70-2 強化を合わせる：同じ段階なら+1、上限まで', () => {
    expect(mergeEnchants({ sharp: 2 }, { sharp: 2 })).toEqual({ sharp: 3 });
    expect(mergeEnchants({ sharp: 1 }, { sharp: 3 })).toEqual({ sharp: 3 });
    expect(mergeEnchants({ keep: 3 }, { keep: 3 }).keep).toBeLessThanOrEqual(3);
  });
  it('T-70-3 材料で直す：1つで最大の25%、材料は作るのに使った物', () => {
    expect(repairMaterial('iron_pickaxe')).toBe('iron_ingot');
    expect(repairMaterial('diamond_chestplate')).toBe('diamond');
    expect(repairMaterial('wooden_sword')).toBe('planks');
    const m = maxDur('iron_pickaxe');
    const r = anvilRepair({ key: 'iron_pickaxe', count: 1, dur: 10 }, 9)!;
    expect(r.used).toBe(Math.ceil((m - 10) / Math.floor(m * 0.25)));
    expect(r.dur).toBe(m);
  });
  it('T-70-4 砥石：2つで +5%、強化を外すと経験値', () => {
    const m = maxDur('iron_sword');
    expect(grindCombine({ key: 'iron_sword', count: 1, dur: 10 }, { key: 'iron_sword', count: 1, dur: 10 })!.dur).toBe(20 + Math.floor(m * 0.05));
    expect(grindXp({ key: 'iron_sword', count: 1, ench: { sharp: 2, keep: 1 } })).toBe(9);
  });
  it('T-70-5 金とダイヤの防具は本家の数値。ダイヤはかたさ2で強い攻撃に強い', () => {
    expect(['helmet', 'chestplate', 'leggings', 'boots'].map((p) => item('gold_' + p)!.armor!.points)).toEqual([2, 5, 3, 1]);
    expect(['helmet', 'chestplate', 'leggings', 'boots'].map((p) => item('diamond_' + p)!.armor!.points)).toEqual([3, 8, 6, 3]);
    expect(item('diamond_chestplate')!.armor!.durability).toBe(528);
    expect(armorReduce(20, 20, 8)).toBeLessThan(armorReduce(20, 20, 0));
  });
  it('T-70-6 ランタン・光る石は明るさ15、樽・金床・砥石が作れる', () => {
    expect(block(blockId('lantern'))!.light).toBe(15);
    expect(block(blockId('glowstone'))!.light).toBe(15);
    for (const k of ['barrel', 'anvil', 'grindstone', 'lantern', 'glowstone', 'iron_block']) expect((RECIPES as { result: { item: string } }[]).some((r) => r.result.item === k), k).toBe(true);
  });
});
