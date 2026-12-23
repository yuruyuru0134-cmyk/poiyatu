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
    b.saved.set('0:0', new Uint8Array(c.blocks.slice().buffer));
    // 古い1バイトの保存も読める（74 章）
    const old = new World('save-seed');
    old.saved.set('0:0', Uint8Array.from(c.blocks));
    old.ensureChunk(0, 0);
    expect(old.get(3, 70, 3)).toBe(5);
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

import { _cloudStoreForTest } from '../src/save/store';
// db 機能のまねをする、メモリの中だけの入れ物（パスの偶数＝ドキュメント、奇数＝コレクション）
function fakeDb() {
  const docs = new Map<string, Record<string, unknown>>();
  const snap = (path: string) => ({ id: path.split('/').pop()!, exists: docs.has(path), data: () => docs.get(path) });
  const doc = (path: string): any => ({
    get: async () => snap(path),
    set: async (d: Record<string, unknown>) => { expect(JSON.stringify(d).length).toBeLessThan(256 * 1024); docs.set(path, JSON.parse(JSON.stringify(d))); },
    delete: async () => { docs.delete(path); },
    collection: (p: string) => col(`${path}/${p}`),
  });
  const col = (path: string): any => ({
    get: async () => ({ docs: [...docs.keys()].filter((k) => k.startsWith(path + '/') && k.split('/').length === path.split('/').length + 1).map(snap) }),
    doc: (id: string) => doc(`${path}/${id}`),
  });
  return { db: { collection: col }, docs };
}

describe('Claude のアカウントへの保存（db 機能）', () => {
  it('2つの世界を保存して、一覧・読み込み・削除ができる', async () => {
    const { db, docs } = fakeDb();
    const s = _cloudStoreForTest(db as never, 'u1');
    const w1 = { ...info, worldId: 'w_a', name: '世界 1', lastPlayedAt: '2026-12-15T01:00:00Z' };
    const w2 = { ...info, worldId: 'w_b', name: '世界 2', lastPlayedAt: '2026-12-15T02:00:00Z' };
    const big = new Uint8Array(32768); for (let i = 0; i < big.length; i++) big[i] = i % 7 === 0 ? 3 : 0;
    await s.saveWorld(w1, null, new Map([['0:0', big], ['1:-2', new Uint8Array(32768).fill(1)]]));
    await s.saveWorld(w2, null, new Map());
    expect((await s.listWorlds()).map((w) => w.name)).toEqual(['世界 2', '世界 1']);
    const back = await s.loadWorld('w_a');
    expect(back.chunks.size).toBe(2);
    expect(back.chunks.get('0:0')!.every((v, i) => v === big[i])).toBe(true);
    // 2回目の保存では、変わったチャンクだけ書き足す
    await s.saveWorld(w1, null, new Map([['5:5', new Uint8Array(32768)]]));
    expect((await s.loadWorld('w_a')).chunks.size).toBe(3);
    await s.deleteWorld('w_a');
    expect((await s.listWorlds()).map((w) => w.name)).toEqual(['世界 2']);
    expect([...docs.keys()].some((k) => k.includes('w_a'))).toBe(false);
  });
  it('claude.ai で書き出した、縮めていない JSON も読み込める', async () => {
    const f = await encodeFile(info, null, new Map([['0:0', new Uint8Array([9, 8])]]), false);
    expect(f[0]).toBe('{'.charCodeAt(0));
    const back = await decodeFile(f);
    expect([...back.chunks.get('0:0')!]).toEqual([9, 8]);
  });
});
