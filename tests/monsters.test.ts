import { describe, expect, it } from 'vitest';
import { ANIMAL_DEFS, pickMonster, slimeChunk, slimeSize, isMonster } from '../src/entity/mobs';
import { aimShot, pickPotion } from '../src/entity/enemyShots';
import { Health } from '../src/gameplay/health';
import { item } from '../src/core/registry';

const seq = (n: number) => { let s = 1; return () => { s = (s * 16807) % 2147483647; return (s % n) / n; }; };

describe('69 本家の敵', () => {
  it('T-69-1 数値は本家と同じ（体力・攻撃・経験値）', () => {
    const D = ANIMAL_DEFS;
    expect([D.honeyumi.hp, D.yatsuashi.hp, D.noppokage.hp, D.kusurimajo.hp, D.shizumi.hp, D.yozoraei.hp]).toEqual([20, 16, 40, 26, 20, 20]);
    expect([D.purupuru_l.hp, D.purupuru_m.hp, D.purupuru_s.hp]).toEqual([16, 4, 1]);
    expect([D.yatsuashi.neutral!.attack, D.noppokage.neutral!.attack, D.shizumi.neutral!.attack, D.purupuru_l.neutral!.attack, D.purupuru_m.neutral!.attack]).toEqual([2, 7, 3, 4, 2]);
    expect(D.purupuru_s.neutral).toBeUndefined();
    expect(D.honeyumi.ranged!.every).toBe(40);
    expect(D.honeyumi.ranged!.everyHard).toBe(20);
    for (const k of ['honeyumi', 'yatsuashi', 'kusurimajo', 'purupuru_l', 'shizumi', 'yozoraei']) expect(isMonster({ kind: k })).toBe(true);
  });
  it('T-69-2 夜の敵の選び方：重みどおり（クモ100・ノッポカゲ10・クスリマジョ5）', () => {
    const r = seq(100000), c: Record<string, number> = {};
    for (let i = 0; i < 60000; i++) { const k = pickMonster(r); c[k] = (c[k] ?? 0) + 1; }
    expect(c.yatsuashi / c.noppokage).toBeGreaterThan(7);
    expect(c.yatsuashi / c.noppokage).toBeLessThan(14);
    expect(c.noppokage / c.kusurimajo).toBeGreaterThan(1.4);
  });
  it('T-69-3 プルプル：大きさは3つ、出る区画は だいたい10に1つ', () => {
    const r = seq(1000), s = new Set<string>();
    for (let i = 0; i < 300; i++) s.add(slimeSize(r));
    expect([...s].sort()).toEqual(['purupuru_l', 'purupuru_m', 'purupuru_s']);
    let n = 0;
    for (let x = 0; x < 100; x++) for (let z = 0; z < 100; z++) if (slimeChunk(x, z)) n++;
    expect(n).toBeGreaterThan(700);
    expect(n).toBeLessThan(1300);
    expect(ANIMAL_DEFS.purupuru_l.split).toBe('purupuru_m');
    expect(ANIMAL_DEFS.purupuru_m.split).toBe('purupuru_s');
  });
  it('T-69-4 クスリマジョの薬の選び方（本家と同じ順）', () => {
    expect(pickPotion(9, 20, false, false)).toBe('slow');
    expect(pickPotion(5, 20, false, false)).toBe('poison');
    expect(pickPotion(5, 20, false, true)).toBe('harm');
    expect(pickPotion(9, 6, true, false)).toBe('harm');
  });
  it('T-69-5 山なりのねらい：ぶれ 0 なら目当てに届く', () => {
    const g = 20, v = aimShot(0, 1.5, 0, 10, 1.1, 0, 24, g, 0, () => 0.5);
    let x = 0, y = 1.5; const dt = 1 / 200;
    let vy = v.vy;
    while (x < 10) { x += v.vx * dt; vy -= g * dt; y += vy * dt; }
    expect(Math.abs(y - 1.1)).toBeLessThan(0.15);
  });
  it('T-69-6 毒：1.25秒ごとに1へり、体力1で止まる。ヤツアシの目を食べると毒', () => {
    const h = new Health(); h.hp = 3; h.food = 0; h.starveFloor = 99; h.poisonLeft = 2000;
    for (let i = 0; i < 25; i++) h.tick(false);
    expect(h.hp).toBe(2);
    for (let i = 0; i < 200; i++) h.tick(false);
    expect(h.hp).toBe(1);
    expect(item('yatsume')!.food!.poison![1]).toBe(100);
  });
});
