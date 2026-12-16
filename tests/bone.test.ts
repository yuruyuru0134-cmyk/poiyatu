import { describe, it, expect } from 'vitest';
import { item } from '../src/core/registry';
import { CRAFT_RECIPES, canCraft } from '../src/gameplay/crafting';
import balance from '../src/data/balance.json';

describe('骨（25 章）', () => {
  it('T-69：ゾンビや動物が骨を落とすことがある', () => {
    for (const k of ['zombie', 'pig', 'chicken', 'shadow'] as const) expect((balance.loot[k] as { item: string }[]).some((l) => l.item === 'bone')).toBe(true);
  });
  it('T-70：骨1 → 骨粉3、骨2＋棒1 → 骨のこん棒', () => {
    const meal = CRAFT_RECIPES.find((r) => r.result.item === 'bone_meal')!;
    expect(meal.result.count).toBe(3);
    expect(canCraft([{ key: 'bone', count: 1 }] as never, meal)).toBe(true);
    const club = CRAFT_RECIPES.find((r) => r.result.item === 'bone_club')!;
    expect(canCraft([{ key: 'bone', count: 2 }, { key: 'stick', count: 1 }] as never, club)).toBe(true);
    expect(item('bone_club')!.weapon!.damage).toBe(5);
  });
});
