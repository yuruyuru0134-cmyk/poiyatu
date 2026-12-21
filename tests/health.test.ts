import { describe, it, expect } from 'vitest';
import { Health, explosionDamage, fallDamage } from '../src/gameplay/health';
import { rollLoot } from '../src/gameplay/loot';
import { makeRng } from '../src/core/rng';
import balance from '../src/data/balance.json';

describe('体力（16 の 2章）', () => {
  it('T-37：落下ダメージは「落ちた段数 − 3」', () => {
    expect(fallDamage(3)).toBe(0);
    expect(fallDamage(4)).toBe(1);
    expect(fallDamage(10)).toBe(7);
    expect(fallDamage(23)).toBe(20);
  });
  it('爆発ダメージ：中心ほど大きく、威力×2 より遠ければ 0', () => {
    expect(explosionDamage(0, 4)).toBe(57); // 本家の TNT（威力4）の中心と同じ値
    expect(explosionDamage(8, 4)).toBe(0);
    expect(explosionDamage(2, 4)).toBeGreaterThan(explosionDamage(5, 4));
  });
  it('無敵時間の間は重ねてダメージを受けない', () => {
    const h = new Health();
    h.saturation = 0; h.food = 19; // 自然回復を遅いほうに（43 の 1章）
    expect(h.damage(3, 'x')).toBe(true);
    expect(h.damage(3, 'x')).toBe(false);
    for (let i = 0; i < 10; i++) h.tick(false);
    expect(h.damage(3, 'x')).toBe(true);
    expect(h.hp).toBe(14);
  });
  it('T-38：水中 15秒で酸素が尽き、その後 1秒に 2 減る', () => {
    const h = new Health();
    h.saturation = 0; h.food = 17; // 自然回復させない
    for (let i = 0; i < 300; i++) h.tick(true);
    expect(h.air).toBe(0);
    expect(h.hp).toBe(20);
    for (let i = 0; i < 20; i++) h.tick(true);
    expect(h.hp).toBe(18);
    for (let i = 0; i < 20; i++) h.tick(true);
    expect(h.hp).toBe(16);
  });
  it('満腹度18〜19 なら 4秒ごとに 1 回復し、20 で止まる', () => {
    const h = new Health();
    h.saturation = 0; h.food = 19;
    h.damage(5, 'x');
    for (let i = 0; i < 80 * 2; i++) h.tick(false);
    expect(h.hp).toBe(17);
    // 1回ごとに疲れ 6 → 満腹度が減る（本家と同じ）。満腹度を戻せば 20 まで治って止まる
    for (let i = 0; i < 80 * 10; i++) { h.food = 19; h.tick(false); }
    expect(h.hp).toBe(20);
  });
  it('T-39：体力 0 で dead、reset で 20 に戻る', () => {
    const h = new Health();
    h.damage(25, 'ゾンビ');
    expect(h.dead).toBe(true);
    expect(h.cause).toBe('ゾンビ');
    h.reset();
    expect(h.hp).toBe(20);
  });
});

describe('敵の落とし物（16 の 6章）', () => {
  it('T-41：何度倒しても、必ず1個以上落とす', () => {
    const r = makeRng('loot');
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      for (const kind of ['zombie', 'bomb_mushroom'] as const) {
        const got = rollLoot((balance.loot as Record<string, unknown>)[kind] as never, r);
        expect(got.length).toBeGreaterThan(0);
        for (const g of got) { expect(g.count).toBeGreaterThan(0); seen.add(g.item); }
      }
    }
    // くじの中身が全部出ることがある（ランダム）
    for (const k of ['coal', 'raw_iron', 'repair_kit', 'bomb_small']) expect(seen.has(k)).toBe(true);
  });
});
