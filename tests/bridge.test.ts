// 47 章：足場を横にのばす
import { describe, expect, it } from 'vitest';
import { bridgeSpot } from '../src/gameplay/bridge';

// (0,10,0) の柱の上に立っている。まわりは空中
const pillar = new Set(['0,10,0']);
const solid = (x: number, y: number, z: number) => pillar.has(`${x},${y},${z}`);
const free = (x: number, y: number, z: number) => !solid(x, y, z);
const eye: [number, number, number] = [0.5, 12.6, 0.5];

describe('T-100 足場を横にのばす', () => {
  it('下向きにタップした先の、足の下と同じ高さのマスに置く', () => {
    // 北（-z）へななめ下
    const d: [number, number, number] = [0, -0.8, -0.6];
    expect(bridgeSpot(solid, free, eye, d, [0, 10, 0], 2)).toEqual({ x: 0, y: 10, z: -1 });
  });
  it('前を向いてタップしたら、向いている方のとなり', () => {
    expect(bridgeSpot(solid, free, eye, [1, 0, 0.2], [0, 10, 0], 2)).toEqual({ x: 1, y: 10, z: 0 });
  });
  it('横に固いブロックが無い所（つながらない所）には置かない', () => {
    const d: [number, number, number] = [0, -0.35, -0.94]; // 遠く（2マス先）
    expect(bridgeSpot(solid, free, eye, d, [0, 10, 0], 2)).toEqual({ x: 0, y: 10, z: -1 });
  });
  it('置いたブロックの先にも続けて置ける', () => {
    pillar.add('0,10,-1');
    expect(bridgeSpot(solid, free, [0.5, 12.6, -0.5], [0, -0.8, -0.6], [0, 10, -1], 2)).toEqual({ x: 0, y: 10, z: -2 });
  });
  it('空いていない所・遠すぎる所には置かない', () => {
    expect(bridgeSpot(() => true, () => false, eye, [0, -1, -0.5], [0, 10, 0], 2)).toBeNull();
    expect(bridgeSpot(solid, free, eye, [0, -0.05, -1], [0, 10, 0], 0)).toBeNull();
  });
});
