import { describe, it, expect } from 'vitest';
import { fitView, nextZoom } from '../src/ui/mapView';

describe('99 地図の 全体表示', () => {
  it('T-99-1 歩いた所 ぜんぶと 自分が 画面に 入る', () => {
    const keys = ['0:0', '-10:0', '100:5']; // x は -160 〜 1616
    const f = fitView(keys, 800, 600, { x: 8, z: 8 }, 24, 8);
    const w = 1616 - -160;
    expect(w * f.s).toBeLessThanOrEqual(800 - 48 + 1e-6);
    expect(f.cx).toBeCloseTo((-160 + 1616) / 2);
    const half = 800 / 2 / f.s;
    for (const x of [-160, 1616]) expect(Math.abs(x - f.cx)).toBeLessThanOrEqual(half);
  });
  it('T-99-2 ほとんど 歩いていない ときは 大きく しすぎない', () => {
    expect(fitView([], 800, 600, { x: 0, z: 0 }, 24, 8).s).toBe(8);
  });
  it('T-99-3 全体から ＋−で となりの 倍率へ', () => {
    const z = [0.5, 1, 2, 4, 8];
    expect(nextZoom(z, 0.3, 1)).toBe(0);
    expect(nextZoom(z, 0.3, -1)).toBe(0);
    expect(nextZoom(z, 1.5, 1)).toBe(2);
    expect(nextZoom(z, 1.5, -1)).toBe(1);
    expect(nextZoom(z, 8, 1)).toBe(4);
  });
});
