// 46 章：料理レベルで焼く速さ
import { describe, expect, it } from 'vitest';
import { cookSpeed } from '../src/gameplay/skills';
import { furnaceTick, newFurnace, smeltOf, CRAFT_RECIPES } from '../src/gameplay/crafting';
import { item } from '../src/core/registry';

describe('T-99 料理レベルで焼く速さ', () => {
  it('Lv0 は 1倍、Lv10 は 1.5倍、Lv40 以上は 3倍', () => {
    expect(cookSpeed(0)).toBe(1);
    expect(cookSpeed(10)).toBeCloseTo(1.5);
    expect(cookSpeed(40)).toBeCloseTo(3);
    expect(cookSpeed(99)).toBeCloseTo(3);
  });
  it('速さ 2 なら半分の時間で焼ける', () => {
    void CRAFT_RECIPES;
    const raw = ['raw_moko', 'raw_bird', 'raw_gyu'].find((k) => smeltOf(k) && item(smeltOf(k)!.result.item)?.food)!;
    const time = smeltOf(raw)!.time ?? 200;
    const run = (sp: number) => {
      const f = newFurnace();
      f.input = { key: raw, count: 1 }; f.fuel = { key: 'coal', count: 1 };
      let n = 0;
      while (!furnaceTick(f, () => sp) && n < 1000) n++;
      return n + 1;
    };
    expect(run(1)).toBe(time);
    expect(run(2)).toBe(Math.ceil(time / 2));
  });
});
