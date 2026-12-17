import { describe, it, expect } from 'vitest';
import { item } from '../src/core/registry';
import { B } from '../src/core/balance';
import RECIPES from '../src/data/recipes.json';
import { Player } from '../src/entity/player';
import { World } from '../src/world/world';
import { ANIMAL_DEFS } from '../src/entity/mobs';

const made = (k: string) => (RECIPES as { result: { item: string } }[]).some((r) => r.result.item === k);

describe('T-88 動物と暮らす（仕様書35）', () => {
  it('くら・バケツ・はさみ・防具・食べ物の作り方がある', () => {
    for (const k of ['kura', 'bucket', 'hasami', 'leather_helmet', 'leather_chestplate', 'leather_leggings', 'leather_boots', 'yoroi_chest', 'kame_helmet', 'ryu_chest', 'kairyu_legs', 'hane_boots', 'pyon_boots', 'ikasumi_pan', 'mitsu_pan']) {
      expect(item(k), k).toBeTruthy();
      expect(made(k), k).toBe(true);
    }
  });
  it('動物の資材が全部どこかで使われる（フグ以外）', () => {
    const used = JSON.stringify(RECIPES);
    for (const k of ['leather', 'wata', 'ryu_uroko', 'kairyu_uroko', 'yoroi_kara', 'kame_kara', 'hane', 'ikasumi', 'hikari_sumi', 'mitsu', 'usa_foot']) expect(used.includes(`"${k}"`), k).toBe(true);
  });
  it('手なずける・乗る・乳しぼり・毛刈りの相手が、実在する動物', () => {
    const P = B.pets;
    for (const k of [...Object.keys(P.ride), ...Object.keys(P.tame), ...Object.keys(P.milk), ...Object.keys(P.shear)]) expect(ANIMAL_DEFS[k], k).toBeTruthy();
    expect(P.tame.yamainu).toBe('bone');
    expect(P.tame.noranyan).toBe('raw_sakana');
    expect(P.tameChance).toBeCloseTo(1 / 3, 2);
  });
});

describe('T-89 乗った時の速さ・くつ', () => {
  const run = (mul: number) => {
    const w = new World('ride');
    const p = new Player();
    p.x = 0.5; p.z = 0.5; p.y = 120; p.speedMul = mul;
    for (let i = 0; i < 30; i++) p.update(w, { forward: 1, strafe: 0, jump: false, sneak: false, sprint: false }, 0.05);
    return Math.hypot(p.x - 0.5, p.z - 0.5);
  };
  it('カケウマ ＞ ノロバ ＞ 歩く', () => {
    const R = B.pets.ride;
    expect(run(R.kakeuma.speed)).toBeGreaterThan(run(R.noroba.speed));
    expect(run(R.noroba.speed)).toBeGreaterThan(run(1));
  });
  it('羽のくつで落下ダメージは半分、ピョンのくつでジャンプが高い', () => {
    expect(B.pets.haneFall).toBe(0.5);
    expect(B.pets.pyonJump).toBeGreaterThan(1);
  });
});
