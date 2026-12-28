import { describe, it, expect } from 'vitest';
import { computeLayout, hotbarFits, leftWidth, rightWidth, rightHeight } from '../src/ui/layout';

const SIZES: [string, number, number][] = [['iPhone SE よこ', 667, 375], ['スマホ よこ', 844, 390], ['大きいスマホ よこ', 932, 430], ['スマホ たて', 390, 844], ['iPhone SE たて', 375, 667], ['タブレット よこ', 1180, 820], ['iPad よこ', 1024, 768], ['タブレット たて', 820, 1180], ['iPad たて', 768, 1024], ['パソコン', 1440, 900], ['小さいパソコン', 1280, 720], ['折りたたみ', 884, 1104], ['古いスマホ よこ', 568, 320]];

describe('画面の大きさに合わせた配置（91 章）', () => {
  for (const cross of [false, true]) for (const [name, W, H] of SIZES) {
    it(`T-91：${name}（${W}×${H}）${cross ? '十字線' : 'タップ'}：ボタンは 指で押せる大きさで、ホットバーと重ならない`, () => {
      const l = computeLayout(W, H, cross);
      expect(l.u).toBeGreaterThanOrEqual(44);
      expect(l.slot).toBeGreaterThanOrEqual(30);
      expect(hotbarFits(W, l, cross)).toBe(true);
      // 左の十字キーと 右のかたまりが 横に入る
      expect(leftWidth(l.u) + rightWidth(l.u, cross) + 12).toBeLessThanOrEqual(W);
      // 右のかたまりは 画面の高さに入る（上のボタンの分も）
      expect(rightHeight(l.u, cross) + l.ctrlB).toBeLessThanOrEqual(H);
      expect(l.portrait).toBe(H > W);
    });
  }
  it('T-91-2：タブレットでは スマホより ボタンが大きい', () => {
    expect(computeLayout(1180, 820).u).toBeGreaterThan(computeLayout(844, 390).u);
  });
});

import { family, hash2 } from '../src/render/atlas';
describe('きめ細かい絵（94 章）', () => {
  it('T-94-1：材質の なかま分け', () => {
    expect(family('stone')).toBe('stone');
    expect(family('planks')).toBe('wood');
    expect(family('log_side')).toBe('bark');
    expect(family('sand')).toBe('sand');
    expect(family('diamond_ore')).toBe('gem');
    expect(family('water')).toBe('');
    expect(family('leaves')).toBe('');
  });
  it('T-94-2：細かいもようは 毎回 同じ（場所で決まる）', () => {
    expect(hash2(3, 5)).toBe(hash2(3, 5));
    expect(hash2(3, 5)).not.toBe(hash2(5, 3));
    for (let i = 0; i < 100; i++) { const h = hash2(i, i * 7); expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(1); }
  });
});
