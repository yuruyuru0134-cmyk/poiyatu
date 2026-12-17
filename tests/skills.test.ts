import { describe, it, expect } from 'vitest';
import { attackBonus, digMul, cookBonus, craftSave, growMul, tameBonus, migrateSkills, isCooked, SKILLS } from '../src/gameplay/skills';
import { unlockedAt, levelOk, CRAFT_RECIPES } from '../src/gameplay/crafting';

describe('T-90 レベルの種類（仕様書36）', () => {
  it('効果の数字と上限', () => {
    expect(attackBonus(0)).toBe(0); expect(attackBonus(5)).toBe(1); expect(attackBonus(100)).toBe(5);
    expect(digMul(0)).toBe(1); expect(digMul(4)).toBeCloseTo(1.2); expect(digMul(100)).toBeCloseTo(1.5);
    expect(cookBonus(10)).toBe(2); expect(cookBonus(100)).toBe(3);
    expect(craftSave(5)).toBeCloseTo(0.1); expect(craftSave(100)).toBeCloseTo(0.3);
    expect(growMul(100)).toBeCloseTo(1.3); expect(tameBonus(100)).toBeCloseTo(0.2);
  });
  it('5種類＋総合。古い保存は今までの経験値を工作へ', () => {
    expect(SKILLS).toEqual(['attack', 'dig', 'cook', 'craft', 'life']);
    expect(migrateSkills(undefined, 120)).toEqual({ attack: 0, dig: 0, cook: 0, craft: 120, life: 0 });
    expect(migrateSkills({ dig: 5 }, 120).dig).toBe(5);
  });
  it('作り方の解放は工作と料理で分かれる', () => {
    const cook = CRAFT_RECIPES.filter((r) => r.skill === 'cook');
    expect(cook.map((r) => r.result.item).sort()).toEqual(['ikasumi_pan', 'mitsu_pan']);
    expect(unlockedAt(2, 'cook').map((r) => r.result.item)).toContain('ikasumi_pan');
    expect(unlockedAt(2, 'craft').some((r) => r.skill === 'cook')).toBe(false);
    const sword = CRAFT_RECIPES.find((r) => r.result.item === 'iron_sword')!;
    expect(levelOk(sword, 2)).toBe(false); expect(levelOk(sword, 3)).toBe(true);
  });
  it('焼いた物・料理だけが料理ボーナスの対象', () => {
    expect(isCooked('cooked_gyu')).toBe(true); expect(isCooked('mitsu_pan')).toBe(true); expect(isCooked('raw_gyu')).toBe(false); expect(isCooked('apple')).toBe(false);
  });
});
