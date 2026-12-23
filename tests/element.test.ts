import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { Mobs, statusSpeed } from '../src/entity/mobs';
import { item } from '../src/core/registry';
import { B } from '../src/core/balance';
import recipes from '../src/data/recipes.json';

const dry = { get: () => 0 } as never;
const wet = { get: () => 10 } as never; // 水

describe('属性の剣（53 章）', () => {
  it('T-53-1：3本あって、ダイヤの剣＋素材4つで作れる', () => {
    for (const [k, el] of [['flame_sword', 'flame'], ['ice_sword', 'ice'], ['wind_sword', 'wind']]) {
      expect(item(k)?.weapon?.element).toBe(el);
      const r = (recipes as { result: { item: string }; ingredients?: string[] }[]).find((x) => x.result.item === k);
      expect(r?.ingredients?.[0]).toBe('diamond_sword');
      expect(r?.ingredients?.length).toBe(5);
    }
  });
  it('T-53-2：燃えると 1秒ごとに 1 減り、8秒で 8 減る', () => {
    const mobs = new Mobs(new THREE.Scene());
    const m = mobs.add('zombie', 0, 70, 0);
    const hp = m.hp;
    mobs.addStatus(m, 'burn', B.element.flame.burnTicks);
    for (let i = 0; i < B.element.flame.burnTicks; i++) mobs.statusTick(m, dry);
    expect(hp - m.hp).toBe(8);
    expect(m.burn).toBe(0);
  });
  it('T-53-3：水に入ると火が消える', () => {
    const mobs = new Mobs(new THREE.Scene());
    const m = mobs.add('zombie', 0, 70, 0);
    mobs.addStatus(m, 'burn', 100);
    mobs.statusTick(m, wet);
    expect(m.burn).toBe(0);
  });
  it('T-53-4：こおっている間は動けず攻撃もできない。とけたあとはおそい', () => {
    const mobs = new Mobs(new THREE.Scene());
    const m = mobs.add('zombie', 0, 70, 0);
    mobs.addStatus(m, 'freeze', B.element.ice.freezeTicks);
    mobs.addStatus(m, 'slow', B.element.ice.slowTicks);
    expect(statusSpeed(m)).toBe(0);
    mobs.statusTick(m, dry);
    expect(m.cooldown).toBeGreaterThan(0);
    for (let i = 0; i < B.element.ice.freezeTicks; i++) mobs.statusTick(m, dry);
    expect(statusSpeed(m)).toBe(B.element.slowMul);
    for (let i = 0; i < B.element.ice.slowTicks; i++) mobs.statusTick(m, dry);
    expect(statusSpeed(m)).toBe(1);
  });
  it('T-53-5：ボスには効かない。巨人はこおる時間が半分', () => {
    const mobs = new Mobs(new THREE.Scene());
    const g = mobs.add('giant', 0, 70, 0);
    mobs.addStatus(g, 'freeze', 60);
    expect(g.freeze).toBe(30);
  });
  it('T-53-6：長い方が残る（短い効果で上書きしない）', () => {
    const mobs = new Mobs(new THREE.Scene());
    const m = mobs.add('zombie', 0, 70, 0);
    mobs.addStatus(m, 'burn', 160);
    mobs.addStatus(m, 'burn', 80);
    expect(m.burn).toBe(160);
  });
});
