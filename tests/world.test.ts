import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';

// T-01：同じシードで2回作ると、地形が完全に同じ（09 の 7章）
function fingerprint(arr: Uint8Array | Uint16Array): number {
  let h = 2166136261;
  for (let i = 0; i < arr.length; i++) { h ^= arr[i]; h = Math.imul(h, 16777619); }
  return h >>> 0;
}

describe('地形生成', () => {
  it('同じシードなら同じ地形になる', () => {
    const a = new TerrainGenerator('12345');
    const b = new TerrainGenerator('12345');
    for (const [cx, cz] of [[0, 0], [3, -2], [-5, 7]]) {
      expect(fingerprint(a.generate(cx, cz).blocks)).toBe(fingerprint(b.generate(cx, cz).blocks));
    }
  });
  it('違うシードなら違う地形になる', () => {
    const a = new TerrainGenerator('1').generate(0, 0).blocks;
    const b = new TerrainGenerator('2').generate(0, 0).blocks;
    expect(fingerprint(a)).not.toBe(fingerprint(b));
  });
  it('高さ0は必ず岩盤', () => {
    const c = new TerrainGenerator('abc').generate(1, 1);
    for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) expect(c.get(x, 0, z)).toBe(19);
  });
});
