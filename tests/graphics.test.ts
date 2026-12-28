import { describe, expect, it } from 'vitest';
import { autoQuality } from '../src/render/quality';
import { buildChunkMesh } from '../src/render/mesher';
import { World } from '../src/world/world';
import { blockId } from '../src/core/registry';
import B from '../src/data/balance.json';

describe('78 グラフィック', () => {
  it('T-78-1 はじめての画質：強い機械は「高」、ふつうは「中」', () => {
    expect(autoQuality(8, 4)).toBe('high');
    expect(autoQuality(6, 8)).toBe('high');
    expect(autoQuality(4, 4)).toBe(B.graphics.default);
    // 95 章：パソコンで コア8以上は「最高」、スマホ・タブレットは「高」まで
    expect(autoQuality(8, 8, true)).toBe('ultra');
    expect(autoQuality(8, 8, false)).toBe('high');
    expect(B.graphics.ultra.renderDistance).toBeGreaterThan(B.graphics.high.renderDistance);
    expect(B.graphics.high.renderDistance).toBeGreaterThan(B.graphics.mid.renderDistance);
  });
  it('T-78-2 草花は ななめの板（4まい・16頂点）で、上のはしだけ ゆれる', () => {
    const w = new World('g-test');
    w.ensureChunk(0, 0);
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) for (let y = 1; y < 128; y++) w.set(x, y, z, 0);
    w.set(4, 70, 4, blockId('poppy'));
    const m = buildChunkMesh(w, 0, 0).opaque;
    const n = m.positions.length / 3;
    expect(m.sway.length).toBe(n);
    let top = 0, bottom = 0;
    for (let i = 0; i < n; i++) { if (m.positions[i * 3 + 1] === 71) { top++; expect(m.sway[i]).toBe(1); } if (m.positions[i * 3 + 1] === 70) { bottom++; expect(m.sway[i]).toBe(0); } }
    expect(top).toBe(8); expect(bottom).toBe(8);
  });
  it('T-78-3 葉っぱは 少し ゆれ、石は ゆれない', () => {
    const w = new World('g-test');
    w.ensureChunk(0, 0);
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) for (let y = 1; y < 128; y++) w.set(x, y, z, 0);
    w.set(4, 70, 4, blockId('leaves')); w.set(8, 70, 8, blockId('stone'));
    const m = buildChunkMesh(w, 0, 0).opaque;
    const vals = new Set(Array.from(m.sway));
    expect(vals.has(0.35)).toBe(false); // Float32 なので近い値で見る
    expect([...vals].some((v) => Math.abs(v - 0.35) < 1e-6)).toBe(true);
    expect(vals.has(0)).toBe(true);
  });
});
