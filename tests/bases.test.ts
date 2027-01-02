import { describe, it, expect } from 'vitest';
import { nextBaseNum, spawnAfterRemove } from '../src/gameplay/bases';
import { B } from '../src/core/balance';
import ja from '../src/i18n/ja.json';

describe('100 拠点', () => {
  const nm = (n: number) => `拠点${n}`;
  it('T-100-1 名前の 番号は あいている いちばん 小さい 番号', () => {
    expect(nextBaseNum([], nm)).toBe(1);
    expect(nextBaseNum(['拠点1', '拠点2'], nm)).toBe(3);
    expect(nextBaseNum(['拠点2', 'おうち'], nm)).toBe(1);
  });
  it('T-100-2 復活地点の 拠点を 消すと、のこりの 最後の 拠点が 復活地点', () => {
    const b = (name: string) => ({ name, x: 0, y: 64, z: 0, yaw: 0 });
    expect(spawnAfterRemove([b('A'), b('B')])?.name).toBe('B');
    expect(spawnAfterRemove([])).toBeNull();
  });
  it('T-100-3 拠点は 30こまで・言葉が そろっている', () => {
    expect(B.bases.max).toBe(30);
    for (const k of ['base.here', 'base.set', 'base.warp', 'base.full', 'base.overOnly', 'map.bases']) expect((ja as Record<string, string>)[k]).toBeTruthy();
  });
});
