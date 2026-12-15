import { describe, it, expect } from 'vitest';
import { addItem, countOf, empty, removeItem, type Slot } from '../src/gameplay/inventory';
import { CRAFT_RECIPES, canCraft, craft, fitsSmall, furnaceTick, needs, newFurnace } from '../src/gameplay/crafting';
import { item, blockId } from '../src/core/registry';

const inv = (n = 36): Slot[] => Array.from({ length: n }, empty);
const find = (key: string) => CRAFT_RECIPES.find((r) => r.result.item === key)!;

describe('持ち物（19 の 1章）', () => {
  it('同じ物は 64 まで重なり、道具は1つずつ。入りきらない数を返す', () => {
    const s = inv(4);
    expect(addItem(s, 'planks', 100)).toBe(0);
    expect(s.map((x) => x.count)).toEqual([64, 36, 0, 0]);
    expect(addItem(s, 'planks', 50)).toBe(0);
    expect(s.map((x) => x.count)).toEqual([64, 64, 22, 0]);
    expect(addItem(s, 'iron_pickaxe', 2)).toBe(1); // 残り1枠に1本だけ
    expect(s[3].dur).toBe(250);
    expect(countOf(s, 'planks')).toBe(150);
  });
  it('取り除くときは足りなければ何もしない', () => {
    const s = inv(3);
    addItem(s, 'coal', 5);
    expect(removeItem(s, 'coal', 6)).toBe(false);
    expect(removeItem(s, 'coal', 5)).toBe(true);
    expect(s[0].key).toBe('');
  });
});

describe('物作り（19 の 2〜4章）', () => {
  it('レシピの結果と材料は、全部あるアイテムかブロック', () => {
    for (const r of CRAFT_RECIPES) {
      expect(item(r.result.item), r.result.item).toBeTruthy();
      for (const k of needs(r).keys()) expect(item(k), k).toBeTruthy();
    }
  });
  it('原木 → 木材 → 作業台 → 棒 → 木のツルハシ（本家と同じ流れ）', () => {
    const s = inv();
    addItem(s, 'log', 3);
    for (let i = 0; i < 3; i++) expect(craft(s, find('planks'))).toBe(0);
    expect(countOf(s, 'planks')).toBe(12);
    expect(fitsSmall(find('crafting_table'))).toBe(true);
    craft(s, find('crafting_table'));
    craft(s, find('stick'));
    expect(countOf(s, 'stick')).toBe(4);
    const pick = find('wooden_pickaxe');
    expect(fitsSmall(pick)).toBe(false); // 作業台が要る
    expect(canCraft(s, pick)).toBe(true);
    craft(s, pick);
    expect(countOf(s, 'wooden_pickaxe')).toBe(1);
    expect(countOf(s, 'planks')).toBe(12 - 4 - 2 - 3);
  });
  it('かまど：鉄の原石を石炭で焼くと鉄の延べ棒（1個10秒、石炭1つで8個）', () => {
    const f = newFurnace();
    f.input = { key: 'raw_iron', count: 9 };
    f.fuel = { key: 'coal', count: 1 };
    let done = 0;
    for (let t = 0; t < 200 * 9 + 10; t++) if (furnaceTick(f)) done++;
    expect(done).toBe(8);
    expect(f.output).toEqual({ key: 'iron_ingot', count: 8 });
    expect(f.input.count).toBe(1);
  });
  it('かまどは置けるブロック', () => {
    expect(blockId('furnace')).toBeGreaterThan(0);
  });
});
