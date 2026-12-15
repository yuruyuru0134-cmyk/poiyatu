import { describe, it, expect } from 'vitest';
import { clockText, dayNumber, daylight, isNight, timeOfDay } from '../src/gameplay/time';
import { rollLoot } from '../src/gameplay/loot';
import balance from '../src/data/balance.json';
import { TerrainGenerator } from '../src/world/terrain';
import { blockId } from '../src/core/registry';

describe('時間（17 の 1章）', () => {
  it('T-44：0＝朝6:00、6000＝正午、12000＝18:00、13000 から夜、24000 で2日目', () => {
    expect(clockText(0)).toBe('06:00');
    expect(clockText(6000)).toBe('12:00');
    expect(clockText(12000)).toBe('18:00');
    expect(clockText(18000)).toBe('00:00');
    expect(clockText(500)).toBe('06:30');
    expect(isNight(12999)).toBe(false);
    expect(isNight(13000)).toBe(true);
    expect(isNight(22999)).toBe(true);
    expect(isNight(23000)).toBe(false);
    expect(dayNumber(0)).toBe(1);
    expect(dayNumber(24000)).toBe(2);
    expect(timeOfDay(24000 * 3 + 5)).toBe(5);
  });
  it('明るさ：昼は 1、夜は暗く、夕方と明け方はその間', () => {
    expect(daylight(6000)).toBe(1);
    expect(daylight(18000)).toBeCloseTo(balance.time.nightBrightness);
    const dusk = daylight(12800);
    expect(dusk).toBeLessThan(1);
    expect(dusk).toBeGreaterThan(balance.time.nightBrightness);
    expect(daylight(23900)).toBeGreaterThan(daylight(23100));
  });
});

describe('巨人の落とし物とマグマ（17 の 4〜5章）', () => {
  it('イワオオヌシは決まった物を全部落とす', () => {
    const got = rollLoot((balance.loot as Record<string, unknown>).giant as never, () => 0.99);
    expect(got.map((g) => g.item).sort()).toEqual(['bomb_big', 'coal', 'raw_iron', 'repair_kit']);
  });
  it('マグマブロックは地下の深い所（高さ 10〜30）の洞窟の床にだけできる', () => {
    const g = new TerrainGenerator('magma-seed');
    const M = blockId('magma_block');
    let n = 0;
    for (let cz = -3; cz < 3; cz++) for (let cx = -3; cx < 3; cx++) {
      const c = g.generate(cx, cz);
      for (let y = 0; y < 128; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
        if (c.get(x, y, z) !== M) continue;
        n++;
        expect(y).toBeGreaterThanOrEqual(balance.magma.minY);
        expect(y).toBeLessThanOrEqual(balance.magma.maxY);
        expect(c.get(x, y + 1, z)).toBe(0);
      }
    }
    expect(n).toBeGreaterThan(0);
  });
});
