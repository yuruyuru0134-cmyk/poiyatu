import { describe, it, expect } from 'vitest';
import { WaterFlow } from '../src/gameplay/water';

const AIR = 0, W = 10, S = 8;
function makeWorld(fill: (x: number, y: number, z: number) => number) {
  const m = new Map<string, number>();
  return {
    get: (x: number, y: number, z: number) => m.get(`${x},${y},${z}`) ?? fill(x, y, z),
    set: (x: number, y: number, z: number, id: number) => void m.set(`${x},${y},${z}`, id),
  };
}
// 海面 62。y 55〜62 が水、それより下が砂の海
const sea = (_x: number, y: number) => (y >= 55 && y <= 62 ? W : y < 55 ? S : AIR);

describe('水の流れ込み（13 の 2.3 改訂）', () => {
  it('T-27：海の底を壊すと、必ず水になる（何回やっても同じ）', () => {
    for (let i = 0; i < 20; i++) {
      const w = makeWorld(sea);
      const f = new WaterFlow(w, W);
      w.set(i, 54, 0, AIR); f.opened(i, 54, 0);
      f.step(500);
      expect(w.get(i, 54, 0)).toBe(W);
    }
  });
  it('横から掘っても水になる', () => {
    const w = makeWorld(sea);
    const f = new WaterFlow(w, W);
    w.set(0, 54, 0, AIR); f.opened(0, 54, 0); f.step(500);
    w.set(1, 54, 0, AIR); f.opened(1, 54, 0); f.step(500); // 上は砂でも、横の水から入る
    expect(w.get(1, 54, 0)).toBe(W);
  });
  it('大きな空洞も、上限で止まらずに最後まで埋まる', () => {
    // 海の下に 20×20×20 の空洞（8000マス）。1ティック500マスずつでも全部埋まる
    const cave = (x: number, y: number, z: number) => (x >= 0 && x < 20 && z >= 0 && z < 20 && y >= 30 && y < 50 ? AIR : sea(x, y));
    const w = makeWorld(cave);
    const f = new WaterFlow(w, W);
    for (let y = 50; y < 55; y++) { w.set(0, y, 0, AIR); f.opened(0, y, 0); } // 海から空洞まで縦穴
    let ticks = 0;
    while (f.pending() && ticks < 100) { f.step(500); ticks++; }
    let air = 0;
    for (let x = 0; x < 20; x++) for (let z = 0; z < 20; z++) for (let y = 30; y < 50; y++) if (w.get(x, y, z) === AIR) air++;
    expect(air).toBe(0);
  });
  it('水より上（陸）を壊しても水にならない', () => {
    const w = makeWorld(sea);
    const f = new WaterFlow(w, W);
    w.set(0, 64, 0, S); w.set(0, 64, 0, AIR); f.opened(0, 64, 0); f.step(500);
    expect(w.get(0, 64, 0)).toBe(AIR);
  });
});
