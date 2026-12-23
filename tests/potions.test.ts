import { describe, expect, it } from 'vitest';
import { brew, potionKind, Effects, POTIONS } from '../src/gameplay/potions';
import { item } from '../src/core/registry';
import RECIPES from '../src/data/recipes.json';

describe('76 くすり・ネザライト', () => {
  it('T-76-1 作り方は本家と同じ順：水→へんな→効き目→長い／強い／投げる', () => {
    expect(brew('potion_water', 'nether_wart')).toBe('potion_awkward');
    expect(brew('potion_awkward', 'sugar')).toBe('potion_speed');
    expect(brew('potion_awkward', 'blaze_powder')).toBe('potion_strength');
    expect(brew('potion_awkward', 'magma_cream')).toBe('potion_fire_res');
    expect(brew('potion_speed', 'redstone')).toBe('potion_speed_long');
    expect(brew('potion_speed', 'glowstone_dust')).toBe('potion_speed_strong');
    expect(brew('potion_speed', 'fermented_yatsume')).toBe('potion_slowness');
    expect(brew('potion_healing', 'fermented_yatsume')).toBe('potion_harming');
    expect(brew('potion_night_vision_long', 'fermented_yatsume')).toBe('potion_invisibility_long');
    expect(brew('potion_poison', 'gunpowder')).toBe('splash_poison');
    expect(brew('potion_water', 'sugar')).toBeNull();
    expect(brew('potion_fire_res', 'glowstone_dust')).toBeNull();
  });
  it('T-76-2 時間は本家と同じ（スピード3:00・長い8:00・強い1:30、再生0:45）', () => {
    expect(potionKind('potion_speed')!.ticks).toBe(3600);
    expect(potionKind('potion_speed_long')!.ticks).toBe(9600);
    expect(potionKind('potion_speed_strong')!.ticks).toBe(1800);
    expect(potionKind('potion_regen')!.ticks).toBe(900);
    expect(potionKind('splash_slowness_strong')!.level).toBe(4);
    for (const p of POTIONS) expect(item('potion_' + p.key), p.key).toBeTruthy();
  });
  it('T-76-3 効き目：スピード+20%・のろさ−15%・力+3・跳躍', () => {
    const e = new Effects();
    e.add('speed', 2, 100);
    expect(e.speedMul()).toBeCloseTo(1.4);
    e.add('slowness', 1, 100);
    expect(e.speedMul()).toBeCloseTo(1.4 * 0.85);
    e.add('strength', 1, 100);
    expect(e.attackAdd()).toBe(3);
    e.add('jump', 1, 100);
    expect(e.jumpMul()).toBeGreaterThan(1);
    for (let i = 0; i < 101; i++) e.tick();
    expect(e.list.size).toBe(0);
  });
  it('T-76-4 ネザライト：ダイヤより強い（かたさ3）、インゴットは かけら4＋金4', () => {
    expect(item('netherite_chestplate')!.armor!.toughness).toBe(3);
    expect(item('netherite_pickaxe')!.tool!.durability).toBe(2031);
    const r = (RECIPES as { result: { item: string }; ingredients?: string[] }[]).find((x) => x.result.item === 'netherite_ingot')!;
    expect(r.ingredients!.filter((k) => k === 'netherite_scrap').length).toBe(4);
  });
});
