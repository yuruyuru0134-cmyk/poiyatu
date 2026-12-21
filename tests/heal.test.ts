// 43 章：回復（自然回復・金のリンゴ・回復薬）
import { describe, expect, it } from 'vitest';
import { Health } from '../src/gameplay/health';
import { item } from '../src/core/registry';
import { CRAFT_RECIPES } from '../src/gameplay/crafting';

const run = (h: Health, n: number) => { for (let i = 0; i < n; i++) h.tick(false); };

describe('T-98 自然回復（本家と同じ）', () => {
  it('満腹度20・隠し満腹度ありなら 0.5秒（10ティック）ごとに 1', () => {
    const h = new Health(); h.hp = 10; h.food = 20; h.saturation = 5;
    run(h, 40);
    expect(h.hp).toBe(14);
  });
  it('満腹度18〜19 なら 4秒（80ティック）ごとに 1', () => {
    const h = new Health(); h.hp = 10; h.food = 19; h.saturation = 0;
    run(h, 160);
    expect(h.hp).toBe(12);
  });
  it('満腹度17 以下は治らない', () => {
    const h = new Health(); h.hp = 10; h.food = 17; h.saturation = 0;
    run(h, 400);
    expect(h.hp).toBe(10);
  });
  it('はやい回復は隠し満腹度を 1回 1.5 使う', () => {
    const h = new Health(); h.hp = 10; h.food = 20; h.saturation = 3; h.exhaustion = 0;
    run(h, 20); // 2回治る → 疲れ 12 → 隠し満腹度 3 減る
    expect(h.hp).toBe(12);
    expect(h.saturation).toBe(0);
  });
});

describe('T-98 金のリンゴと回復薬', () => {
  it('金のリンゴ：金インゴット8＋リンゴ。満腹でも食べられ、再生II 5秒で 4 治り、黄色い体力 4（2分）', () => {
    const r = CRAFT_RECIPES.find((x) => x.result.item === 'golden_apple')!;
    expect(r.pattern!.join('').split('').filter((c) => c === 'G').length).toBe(8);
    const f = item('golden_apple')!.food!;
    expect(f.always).toBe(true);
    const h = new Health(); h.hp = 10; h.food = 17; h.saturation = 0;
    h.addRegen(f.regen![0], f.regen![1]); h.addAbsorb(f.absorb![0], f.absorb![1]);
    run(h, 100);
    expect(h.hp).toBe(14);
    expect(h.absorb).toBe(4);
    run(h, 2300);
    expect(h.absorb).toBe(0);
  });
  it('黄色い体力から先に減る', () => {
    const h = new Health(); h.hp = 20; h.addAbsorb(4, 2400);
    h.damage(6, 'test');
    expect(h.absorb).toBe(0);
    expect(h.hp).toBe(18);
  });
  it('回復薬：すぐ 4 治る。ガラスびんが残る', () => {
    const p = item('healing_potion')!.potion!;
    expect(p.heal).toBe(4);
    expect(p.leaves).toBe('glass_bottle');
    const h = new Health(); h.hp = 5; h.heal(p.heal);
    expect(h.hp).toBe(9);
  });
});
