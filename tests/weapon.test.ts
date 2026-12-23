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

import { isMonster } from '../src/entity/mobs';
describe('クレリアと英雄の装備（52 の 3章）', () => {
  it('T-52-6：クレリアの剣は魔物に +5、動物にはふつう', () => {
    expect(item('kureria_sword')!.weapon!.holyBonus).toBe(5);
    expect(isMonster({ kind: 'zombie' })).toBe(true);
    expect(isMonster({ kind: 'nohara_gyu' })).toBe(false);
  });
  it('T-52-7：防具8つと英雄の剣が作れて、守りはダイヤと同じ 3・8・6・3', () => {
    for (const pre of ['kureria', 'eiyu']) {
      const pts = ['helmet', 'chestplate', 'leggings', 'boots'].map((p) => item(`${pre}_${p}`)!.armor!.points);
      expect(pts).toEqual([3, 8, 6, 3]);
      for (const p of ['helmet', 'chestplate', 'leggings', 'boots']) expect((recipes as { result: { item: string } }[]).some((r) => r.result.item === `${pre}_${p}`)).toBe(true);
    }
    expect(item('eiyu_sword')!.weapon!.damage).toBe(13);
    expect((recipes as { result: { item: string } }[]).some((r) => r.result.item === 'eiyu_sword')).toBe(true);
  });
});

describe('ハルバードと和弓（55 の 3章）', () => {
  it('T-55-6：ハルバードは槍の次に遠く、和弓は弓より強く遠いが遅い', () => {
    const h = item('iron_halberd')!.weapon!, y = item('yumi')!.weapon!, b = item('bow')!.weapon!;
    expect(h.reach).toBe(1.5);
    expect(weaponDps(h)).toBeGreaterThan(5);
    expect(weaponDps(h)).toBeLessThan(14);
    expect(y.arrow!).toBeGreaterThan(b.arrow!);
    expect(y.speed!).toBeGreaterThan(b.speed!);
    expect(y.cooldownTicks!).toBeGreaterThan(b.cooldownTicks!);
    expect((recipes as { result: { item: string } }[]).some((r) => r.result.item === 'yumi')).toBe(true);
    expect((recipes as { result: { item: string } }[]).some((r) => r.result.item === 'iron_halberd')).toBe(true);
  });
});

import { easyDamage } from '../src/gameplay/weapon';
describe('やさしいルール（56 章）', () => {
  it('T-56-1：敵のダメージは本家イージーと同じ（半分＋1、元より大きくしない）', () => {
    expect(easyDamage(13)).toBe(7.5);
    expect(easyDamage(3)).toBe(2.5);
    expect(easyDamage(1)).toBe(1);
  });
});

describe('鎧のいろいろ（55 の 4章）', () => {
  it('T-55-7：鎖は本家と同じ 2・5・4・1、丈夫さ 165・240・225・195', () => {
    const P = ['helmet', 'chestplate', 'leggings', 'boots'];
    expect(P.map((p) => item(`chain_${p}`)!.armor!.points)).toEqual([2, 5, 4, 1]);
    expect(P.map((p) => item(`chain_${p}`)!.armor!.durability)).toEqual([165, 240, 225, 195]);
  });
  it('T-55-8：どの鎧も作れて、守りは ダイヤ（3・8・6・3）をこえない', () => {
    const keys = ['chain_helmet', 'oyoroi_kabuto', 'oyoroi_do', 'oyoroi_haidate', 'oyoroi_suneate', 'plate_chestplate', 'battle_helmet', 'battle_chestplate', 'reflect_mail'];
    const max = [3, 8, 6, 3];
    for (const k of keys) {
      const a = item(k)!.armor!;
      expect(a.points).toBeLessThanOrEqual(max[a.slot]);
      expect((recipes as { result: { item: string } }[]).some((r) => r.result.item === k), k).toBe(true);
    }
    expect(item('battle_chestplate')!.armor!.attackBonus).toBe(1);
    expect(item('reflect_mail')!.armor!.reflect).toBe(0.5);
  });
});

import { ANIMAL_DEFS } from '../src/entity/mobs';
describe('やさしいマサカリ兵（56 章）', () => {
  it('T-56-2：やさしいルールではゾンビと同じ強さ（3、速さ 2.0）', () => {
    expect(ANIMAL_DEFS.masakari.easy).toEqual({ attack: 3, speed: 2.0 });
    expect(easyDamage(ANIMAL_DEFS.masakari.easy!.attack!)).toBe(2.5);
  });
});
