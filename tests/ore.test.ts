import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { blockId } from '../src/core/registry';
import balance from '../src/data/balance.json';

describe('鉱石と鉱脈（18 章）', () => {
  it('T-52・T-53：鉱石と鉱脈は決まった高さにだけ出る', () => {
    const O = balance.ores;
    const range: Record<string, [number, number]> = {
      copper_ore: [O.copper.minY - 1, O.veins.copper.maxY > O.copper.maxY ? O.veins.copper.maxY : O.copper.maxY + 1],
      gold_ore: [O.gold.minY, O.gold.maxY],
      crystal_ore: [O.crystal.minY, O.crystal.maxY],
      red_granite: [O.veins.copper.minY, O.veins.copper.maxY],
      gray_tuff: [O.veins.iron.minY, O.veins.iron.maxY],
    };
    const ids = Object.fromEntries(Object.keys(range).map((k) => [blockId(k), k]));
    const count: Record<string, number> = {};
    const g = new TerrainGenerator('ore-test');
    for (let cz = -4; cz < 4; cz++) for (let cx = -4; cx < 4; cx++) {
      const c = g.generate(cx, cz);
      for (let i = 0; i < c.blocks.length; i++) {
        const k = ids[c.blocks[i]];
        if (!k) continue;
        const y = Math.floor(i / 256);
        count[k] = (count[k] ?? 0) + 1;
        expect(y).toBeGreaterThanOrEqual(range[k][0]);
        expect(y).toBeLessThanOrEqual(range[k][1]);
      }
    }
    for (const k of Object.keys(range)) expect(count[k] ?? 0).toBeGreaterThan(0);
  });
});
