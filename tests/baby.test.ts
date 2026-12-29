import { describe, it, expect } from 'vitest';
import { mobDamage, kidRules, starveFloor } from '../src/gameplay/difficulty';
import { B } from '../src/core/balance';
import { Player } from '../src/entity/player';

describe('98 おちびモード', () => {
  it('T-98-1 敵の こうげきは どんなに 強くても 1', () => {
    expect(mobDamage('baby', 20)).toBe(1);
    expect(mobDamage('baby', 0.5)).toBe(0.5);
    expect(mobDamage('baby', 0)).toBe(0);
  });
  it('T-98-2 やさしい決まり（矢が へらない・ふっ飛ばされない）も 入る。おなかで へらない', () => {
    expect(kidRules('baby')).toBe(true);
    expect(starveFloor('baby')).toBe(10);
  });
  it('T-98-3 体力は 半分より へらない・空へ ふわっと 上がれる', () => {
    expect(B.baby.minHp).toBe(10);
    expect(B.baby.rise).toBeGreaterThan(0);
    const p = new Player();
    expect(p.babyFly).toBe(false);
  });
});
