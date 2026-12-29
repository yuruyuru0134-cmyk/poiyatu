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

import { babyDigStep, progressPerTick } from '../src/gameplay/breaking';
import { blockId } from '../src/core/registry';
describe('98 の 5 おちびの 掘る速さ', () => {
  const ctx = { onGround: true, inWater: false };
  it('T-98-4 素手の 土・石は 4倍、どれも 10ティック以内', () => {
    for (const k of ['dirt', 'stone', 'log', 'obsidian']) {
      const base = progressPerTick(blockId(k), null, ctx);
      const s = babyDigStep(base);
      expect(s).toBeGreaterThanOrEqual(Math.min(1, base * 4) - 1e-9);
      expect(Math.ceil(1 / s)).toBeLessThanOrEqual(10);
    }
  });
  it('T-98-5 こわせない 岩盤は こわせない まま', () => {
    expect(babyDigStep(progressPerTick(blockId('bedrock'), null, ctx))).toBe(0);
  });
});
