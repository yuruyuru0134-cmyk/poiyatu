import { describe, it, expect } from 'vitest';
import ANIMALS from '../src/data/animals.json';
import { item } from '../src/core/registry';
import balance from '../src/data/balance.json';

describe('動物のデータ（29 の 2章）', () => {
  it('T-74：全部の動物に体と頭と4本の足があり、出る地形と落とす物が正しい', () => {
    expect(ANIMALS.length).toBeGreaterThanOrEqual(19);
    for (const a of ANIMALS) {
      expect(a.parts.some((p) => p.r === 'body')).toBe(true);
      expect(a.parts.some((p) => p.r === 'head')).toBe(true);
      expect(a.parts.filter((p) => p.r === 'leg').length).toBe(4);
      for (const b of a.biomes) expect(['plains', 'forest', 'beach', 'mountain']).toContain(b);
      for (const d of a.drops) expect(item(d.item), `${a.key} の ${d.item}`).toBeTruthy();
      expect(a.group[0]).toBeLessThanOrEqual(a.group[1]);
    }
  });
  it('T-75：トマラゴンは体力200、落とすのは竜のうろこ', () => {
    expect(balance.dragon.hp).toBe(200);
    expect(balance.loot.tomaragon[0].item).toBe('ryu_uroko');
    expect(item('ryu_uroko')).toBeTruthy();
  });
});
