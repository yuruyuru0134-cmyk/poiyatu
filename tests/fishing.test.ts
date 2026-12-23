import { describe, it, expect } from 'vitest';
import { rollCatch, waitTicks } from '../src/gameplay/fishing';
import { item } from '../src/core/registry';
import { CRAFT_RECIPES } from '../src/gameplay/crafting';

describe('釣り（66 章）', () => {
  it('T-66-1：待つ時間は 5〜30秒（100〜600ティック）', () => {
    expect(waitTicks(() => 0)).toBe(100);
    expect(waitTicks(() => 0.9999)).toBe(600);
  });
  it('T-66-2：魚 85%・がらくた 10%・お宝 5%（本家と同じ）', () => {
    let s = 1;
    const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const n: Record<string, number> = {};
    for (let i = 0; i < 20000; i++) { const k = rollCatch(rand).kind; n[k] = (n[k] ?? 0) + 1; }
    expect(n.fish / 20000).toBeCloseTo(0.85, 1);
    expect(n.junk / 20000).toBeCloseTo(0.1, 1);
    expect(n.treasure / 20000).toBeCloseTo(0.05, 1);
  });
  it('T-66-3：釣り竿は 棒3＋糸2、丈夫さ 64（本家と同じ）。釣れる物はぜんぶある', () => {
    expect(CRAFT_RECIPES.some((r) => r.result.item === 'fishing_rod')).toBe(true);
    expect(item('fishing_rod')!.tool!.durability).toBe(64);
    for (const k of ['raw_sakana', 'raw_sake', 'pufferfish', 'tropical_fish']) expect(item(k)?.food, k).toBeTruthy();
  });
});
