import { describe, it, expect } from 'vitest';
import { FluidSim, FLOW, FALLING, SOURCE, flowAt, levelOf } from '../src/gameplay/fluid';

const AIR = 0, STONE = 3;
// 高さ 70 より下が石の平らな地面（海面 62 より上）。lowX より x が大きい所は 60 まで低い崖
function makeWorld(ground: (x: number, y: number, z: number) => number) {
  const m = new Map<string, number>();
  let sim: FluidSim | null = null;
  const w = {
    get: (x: number, y: number, z: number) => m.get(`${x},${y},${z}`) ?? ground(x, y, z),
    set: (x: number, y: number, z: number, id: number) => { m.set(`${x},${y},${z}`, id); sim?.touch(x, y, z); },
    attach: (s: FluidSim) => { sim = s; },
  };
  return w;
}
const flat = (_x: number, y: number) => (y < 70 ? STONE : AIR);
function run(sim: FluidSim, ticks = 400) { for (let i = 0; i < ticks; i++) sim.step(5000); }
function setup(ground: (x: number, y: number, z: number) => number) {
  const w = makeWorld(ground);
  const sim = new FluidSim(w, 62, 5, () => {});
  w.attach(sim);
  return { w, sim };
}

describe('流れる水（15 の 3章）', () => {
  it('T-31：平らな地面の水源は、横へ7マス広がって止まる', () => {
    const { w, sim } = setup(flat);
    w.set(0, 70, 0, SOURCE);
    run(sim);
    for (let d = 1; d <= 7; d++) expect(levelOf(w.get(d, 70, 0))).toBe(d);
    expect(w.get(8, 70, 0)).toBe(AIR);
    expect(w.get(3, 70, 4)).toBe(FLOW[7]); // ひし形に広がる
    expect(sim.pending()).toBe(0);
  });
  it('T-32：崖から落ちて柱になり、下でまた広がる（滝）', () => {
    const cliff = (x: number, y: number) => (x > 2 ? (y < 60 ? STONE : AIR) : flat(x, y));
    const { w, sim } = setup(cliff);
    w.set(0, 70, 0, SOURCE);
    run(sim);
    expect(levelOf(w.get(3, 70, 0))).toBe(3); // 崖の縁の外へ1マス
    for (let y = 60; y < 70; y++) expect(w.get(3, y, 0)).toBe(FALLING); // 落ちる水の柱
    expect(w.get(4, 70, 0)).toBe(AIR); // 落ちる前の水は横へ広がらない
    expect(levelOf(w.get(5, 60, 0))).toBe(2); // 下の地面で新しく広がる
    expect(levelOf(w.get(10, 60, 0))).toBe(7);
  });
  it('T-33：水源を取り除くと、流れる水は消える', () => {
    const { w, sim } = setup(flat);
    w.set(0, 70, 0, SOURCE);
    run(sim);
    w.set(0, 70, 0, STONE);
    run(sim);
    for (let d = 1; d <= 8; d++) expect(w.get(d, 70, 0)).toBe(AIR);
  });
  it('T-34：水源2つの間（下が固い）は水源になる', () => {
    const { w, sim } = setup(flat);
    w.set(0, 70, 0, SOURCE);
    w.set(2, 70, 0, SOURCE);
    run(sim);
    expect(w.get(1, 70, 0)).toBe(SOURCE);
  });
  it('T-35：水流の向きは水源から遠ざかる向き。落ちる水は下向き', () => {
    const { w, sim } = setup(flat);
    w.set(0, 70, 0, SOURCE);
    run(sim);
    const [fx, , fz] = flowAt(w, 3, 70, 0);
    expect(fx).toBeGreaterThan(0.9);
    expect(Math.abs(fz)).toBeLessThan(0.1);
    w.set(20, 75, 0, FALLING);
    expect(flowAt(w, 20, 75, 0)).toEqual([0, -1, 0]);
  });
  it('海面以下で水源の隣は、海のルールにまかせる', () => {
    const calls: number[][] = [];
    const w = makeWorld((_x, y) => (y < 50 ? STONE : y <= 62 ? SOURCE : AIR));
    const sim = new FluidSim(w, 62, 5, (x, y, z) => calls.push([x, y, z]));
    w.attach(sim);
    w.set(0, 55, 0, AIR);
    run(sim, 10);
    expect(calls.length).toBeGreaterThan(0);
  });
});

import { TerrainGenerator } from '../src/world/terrain';
describe('川と湧き水（15 の 5〜6章）', () => {
  it('T-36：同じシードなら、川と湧き水が同じ場所にできる', () => {
    const a = new TerrainGenerator('river-seed'), b = new TerrainGenerator('river-seed');
    let springs = 0;
    for (let cz = -4; cz < 4; cz++) for (let cx = -4; cx < 4; cx++) {
      const ca = a.generate(cx, cz), cb = b.generate(cx, cz);
      expect(ca.springs).toEqual(cb.springs);
      expect(ca.blocks.every((v, i) => v === cb.blocks[i])).toBe(true);
      springs += ca.springs.length;
      for (const [x, y, z] of ca.springs) expect(ca.get(x - cx * 16, y, z - cz * 16)).toBe(SOURCE);
    }
    expect(springs).toBeGreaterThan(0);
  });
  it('スポーンの小屋は川・海にかからない場所に置く', () => {
    const g = new TerrainGenerator('20261213');
    const [cx, cz] = g.spawnChunk();
    for (let x = 4; x < 11; x++) for (let z = 4; z < 11; z++) expect(g.heightAt(cx * 16 + x, cz * 16 + z)).toBeGreaterThan(61);
  });
});
