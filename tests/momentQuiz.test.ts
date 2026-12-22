// 48 章：始めた時・続きから・復活した時のクイズ
import { describe, expect, it } from 'vitest';
import { pickMomentQuiz, LEVELS } from '../src/gameplay/learn';
import { B } from '../src/core/balance';

const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };

describe('T-101 始める時のクイズの難しさ', () => {
  it('ふだんは学びの設定と同じ難しさ', () => {
    for (const lv of LEVELS.filter((l) => l !== 'adult')) {
      const r = pickMomentQuiz(lv, new Set(), seq([0.99, 0.5]), 0.2);
      expect(r.up).toBe(false);
      expect(r.level).toBe(lv);
      expect(r.quiz!.level).toBe(lv);
    }
  });
  it('ときどき一段上（やさしい→ふつう→くわしい→おとな）', () => {
    expect(pickMomentQuiz('easy', new Set(), seq([0.1, 0.5]), 0.2).quiz!.level).toBe('normal');
    expect(pickMomentQuiz('normal', new Set(), seq([0.1, 0.5]), 0.2).quiz!.level).toBe('detail');
    expect(pickMomentQuiz('detail', new Set(), seq([0.1, 0.5]), 0.2).quiz!.level).toBe('adult');
  });
  it('おとなの時はクイズを出さない（子どもの学びのため）', () => {
    expect(pickMomentQuiz('adult', new Set(), seq([0.0, 0.5]), 1).quiz).toBeNull();
    expect(pickMomentQuiz('adult', new Set(), seq([0.99, 0.5]), 0.2).quiz).toBeNull();
  });
  it('一段上が出る割合は約2割', () => {
    expect(B.learn.momentUpChance).toBe(0.2);
    let up = 0;
    let s = 1;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 4000; i++) if (pickMomentQuiz('easy', new Set(), rnd, B.learn.momentUpChance).up) up++;
    expect(up / 4000).toBeGreaterThan(0.17);
    expect(up / 4000).toBeLessThan(0.23);
  });
});

import { pickPrize } from '../src/gameplay/learn';
import { item } from '../src/core/registry';
describe('T-101 クイズのごほうび', () => {
  it('表の中の物だけ、重みどおりに当たる', () => {
    const P = B.learn.momentPrize;
    for (const tb of [P.normal, P.up]) for (const e of tb) expect(item(e.item), e.item).toBeTruthy();
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const n: Record<string, number> = {};
    for (let i = 0; i < 10000; i++) { const p = pickPrize(P.up, rnd)!; n[p.item] = (n[p.item] ?? 0) + 1; }
    expect(Object.keys(n).sort()).toEqual(P.up.map((e) => e.item).sort());
    expect(n.diamond / 10000).toBeGreaterThan(0.08);
    expect(n.diamond / 10000).toBeLessThan(0.12);
  });
});

import { QUIZ_ITEMS, quizVariant } from '../src/gameplay/learn';
describe('T-102 正解するまで・言いかえ', () => {
  it('子ども向け（おとな以外）の問題には、言いかえが2つずつある。答えの数は同じ', () => {
    for (const q of QUIZ_ITEMS.filter((x) => x.level !== 'adult')) {
      expect(q.alts?.length, q.id).toBe(2);
      for (const a of q.alts!) {
        expect(a.choices.length, q.id).toBe(q.choices.length);
        expect(a.q, q.id).not.toBe(q.q);
      }
    }
  });
  it('何回目でも、正解の場所は並べかえた後の正しい答えをさす', () => {
    let s = 3;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (const q of QUIZ_ITEMS) for (let n = 0; n < 5; n++) {
      const v = quizVariant(q, n, rnd);
      expect(v.order[v.answer], q.id).toBe(q.answer);
      const src = n === 0 || !q.alts ? q.choices : q.alts[(n - 1) % q.alts.length].choices;
      expect(v.choices[v.answer]).toBe(src[q.answer]);
    }
  });
  it('2回目からは言いかえた文で出る', () => {
    const q = QUIZ_ITEMS.find((x) => x.id === 'q1')!;
    const r = () => 0.5;
    expect(quizVariant(q, 0, r).q).toBe(q.q);
    expect(quizVariant(q, 1, r).q).toBe(q.alts![0].q);
    expect(quizVariant(q, 2, r).q).toBe(q.alts![1].q);
    expect(quizVariant(q, 3, r).q).toBe(q.alts![0].q);
  });
});
