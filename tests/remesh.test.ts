import { describe, it, expect } from 'vitest';
import { World } from '../src/world/world';
import { markAllDirty } from '../src/world/remesh';

describe('108 世界を 移った あとの 描き直し', () => {
  it('T-108-1 前に 読みこんだ チャンクは ぜんぶ 描き直しに なる（地面が 消えない）', () => {
    const w = new World('remesh', 'over');
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) w.ensureChunk(x, z);
    for (const c of w.chunks.values()) c.dirty = false; // いちど 描いた あと
    expect(markAllDirty(w)).toBe(9);
    expect([...w.chunks.values()].every((c) => c.dirty)).toBe(true);
  });
});
