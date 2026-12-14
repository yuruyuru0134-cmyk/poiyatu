import { describe, it, expect } from 'vitest';
import { FORMAT_VERSION, decodeFile, decodeSlots, encodeFile, encodeSlots, newWorldId, versionCheck, type WorldInfo } from '../src/save/saveData';
import { World } from '../src/world/world';

const info: WorldInfo = { worldId: 'w_1', formatVersion: FORMAT_VERSION, name: '世界 1', seed: '42', createdAt: '2026-12-15T00:00:00Z', lastPlayedAt: '2026-12-15T00:00:00Z', lootedChests: ['1,2,3'] };

describe('保存データ（08 の 5〜6章）', () => {
  it('いくらでも使える数（Infinity）を -1 にして保存し、元に戻せる', () => {
    const slots = [{ key: 'iron_pickaxe', count: 1, dur: 12, broken: false }, { key: 'planks', count: Infinity }];
    const saved = JSON.parse(JSON.stringify(encodeSlots(slots)));
    expect(saved[1].count).toBe(-1);
    expect(decodeSlots(saved)).toEqual(slots);
  });
  it('書き出しファイル（.poiworld）を作って読み戻すと、中身が同じ', async () => {
    const chunks = new Map([['0:0', new Uint8Array([1, 2, 3, 0, 255])], ['-1:4', new Uint8Array(32768).fill(7)]]);
    const player = { x: 1, y: 70, z: -3, yaw: 0, pitch: 0, hp: 15, air: 300, selected: 2, slots: [], picked: [['coal', 3]] as [string, number][], spawn: { x: 0, y: 70, z: 0, yaw: 0 } };
    const file = await encodeFile(info, player, chunks);
    expect(file.length).toBeLessThan(2000); // 圧縮されている
    const back = await decodeFile(file);
    expect(back.world).toEqual(info);
    expect(back.player).toEqual(player);
    expect([...back.chunks.keys()]).toEqual(['0:0', '-1:4']);
    expect([...back.chunks.get('0:0')!]).toEqual([1, 2, 3, 0, 255]);
  });
  it('ほかのファイルや、新しすぎる版は読み込まない', async () => {
    await expect(decodeFile(new Uint8Array([1, 2, 3]))).rejects.toThrow();
    expect(versionCheck(FORMAT_VERSION)).toBe('ok');
    expect(versionCheck(FORMAT_VERSION + 1)).toBe('too_new');
  });
  it('ワールド番号の形', () => {
    expect(newWorldId(new Date('2026-12-15T01:00:00Z'), () => 0.5)).toMatch(/^w_20261215_[0-9a-z]{4}$/);
  });
  it('T-07：保存したチャンクは、作り直したあとで保存した中身に置きかわる', () => {
    const a = new World('save-seed');
    const c = a.ensureChunk(0, 0);
    a.set(3, 70, 3, 5);
    expect(c.saveDirty).toBe(true);
    const b = new World('save-seed');
    b.saved.set('0:0', c.blocks.slice());
    b.ensureChunk(0, 0);
    expect(b.get(3, 70, 3)).toBe(5);
    expect(b.getChunk(0, 0)!.modified).toBe(true);
    // 水の流れ（自然な変化）は保存の対象にしない
    const d = new World('save-seed');
    const dc = d.ensureChunk(0, 0);
    d.set(1, 100, 1, 10, true);
    expect(dc.saveDirty).toBe(false);
  });
});
