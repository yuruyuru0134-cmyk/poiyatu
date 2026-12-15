import { describe, it, expect } from 'vitest';
import { armorReduce, armoredDamage } from '../src/gameplay/armor';
import { Weather } from '../src/gameplay/weather';
import { block, blockId, item } from '../src/core/registry';
import { makeRng } from '../src/core/rng';

describe('防具（23 の 3章）', () => {
  it('T-65：本家の式どおりに減る（鉄一式＝守り15）', () => {
    const pts = ['iron_helmet', 'iron_chestplate', 'iron_leggings', 'iron_boots'].reduce((n, k) => n + item(k)!.armor!.points, 0);
    expect(pts).toBe(15);
    // 5ダメージ：max(3, 15 − 20/8 = 12.5) = 12.5 → 5 × (1 − 0.5) = 2.5
    expect(armorReduce(5, 15)).toBeCloseTo(2.5);
    // 守り 0 は減らない
    expect(armorReduce(5, 0)).toBe(5);
    // 体力は整数：最低 1
    expect(armoredDamage(1, 20)).toBe(1);
    expect(armoredDamage(0, 20)).toBe(0);
  });
});

describe('ドア（23 の 2章）', () => {
  it('T-66：閉じたドアは通れず、開けると通れる。開け閉めで元に戻る', () => {
    for (const k of ['door_x', 'door_z']) {
      const d = block(blockId(k))!;
      expect(d.solid).toBe(true);
      const open = block(blockId(d.door!.toggle))!;
      expect(open.solid).toBe(false);
      expect(open.door!.open).toBe(true);
      expect(open.door!.toggle).toBe(k);
    }
  });
});

describe('天気（23 の 4章）', () => {
  it('T-67：晴れと雨が入れかわり、雨の強さはなめらかに変わる', () => {
    const r = makeRng('weather');
    const w = new Weather(r, false, 3);
    for (let i = 0; i < 3; i++) w.tick(r);
    expect(w.raining).toBe(true);
    expect(w.level).toBeGreaterThan(0);
    expect(w.level).toBeLessThan(0.1);
    for (let i = 0; i < 400; i++) w.tick(r);
    expect(w.level).toBe(1);
    w.clear(r);
    expect(w.raining).toBe(false);
  });
});
