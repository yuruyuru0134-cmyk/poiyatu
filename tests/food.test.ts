import { describe, it, expect } from 'vitest';
import { Health } from '../src/gameplay/health';
import { item, block, blockId } from '../src/core/registry';
import { canCraft, craft, smeltOf, CRAFT_RECIPES } from '../src/gameplay/crafting';

describe('食べ物と満腹度（21 の 1章）', () => {
  it('T-58：疲れ 4 で隠し満腹度→満腹度の順に 1 減る', () => {
    const h = new Health();
    h.hunger = true;
    h.saturation = 1;
    h.exhaust(4);
    expect(h.saturation).toBe(0);
    expect(h.food).toBe(20);
    h.exhaust(4);
    expect(h.food).toBe(19);
  });
  it('T-59：満腹度 18 未満では自然回復しない', () => {
    const h = new Health();
    h.hunger = true;
    h.food = 17; h.saturation = 0;
    h.hp = 10;
    for (let i = 0; i < 400; i++) h.tick(false);
    expect(h.hp).toBe(10);
    h.food = 20;
    for (let i = 0; i < 400; i++) h.tick(false);
    expect(h.hp).toBeGreaterThan(10);
  });
  it('T-60：空腹（満腹度 0）では 1 まで減るが、死にはしない', () => {
    const h = new Health();
    h.hunger = true;
    h.food = 0; h.saturation = 0;
    for (let i = 0; i < 20 * 300; i++) h.tick(false);
    expect(h.hp).toBe(1);
  });
  it('食べると満腹度が増え、隠し満腹度は満腹度を超えない', () => {
    const h = new Health();
    h.food = 10; h.saturation = 0;
    const f = item('cooked_moko')!.food!;
    h.eat(f.hunger, f.saturation);
    expect(h.food).toBe(18);
    expect(h.saturation).toBeLessThanOrEqual(18);
  });
});

describe('畑と作物（21 の 3章）', () => {
  it('T-61：小麦は 8段階、最後の段階だけ小麦が取れる', () => {
    for (let s = 0; s < 8; s++) expect(block(blockId(`wheat_${s}`))!.crop).toBe(s);
    expect(block(blockId('wheat_7'))!.drops?.some((d) => d.item === 'wheat')).toBe(true);
    expect(block(blockId('wheat_3'))!.drops?.some((d) => d.item === 'wheat') ?? false).toBe(false);
  });
  it('小麦3つでパン、生肉はかまどで焼ける', () => {
    expect(canCraft([{ key: 'wheat', count: 3 }] as never, CRAFT_RECIPES.find((r) => r.result.item === 'bread')!)).toBe(true);
    expect(smeltOf('raw_moko')?.result.item).toBe('cooked_moko');
    expect(smeltOf('raw_bird')?.result.item).toBe('cooked_bird');
  });
});

describe('調理キット（21 の 4章）', () => {
  const kitRecipe = CRAFT_RECIPES.find((r) => r.result.item === 'cooked_moko' && r.tool === 'cooking_kit')!;
  it('T-68：調理キットを持っていれば生肉を焼ける。キットはなくならない', () => {
    expect(canCraft([{ key: 'raw_moko', count: 1 }] as never, kitRecipe)).toBe(false);
    const slots = [{ key: 'raw_moko', count: 2 }, { key: 'cooking_kit', count: 1 }, { key: '', count: 0 }];
    expect(canCraft(slots as never, kitRecipe)).toBe(true);
    craft(slots as never, kitRecipe);
    expect(slots.find((s) => s.key === 'cooking_kit')?.count).toBe(1);
    expect(slots.find((s) => s.key === 'cooked_moko')?.count).toBe(1);
  });
  it('生肉はそのまま食べ物', () => {
    expect(item('raw_moko')!.food!.hunger).toBe(3);
    expect(item('raw_bird')!.food!.hunger).toBe(2);
  });
});
