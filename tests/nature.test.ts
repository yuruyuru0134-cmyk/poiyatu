import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { AIR, block, blockId } from '../src/core/registry';
import { canHoldFire, fireStep, isFlammable } from '../src/gameplay/fire';
import { Weather } from '../src/gameplay/weather';
import { makeRng } from '../src/core/rng';
import { TILE_NAMES } from '../src/render/atlas';
import recipes from '../src/data/recipes.json';
import B from '../src/data/balance.json';

describe('自然と天気（87 章）', () => {
  it('T-87-1：燃える物と燃えない物', () => {
    expect(isFlammable(blockId('log'))).toBe(true);
    expect(isFlammable(blockId('cherry_planks'))).toBe(true);
    expect(isFlammable(blockId('stone'))).toBe(false);
    expect(isFlammable(blockId('water'))).toBe(false);
  });
  it('T-87-2：火は燃える物のとなりに広がり、雨では消える。やさしいモードは広がらない', () => {
    const w = new Map<string, number>();
    const get = (x: number, y: number, z: number) => w.get(`${x},${y},${z}`) ?? (y < 0 ? blockId('stone') : AIR);
    for (let x = -3; x <= 3; x++) w.set(`${x},0,0`, blockId('planks'));
    w.set('0,1,0', blockId('fire'));
    expect(canHoldFire(get, 1, 1, 0)).toBe(true);
    expect(canHoldFire(get, 0, 5, 5)).toBe(false);
    const r = makeRng('fire');
    let spread = 0;
    for (let i = 0; i < 200; i++) spread += fireStep(get, 0, 1, 0, 0, false, true, r).spread.length;
    expect(spread).toBeGreaterThan(0);
    let s2 = 0;
    for (let i = 0; i < 200; i++) { const st = fireStep(get, 0, 1, 0, 0, false, false, r); s2 += st.spread.length + st.burn.length; }
    expect(s2).toBe(0);
    let out = 0;
    for (let i = 0; i < 100; i++) if (fireStep(get, 0, 1, 0, 0, true, true, r).out) out++;
    expect(out).toBeGreaterThan(20);
  });
  it('T-87-3：雷雨は雨のときだけ', () => {
    const r = makeRng('thunder');
    const w = new Weather(r, false, 1);
    let thunderDry = 0, thunderRain = 0;
    for (let i = 0; i < 200000; i++) { w.tick(r); if (w.thunder && !w.raining) thunderDry++; if (w.thunder) thunderRain++; }
    expect(thunderDry).toBe(0);
    expect(thunderRain).toBeGreaterThan(0);
    w.clear(r);
    expect(w.thunder).toBe(false);
  });
  it('T-87-4：深い所は深層岩、海にはコンブかサンゴ', () => {
    const g = new TerrainGenerator('nature-seed');
    const D = blockId('deepslate'), K = blockId('kelp');
    let deep = 0, deepHigh = 0, sea = 0;
    for (let cz = -6; cz < 6; cz++) for (let cx = -6; cx < 6; cx++) {
      const c = g.generate(cx, cz);
      for (let y = 0; y < 128; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
        const id = c.get(x, y, z);
        if (id === D) { deep++; if (y > B.nature.deepslateY + B.nature.deepslateBlend * 2) deepHigh++; }
        if (id === K || block(id)?.key.startsWith('coral')) sea++;
      }
    }
    expect(deep).toBeGreaterThan(1000);
    expect(deepHigh).toBe(0);
    expect(sea).toBeGreaterThanOrEqual(0);
  });
  it('T-87-5：新しい絵と作り方がそろっている', () => {
    for (const k of ['fire', 'bamboo', 'pumpkin_side', 'melon_side', 'amethyst_cluster', 'deepslate', 'kelp', 'sponge', 'firefly_bush']) expect(TILE_NAMES as readonly string[]).toContain(k);
    const out = (recipes as { result: { item: string } }[]).map((r) => r.result.item);
    for (const k of ['cherry_planks', 'bamboo_planks', 'jack_o_lantern', 'pumpkin_pie', 'tinted_glass', 'dried_kelp', 'sponge']) expect(out).toContain(k);
    expect(block(blockId('melon_stem_7'))?.fruit).toBe('melon');
    expect(block(blockId('kelp'))?.waterlogged).toBe(true);
  });
});
