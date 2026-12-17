import { describe, it, expect } from 'vitest';
import { behindThreat } from '../src/entity/warn';

// yaw=0 のとき前は -z、右は +x
const z = (x: number, zz: number, hostile = true, kind = 'zombie') => ({ kind, x, y: 64, z: zz, hostile });
describe('T-77 背後の敵の注意（仕様書30）', () => {
  it('真うしろ 5マスは注意あり', () => expect(behindThreat(0, 64, 0, 0, [z(0, 5)])).toEqual({ kind: 'zombie', side: 0 }));
  it('正面 5マスは注意なし', () => expect(behindThreat(0, 64, 0, 0, [z(0, -5)])).toBeNull());
  it('真うしろ 9マスは遠いのでなし', () => expect(behindThreat(0, 64, 0, 0, [z(0, 9)])).toBeNull());
  it('おとなしい動物はなし、怒った動物はあり', () => {
    expect(behindThreat(0, 64, 0, 0, [z(0, 4, false, 'pig')])).toBeNull();
    expect(behindThreat(0, 64, 0, 0, [z(0, 4, true, 'yamainu')])?.kind).toBe('yamainu');
  });
  it('左右の判定と、一番近い 1匹', () => {
    expect(behindThreat(0, 64, 0, 0, [z(3, 3)])?.side).toBe(1);
    expect(behindThreat(0, 64, 0, 0, [z(-3, 3)])?.side).toBe(-1);
    expect(behindThreat(0, 64, 0, 0, [z(0, 7, true, 'bomb_mushroom'), z(0, 3)])?.kind).toBe('zombie');
  });
  it('真横（90度）はまだ見えるのでなし', () => expect(behindThreat(0, 64, 0, 0, [z(5, 0)])).toBeNull());
});
