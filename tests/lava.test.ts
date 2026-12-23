import { describe, it, expect } from 'vitest';
import { LavaSim, LAVA, LAVA_FALLING, lavaLevel, isLava } from '../src/gameplay/lava';
import { FluidSim, SOURCE, FLOW } from '../src/gameplay/fluid';
import { blockId } from '../src/core/registry';
import { burnTime, furnaceTick, newFurnace } from '../src/gameplay/crafting';
import { B } from '../src/core/balance';

const AIR = 0, STONE = blockId('stone');
const OBS = blockId('obsidian'), COBBLE = blockId('cobblestone');
const flat = (_x: number, y: number) => (y < 70 ? STONE : AIR);

function setup(ground: (x: number, y: number, z: number) => number = flat) {
  const m = new Map<string, number>();
  const sims: { touch(x: number, y: number, z: number): void }[] = [];
  const w = {
    get: (x: number, y: number, z: number) => m.get(`${x},${y},${z}`) ?? ground(x, y, z),
    set: (x: number, y: number, z: number, id: number) => { m.set(`${x},${y},${z}`, id); for (const s of sims) s.touch(x, y, z); },
  };
  const lava = new LavaSim(w, B.lava.flowDelayTicks, B.lava.maxLevel);
  const water = new FluidSim(w, 0, B.water.flowDelayTicks, () => {});
  sims.push(lava, water);
  const run = (ticks: number) => { for (let i = 0; i < ticks; i++) { lava.step(5000); water.step(5000); } };
  return { w, lava, run };
}

describe('溶岩（51 章）', () => {
  it('T-51-1：平らな地面の溶岩源は、横へ3マス流れて止まる（本家の地上と同じ）', () => {
    const { w, run } = setup();
    w.set(0, 70, 0, LAVA);
    run(30 * 6);
    for (let d = 1; d <= 3; d++) expect(lavaLevel(w.get(d, 70, 0))).toBe(d);
    expect(w.get(4, 70, 0)).toBe(AIR);
  });

  it('T-51-2：流れは 1マス 30ティック（1.5秒）かかる', () => {
    const { w, run } = setup();
    w.set(0, 70, 0, LAVA);
    run(29);
    expect(w.get(1, 70, 0)).toBe(AIR);
    run(2);
    expect(isLava(w.get(1, 70, 0))).toBe(true);
  });

  it('T-51-3：段差では下へ落ちる溶岩になる', () => {
    const { w, run } = setup((x, y) => (y < (x > 0 ? 65 : 70) ? STONE : AIR));
    w.set(0, 70, 0, LAVA);
    run(30 * 10);
    expect(w.get(1, 69, 0)).toBe(LAVA_FALLING);
  });

  it('T-51-4：溶岩源の横に水が来ると黒曜石、流れる溶岩だと丸石になる', () => {
    const { w } = setup();
    w.set(0, 70, 0, LAVA);
    w.set(1, 70, 0, SOURCE);
    expect(w.get(0, 70, 0)).toBe(OBS);
    w.set(5, 70, 5, blockId('flowing_lava_2'));
    w.set(5, 70, 6, FLOW[3]);
    expect(w.get(5, 70, 5)).toBe(COBBLE);
  });

  it('T-51-5：溶岩が下の水へ落ちると、その水は石になる', () => {
    const { w, run } = setup();
    w.set(0, 70, 0, SOURCE);
    w.set(0, 72, 0, LAVA);
    run(70);
    expect(w.get(0, 70, 0)).toBe(STONE);
  });

  it('T-51-6：溶岩は増えない（源2つの間でも源にならない）', () => {
    const { w, run } = setup();
    w.set(0, 70, 0, LAVA);
    w.set(2, 70, 0, LAVA);
    run(30 * 6);
    expect(w.get(1, 70, 0)).not.toBe(LAVA);
  });

  it('T-51-7：溶岩バケツはかまどで 20000ティック燃え、空のバケツが残る', () => {
    expect(burnTime('lava_bucket')).toBe(20000);
    const f = newFurnace();
    f.input = { key: 'raw_iron', count: 1 };
    f.fuel = { key: 'lava_bucket', count: 1 };
    furnaceTick(f);
    expect(f.fuel).toEqual({ key: 'bucket', count: 1 });
  });
});

import { TerrainGenerator } from '../src/world/terrain';
describe('地下の溶岩だまり（51 の 5章）', () => {
  it('T-51-8：深い洞窟（y≦10）に溶岩があり、それより上には自然の溶岩がない。同じシードなら同じ', () => {
    const count = (seed: string) => {
      const g = new TerrainGenerator(seed);
      let low = 0, high = 0;
      for (let cx = 0; cx < 4; cx++) for (let cz = 0; cz < 4; cz++) {
        const c = g.generate(cx, cz);
        for (let y = 0; y < 128; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
          if (!isLava(c.get(x, y, z))) continue;
          if (y <= B.lava.levelY) low++; else high++;
        }
      }
      return [low, high];
    };
    const a = count('lava-test');
    expect(a[0]).toBeGreaterThan(0);
    expect(a[1]).toBe(0);
    expect(count('lava-test')).toEqual(a);
  });
});
