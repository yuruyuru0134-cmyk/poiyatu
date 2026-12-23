import { describe, it, expect } from 'vitest';
import { applicable, addRank, riptideDistance } from '../src/gameplay/enchant';
import { isAquatic } from '../src/entity/mobs';
import { B } from '../src/core/balance';

describe('トライデントの力（55 の 2章）', () => {
  it('T-55-2：トライデントに付くのは 忠誠・激流・召雷・串刺し・長持ち（鋭さは付かない。本家と同じ）', () => {
    const keys = applicable('trident').map((e) => e.key).sort();
    expect(keys).toEqual(['channeling', 'impaling', 'keep', 'loyalty', 'riptide']);
  });
  it('T-55-3：激流は 忠誠・召雷 といっしょに付かない', () => {
    const s = { key: 'trident', count: 1 } as { key: string; count: number; ench?: Record<string, number> };
    expect(addRank(s as never, 'loyalty')).toBe(1);
    expect(addRank(s as never, 'riptide')).toBeNull();
    expect(addRank(s as never, 'channeling')).toBe(1);
    expect(addRank(s as never, 'channeling')).toBeNull(); // 召雷は I まで
    for (let i = 0; i < 5; i++) addRank(s as never, 'impaling');
    expect(s.ench?.impaling).toBe(5);
  });
  it('T-55-4：激流の距離：雨・水に立つ 6×段階+3（9・15・21）、水の中 4×段階+3', () => {
    expect([1, 2, 3].map((r) => riptideDistance(r, false))).toEqual([9, 15, 21]);
    expect(riptideDistance(3, true)).toBe(15);
    expect(riptideDistance(0, false)).toBe(0);
  });
  it('T-55-5：串刺しは水の生き物に 2.5×段階。忠誠のもどる速さは段階で上がる', () => {
    expect(isAquatic({ kind: 'leviathan' })).toBe(true);
    expect(isAquatic({ kind: 'zombie' })).toBe(false);
    expect(B.trident.impalingPerLevel).toBe(2.5);
    const v = B.trident.loyaltySpeed;
    expect(v[1] < v[2] && v[2] < v[3]).toBe(true);
  });
});
