import { describe, expect, it } from 'vitest';
import { mobDamage, nextDifficulty, starveFloor, kidRules } from '../src/gameplay/difficulty';
import { splitXp, pullSpeed } from '../src/entity/xpOrbs';
import { Health } from '../src/gameplay/health';

describe('67 難しさと経験値のつぶ', () => {
  it('T-67-1 敵のダメージ：ピース0・やさしい半分＋1・ふつう同じ・むずかしい1.5倍（ゾンビ3→2.5/3/4.5）', () => {
    expect(mobDamage('peaceful', 3)).toBe(0);
    expect(mobDamage('easy', 3)).toBe(2.5);
    expect(mobDamage('normal', 3)).toBe(3);
    expect(mobDamage('hard', 3)).toBe(4.5);
    expect(mobDamage('easy', 1)).toBe(1);
  });
  it('T-67-2 おなかがすきすぎ：やさしい10・ふつう1・むずかしい0まで減る', () => {
    expect(starveFloor('easy')).toBe(10);
    expect(starveFloor('normal')).toBe(1);
    expect(starveFloor('hard')).toBe(0);
    const h = new Health(); h.food = 0; h.starveFloor = 0;
    for (let i = 0; i < 80 * 25; i++) h.tick(false);
    expect(h.hp).toBe(0);
  });
  it('T-67-3 ピース：満腹度が減らず増える、体力は1秒に1治る', () => {
    const h = new Health(); h.peaceful = true; h.food = 10; h.hp = 5;
    h.exhaust(40);
    expect(h.food).toBe(10);
    for (let i = 0; i < 20; i++) h.tick(false);
    expect(h.food).toBe(12);
    expect(h.hp).toBeGreaterThanOrEqual(6);
  });
  it('T-67-4 ボタンの順番と、低学年向けの決まり', () => {
    expect(nextDifficulty('peaceful')).toBe('easy');
    expect(nextDifficulty('hard')).toBe('baby');
    expect(nextDifficulty('baby')).toBe('peaceful');
    expect(kidRules('peaceful') && kidRules('easy')).toBe(true);
    expect(kidRules('normal') || kidRules('hard')).toBe(false);
  });
  it('T-67-5 つぶの分け方は本家と同じ大きさ、合計は変わらない', () => {
    expect(splitXp(5)).toEqual([3, 1, 1]);
    expect(splitXp(20)).toEqual([17, 3]);
    expect(splitXp(50).reduce((a, b) => a + b, 0)).toBe(50);
    expect(splitXp(0)).toEqual([]);
  });
  it('T-67-6 7.25マスより遠いつぶは寄ってこない。近いほど速い', () => {
    expect(pullSpeed(8)).toBe(0);
    expect(pullSpeed(1)).toBeGreaterThan(pullSpeed(5));
  });
});
