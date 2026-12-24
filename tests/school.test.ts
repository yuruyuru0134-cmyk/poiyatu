import { describe, expect, it } from 'vitest';
import { makeSchoolQuiz, genCount, SUBJECTS } from '../src/gameplay/schoolQuiz';
import { pickQuiz, quizById, quizVariant, isMadeQuiz } from '../src/gameplay/learn';
import { makeRng } from '../src/core/rng';

const LV = ['easy', 'normal', 'detail'] as const;

describe('85 学校の勉強の問題', () => {
  it('T-85-1 どの学年も 5教科 ぜんぶ 出せる。問題の 種類は たくさん', () => {
    for (const lv of LV) {
      for (const s of SUBJECTS) {
        const q = makeSchoolQuiz(lv, makeRng('t' + lv + s), s)!;
        expect(q, `${lv} ${s}`).toBeTruthy();
        expect(q.subject).toBe(s);
      }
      expect(genCount(lv)).toBeGreaterThanOrEqual(12);
    }
    expect(makeSchoolQuiz('adult', makeRng('a'))).toBeNull();
  });
  it('T-85-2 3000問 作っても、答えは 3つで ちがう文。正解は 1つだけ。言いかえも 2つ', () => {
    for (const seed of ['many', 'b', 'c', 'd', 'e']) { const r = makeRng(seed);
    for (let i = 0; i < 3000; i++) {
      const lv = LV[i % 3];
      const q = makeSchoolQuiz(lv, r)!;
      expect(q.choices.length, q.q).toBe(3);
      expect(new Set(q.choices).size, q.q + ' ' + q.choices.join('/')).toBe(3);
      expect(q.answer).toBe(0);
      expect(q.alts!.length).toBe(2);
      for (const a of q.alts!) { expect(a.choices).toEqual(q.choices); expect(a.q).not.toBe(q.q); }
      expect(q.q.startsWith('【')).toBe(true);
      for (const c of q.choices) expect(c).not.toMatch(/NaN|undefined|Infinity/);
    } }
  });
  it('T-85-3 算数の 答えは 計算して 正しい（たし算・ひき算・かけ算・わり算）', () => {
    const r = makeRng('math');
    let checked = 0;
    for (let i = 0; i < 2000; i++) {
      const q = makeSchoolQuiz(LV[i % 3], r, 'math')!;
      const m = q.q.match(/^【[^】]+】(\d+(?:\.\d+)?) ([＋−×÷]) (\d+) は/);
      if (!m) continue;
      const a = Number(m[1]), b = Number(m[3]);
      const ans = q.choices[0];
      if (m[2] === '＋') expect(Number(ans)).toBeCloseTo(a + b);
      if (m[2] === '−') expect(Number(ans)).toBe(a - b);
      if (m[2] === '×') expect(Number(ans)).toBeCloseTo(a * b);
      if (m[2] === '÷') { const [n, rest] = ans.split(' あまり ').map(Number); expect(n * b + (rest || 0)).toBe(a); if (rest) expect(rest).toBeLessThan(b); }
      checked++;
    }
    expect(checked).toBeGreaterThan(300);
  });
  it('T-85-4 「ぜんぶ」なら 学校の問題と ぼうけんの話が まざる。教科を えらぶと その教科だけ。答え合わせで 見つかる', () => {
    const r = makeRng('mix');
    let school = 0, game = 0;
    for (let i = 0; i < 400; i++) { const q = pickQuiz('easy', new Set(), r, undefined, 'all')!; if (isMadeQuiz(q.id)) school++; else game++; expect(quizById(q.id)).toBe(q); }
    expect(school).toBeGreaterThan(game);
    expect(game).toBeGreaterThan(20);
    for (let i = 0; i < 30; i++) expect(pickQuiz('normal', new Set(), r, undefined, 'english')!.q).toContain('英語');
    for (let i = 0; i < 30; i++) expect(isMadeQuiz(pickQuiz('normal', new Set(), r, undefined, 'game')!.id)).toBe(false);
    // 答えの場所は ばらばら（いつも 1番目 では ない）
    const where = new Set<number>();
    for (let i = 0; i < 60; i++) { const q = pickQuiz('detail', new Set(), r, undefined, 'math')!; where.add(q.answer); expect(q.alts![0].choices[q.answer]).toBe(q.choices[q.answer]); }
    expect(where.size).toBe(3);
  });
  it('T-85-5 まちがえて 出し直しても、並べかえた後の 正解の場所が 正しい', () => {
    const r = makeRng('var');
    for (let i = 0; i < 200; i++) {
      const q = makeSchoolQuiz(LV[i % 3], r)!;
      for (let n = 0; n < 3; n++) { const v = quizVariant(q, n, r); expect(v.choices[v.answer]).toBe(q.choices[0]); }
    }
  });
});
