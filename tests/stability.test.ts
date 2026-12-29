import { describe, it, expect } from 'vitest';
import { lowerQuality } from '../src/render/quality';
import { WorldMap } from '../src/gameplay/worldMap';
import { B } from '../src/core/balance';

describe('101 とつぜん 止まる 対策', () => {
  it('T-101-1 止まったら 画質を 1だん 下げる（低より 下は 低）', () => {
    expect(lowerQuality('ultra')).toBe('high');
    expect(lowerQuality('high')).toBe('mid');
    expect(lowerQuality('mid')).toBe('low');
    expect(lowerQuality('low')).toBe('low');
  });
  it('T-101-2 地図は 描きたした タイルだけ 保存する', () => {
    const m = new WorldMap();
    m.reveal(0, 0, () => ({ r: 1, g: 2, b: 3, h: 60 }), 3);
    const first = m.takeDirty();
    expect(first.size).toBeGreaterThan(0);
    expect(m.takeDirty().size).toBe(0); // 変わっていなければ 0
    m.reveal(100, 0, () => ({ r: 1, g: 2, b: 3, h: 60 }), 3);
    const second = m.takeDirty();
    expect([...second.keys()].every((k) => !first.has(k))).toBe(true);
    // とりだした物は コピー（あとで 描いても 保存中の 物は かわらない）
    const [k, v] = [...second][0]; v[0] = 99; expect(m.tiles.get(k)![0]).not.toBe(99);
  });
  it('T-101-3 古い 保存（base64）からは ぜんぶ 書きなおす', () => {
    const m = new WorldMap(); m.reveal(0, 0, () => ({ r: 1, g: 2, b: 3, h: 60 }), 3);
    const back = WorldMap.decode(m.encode()); back.markAllDirty();
    expect(back.takeDirty().size).toBe(m.tiles.size);
  });
  it('T-101-4 自動保存は 15秒ごと・持ち物は 2秒ごとに 見る', () => {
    expect(B.save.autoSaveTicks).toBe(300);
    expect(B.save.invCheckTicks).toBe(40);
  });
});
