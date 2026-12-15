import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world';
import { computeLight, roughLight } from '../src/world/light';
import { blockId } from '../src/core/registry';
import { HEIGHT } from '../src/core/balance';

const STONE = blockId('stone');
const TORCH = blockId('torch');

/** 3×3チャンクを全部石で埋めた世界（真っ暗な地下） */
function solidWorld() {
  const w = new World('light-seed');
  for (let cz = -1; cz <= 1; cz++) for (let cx = -1; cx <= 1; cx++) {
    const c = w.ensureChunk(cx, cz);
    c.blocks.fill(STONE);
  }
  return w;
}

describe('明るさ（22 の 1章）', () => {
  it('T-62：たいまつの光は 14 で、1マスごとに 1 弱くなる', () => {
    const w = solidWorld();
    for (let x = 0; x < 16; x++) w.set(x, 40, 8, 0);
    w.set(2, 40, 8, TORCH);
    const L = computeLight(w, 0, 0);
    expect(L.at(2, 40, 8)[1]).toBe(14);
    expect(L.at(3, 40, 8)[1]).toBe(13);
    expect(L.at(10, 40, 8)[1]).toBe(6);
    expect(L.at(2, 41, 8)[1]).toBe(0); // 壁の中には届かない
  });
  it('T-63：屋根の下の洞窟は空の光が 0、空が見える所は 15', () => {
    const w = solidWorld();
    for (let y = 30; y < HEIGHT; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (y > 50) w.set(x, y, z, 0);
    w.set(5, 40, 5, 0);
    const L = computeLight(w, 0, 0);
    expect(L.at(5, 60, 5)[0]).toBe(15);
    expect(L.at(5, 40, 5)[0]).toBe(0);
  });
  it('T-64：敵が出てよいかの明るさ：たいまつのそばは明るい', () => {
    const w = solidWorld();
    w.set(4, 40, 4, 0); w.set(4, 41, 4, 0);
    expect(roughLight(w, 4, 40, 4, 1)).toBe(0);
    w.set(6, 40, 4, TORCH);
    expect(roughLight(w, 4, 40, 4, 1)).toBe(12);
  });
});
