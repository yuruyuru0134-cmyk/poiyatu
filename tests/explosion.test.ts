import { describe, it, expect } from 'vitest';
import { computeExplosion, RAY_DIRS } from '../src/gameplay/explosion';
import { makeRng } from '../src/core/rng';
import { blockId } from '../src/core/registry';

const STONE = blockId('stone');
const DIRT = blockId('dirt');
const WATER = blockId('water');
const BEDROCK = blockId('bedrock');

function solidWorld(id: number) {
  return { get: (_x: number, y: number) => (y < 0 ? 0 : y === 0 ? BEDROCK : id) };
}

describe('爆発の計算（13 の 4.3）', () => {
  it('線は 1352本', () => {
    expect(RAY_DIRS.length).toBe(1352);
  });
  it('T-15：同じ乱数なら毎回同じ範囲が壊れる', () => {
    const w = solidWorld(DIRT);
    const a = computeExplosion(w, 0.5, 10.5, 0.5, 4, makeRng('x'), WATER);
    const b = computeExplosion(w, 0.5, 10.5, 0.5, 4, makeRng('x'), WATER);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(20);
  });
  it('土より石の方が壊れにくい', () => {
    const d = computeExplosion(solidWorld(DIRT), 0.5, 10.5, 0.5, 4, makeRng('y'), WATER).length;
    const s = computeExplosion(solidWorld(STONE), 0.5, 10.5, 0.5, 4, makeRng('y'), WATER).length;
    expect(s).toBeLessThan(d);
  });
  it('T-17：水の中の爆発は地形を壊さない', () => {
    const w = { get: () => WATER };
    expect(computeExplosion(w, 0.5, 10.5, 0.5, 4, makeRng('z'), WATER)).toEqual([]);
  });
  it('岩盤は壊れない', () => {
    const w = solidWorld(DIRT);
    const r = computeExplosion(w, 0.5, 1.5, 0.5, 7, makeRng('w'), WATER);
    expect(r.some(([, y]) => y === 0)).toBe(false);
  });
});
