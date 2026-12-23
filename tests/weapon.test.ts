import { describe, it, expect } from 'vitest';
import { item } from '../src/core/registry';
import { weaponDps, weaponInfo, speedWord } from '../src/gameplay/weapon';
import recipes from '../src/data/recipes.json';

const REAL = ['iron_dagger', 'iron_katana', 'iron_rapier', 'iron_spear', 'iron_greatsword', 'iron_warhammer'];

describe('リアルの武器（52 の 1章）', () => {
  it('T-52-1：6種ぜんぶあって、作業台で作れる', () => {
    for (const k of REAL) {
      expect(item(k)?.weapon?.damage).toBeGreaterThan(0);
      expect((recipes as { result: { item: string } }[]).some((r) => r.result.item === k)).toBe(true);
    }
  });
  it('T-52-2：1秒あたりの強さは鉄の剣（12）の近く。どれかが強すぎ・弱すぎにならない', () => {
    expect(weaponDps(item('iron_sword')!.weapon!)).toBeCloseTo(12);
    for (const k of REAL) {
      const d = weaponDps(item(k)!.weapon!);
      expect(d).toBeGreaterThan(5);
      expect(d).toBeLessThan(14);
    }
  });
  it('T-52-3：会心は平均に入る（短剣 4×(1+0.25×0.5)=4.5、0.5秒ごと → 9）', () => {
    expect(weaponDps(item('iron_dagger')!.weapon!)).toBeCloseTo(9);
  });
  it('T-52-4：槍がいちばん遠く、短剣がいちばん近い', () => {
    const r = REAL.map((k) => item(k)!.weapon!.reach ?? 0);
    expect(Math.max(...r)).toBe(item('iron_spear')!.weapon!.reach);
    expect(Math.min(...r)).toBe(item('iron_dagger')!.weapon!.reach);
  });
  it('T-52-5：持ち替えた時の説明', () => {
    expect(speedWord(item('iron_warhammer')!.weapon!)).toBe('とてもおそい');
    expect(weaponInfo('槍', item('iron_spear')!.weapon!)).toBe('槍：威力 6・速さ ふつう・届く +2');
  });
});
