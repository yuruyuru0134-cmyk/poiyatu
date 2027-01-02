import { describe, it, expect } from 'vitest';
import { bandOf, bandRange, layerKey, parseLayerKey, stepLayer, sliceSample, underground, layerFor } from '../src/gameplay/mapLayers';
import { WorldMap } from '../src/gameplay/worldMap';

const open = (id: number) => id === 0;
const floor = (id: number) => id !== 0;
const col = (id: number): [number, number, number] => (id === 9 ? [200, 180, 40] : [100, 100, 100]);

describe('109 地図の 層', () => {
  it('T-109-1 断面は 8マスごと。名前を 行って もどしても 同じ', () => {
    expect(bandOf(40)).toBe(5); expect(bandRange(5)).toEqual([40, 47]);
    for (const l of [{ kind: 'over', band: 0 }, { kind: 'cave', band: 3 }, { kind: 'nether', band: 8 }, { kind: 'space', band: 0 }] as const) expect(parseLayerKey(layerKey(l))).toEqual(l);
    expect(layerKey({ kind: 'over', band: 0 })).toBe(''); // 今までの 地上の 保存と 同じ
  });
  it('T-109-2 洞窟の 断面：空いた 所は 床の 色、岩だけの 所は 暗い かべ', () => {
    // y=40〜47 の 断面。x=0 は y=42 に 洞窟（床 y=41 は 金鉱石 9）、x=1 は ぜんぶ 岩
    const get = (x: number, y: number) => (x === 0 && y >= 42 && y <= 44 ? 0 : x === 0 && y === 41 ? 9 : 1);
    const a = sliceSample(get, 0, 0, 5, open, floor, col);
    expect(a.open).toBe(true); expect(a.h).toBe(42); expect(a.r).toBeGreaterThan(200); // 床の 鉱石が 明るく 見える
    const b = sliceSample(get, 1, 0, 5, open, floor, col);
    expect(b.open).toBe(false);
  });
  it('T-109-3 地下に いるか・開いた ときの 層', () => {
    expect(underground(70, 40)).toBe(true);
    expect(underground(70, 69)).toBe(false);
    expect(layerFor('over', 40, true)).toEqual({ kind: 'cave', band: 5 });
    expect(layerFor('over', 70, false)).toEqual({ kind: 'over', band: 0 });
    expect(layerFor('nether', 70, false).kind).toBe('nether');
    expect(layerFor('space', 70, false).kind).toBe('space');
  });
  it('T-109-4 ▲▼：地上の 下は 地下、地下の いちばん 上の 上は 地上', () => {
    expect(stepLayer({ kind: 'over', band: 0 }, -1, 5)).toEqual({ kind: 'cave', band: 5 });
    expect(stepLayer({ kind: 'cave', band: 5 }, -1, 5)).toEqual({ kind: 'cave', band: 4 });
    expect(stepLayer({ kind: 'cave', band: 14 }, 1, 5)).toEqual({ kind: 'over', band: 0 });
    expect(stepLayer({ kind: 'cave', band: 0 }, -1, 5)).toEqual({ kind: 'cave', band: 0 });
  });
  it('T-109-5 掘った 所は 忘れて、次に 近くを 通ると 描き直す', () => {
    const m = new WorldMap();
    let color = 1;
    const sample = () => ({ r: color, g: 0, b: 0, h: 60 });
    m.reveal(0, 0, sample, 3);
    expect(m.get(1, 1)![0]).toBe(1);
    m.takeDirty();
    color = 2; m.forget(1, 1);
    expect(m.get(1, 1)).toBeNull();
    expect(m.dirty.size).toBe(1);
    m.reveal(0, 0, sample, 3); // 同じ 場所に いても もう一度 しらべる
    expect(m.get(1, 1)![0]).toBe(2);
  });
});
