import { describe, it, expect } from 'vitest';
import { CRAFT_RECIPES, levelOk, unlockedAt } from '../src/gameplay/crafting';
import { addRank, applicable, cost, digMultiplier, guardBonus, sharpBonus, shouldWear, enchantLabel } from '../src/gameplay/enchant';
import { levelOf, spendLevels, xpForLevel } from '../src/gameplay/level';
import { newStack } from '../src/gameplay/inventory';

describe('レベルで物作りの解放（27 の 1章）', () => {
  it('T-71：レベルが足りないレシピは作れない', () => {
    const sword = CRAFT_RECIPES.find((r) => r.result.item === 'iron_sword')!;
    expect(levelOk(sword, 2)).toBe(false);
    expect(levelOk(sword, 3)).toBe(true);
    const table = CRAFT_RECIPES.find((r) => r.result.item === 'crafting_table')!;
    expect(levelOk(table, 0)).toBe(true);
    expect(unlockedAt(5).map((r) => r.result.item)).toContain('enhance_table');
  });
});

describe('強化（27 の 2章）', () => {
  it('T-72：値段は段階×2レベル＋段階×青晶石、効果が乗る', () => {
    expect(cost(1)).toEqual({ levels: 2, crystals: 1 });
    expect(cost(3)).toEqual({ levels: 6, crystals: 3 });
    const pick = newStack('iron_pickaxe', 1);
    expect(applicable('iron_pickaxe').map((e) => e.key)).toEqual(['dig', 'keep']);
    expect(addRank(pick, 'sharp')).toBeNull(); // ピッケルに鋭さは付かない
    expect(addRank(pick, 'dig')).toBe(1);
    addRank(pick, 'dig'); addRank(pick, 'dig');
    expect(addRank(pick, 'dig')).toBeNull(); // III まで
    expect(digMultiplier(pick)).toBeCloseTo(1.9);
    expect(enchantLabel(pick)).toBe('掘り速 III');
    const sword = newStack('iron_sword', 1); addRank(sword, 'sharp');
    expect(sharpBonus(sword)).toBe(1);
    const helm = newStack('iron_helmet', 1); addRank(helm, 'guard'); addRank(helm, 'guard');
    expect(guardBonus(helm)).toBe(2);
    // 長持ち I：傷むのは半分（乱数 0.6 なら傷まない）
    const axe = newStack('iron_axe', 1); addRank(axe, 'keep');
    expect(shouldWear(axe, () => 0.6)).toBe(false);
    expect(shouldWear(axe, () => 0.4)).toBe(true);
  });
  it('レベルを払うと、進み具合は残してレベルが下がる', () => {
    const total = xpForLevel(6) + 5; // Lv.6 と少し
    const after = spendLevels(total, 4);
    expect(levelOf(after).level).toBe(2);
    expect(levelOf(after).ratio).toBeCloseTo(levelOf(total).ratio, 1);
  });
});

import { maxHpFor } from '../src/gameplay/level';
describe('体力アップ（27 の 3章）', () => {
  it('T-73：一番高いレベル5ごとに +2、40 まで', () => {
    expect(maxHpFor(0)).toBe(20);
    expect(maxHpFor(4)).toBe(20);
    expect(maxHpFor(5)).toBe(22);
    expect(maxHpFor(12)).toBe(24);
    expect(maxHpFor(200)).toBe(40);
  });
});
