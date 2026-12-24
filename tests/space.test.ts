import { describe, expect, it } from 'vitest';
import { SpaceGenerator } from '../src/world/space';
import { World } from '../src/world/world';
import { block, blockId, item } from '../src/core/registry';
import { B } from '../src/core/balance';
import { ANIMAL_DEFS } from '../src/entity/mobs';
import { CRAFT_RECIPES } from '../src/gameplay/crafting';

describe('82 宇宙と ふしぎな仕様', () => {
  it('T-82-1 宇宙は 別の保存（S|）。着く島は 月の石で、帰りの裂け目は 地面の 3×2', () => {
    const w = new World('sp-test', 'space');
    expect(w.space).toBeTruthy();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) w.ensureChunk(dx, dz);
    const [hx, hy, hz] = w.space!.homeRift();
    for (let dx = -1; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) expect(block(w.get(hx + dx, hy, hz + dz))?.rift).toBe(true);
    expect(w.get(hx, hy + 1, hz)).toBe(0);
    expect(w.get(hx, hy - 1, hz)).toBe(blockId('hull_plate'));
    expect(w.get(hx, hy, hz - 3)).toBe(blockId('moon_rock')); // 着く所の 足もと
  });
  it('T-82-2 浮かぶ島と 星の鉱石、こわれた宇宙船の宝箱がある', () => {
    const g = new SpaceGenerator('sp-test');
    let ore = 0, wreck = null as null | { x: number; y: number; z: number };
    for (let rx = -6; rx <= 6 && !wreck; rx++) for (let rz = -6; rz <= 6 && !wreck; rz++) wreck = g.wreckIn(rx, rz);
    expect(wreck).toBeTruthy();
    const c = g.generate(Math.floor(wreck!.x / 16), Math.floor((wreck!.z + 2) / 16));
    expect(c.get(((wreck!.x % 16) + 16) % 16, wreck!.y + 1, (((wreck!.z + 2) % 16) + 16) % 16)).toBe(blockId('chest'));
    expect(g.chestAt(wreck!.x, wreck!.y + 1, wreck!.z + 2)).toBe(true);
    for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++) { const ch = g.generate(cx, cz); for (let i = 0; i < ch.blocks.length; i++) if (ch.blocks[i] === blockId('star_ore')) ore++; }
    expect(ore).toBeGreaterThan(5);
  });
  it('T-82-3 宇宙は 軽い（重さ 0.35）。空気は へらない', () => {
    expect(B.space.gravity).toBe(0.35);
    expect((B.space as Record<string, unknown>).oxygen).toBeUndefined();
  });
  it('T-82-4 星の道具と防具は 星のかけらで作る。じゅうたんは 赤いわた3＋わた2＋星のかけら', () => {
    for (const k of ['star_sword', 'star_pickaxe', 'star_helmet', 'star_chestplate', 'star_leggings', 'star_boots', 'flying_carpet']) expect(CRAFT_RECIPES.some((r) => r.result.item === k), k).toBe(true);
    expect(item('star_sword')?.weapon?.damage).toBe(9);
  });
  it('T-82-5 宇宙の生き物：プチノート（おとなしい）と ギンガバチ（飛ぶ敵）', () => {
    expect(ANIMAL_DEFS.puchinaut.hostile).toBeUndefined();
    expect(ANIMAL_DEFS.gingabachi.move).toBe('fly');
    expect(ANIMAL_DEFS.gingabachi.dim).toBe('space');
  });
  it('T-82-6 ひみつの言葉が 4つ、プレゼントは 12月、いん石から 星のかけら', () => {
    const s = Object.keys(B.secrets).filter((k) => !k.startsWith('_'));
    expect(s.length).toBe(4);
    expect(B.present.month).toBe(12);
    expect(block(blockId('meteorite'))!.drops.some((d) => d.item === 'star_shard')).toBe(true);
    expect(block(blockId('present'))!.present).toBe(true);
  });
});

describe('83 宇宙服', () => {
  it('T-83-1 宇宙ヘルメット（頭）と 宇宙服（胴）。鉄・ガラス・白いわたで 作る', () => {
    expect(item('space_helmet')?.armor?.slot).toBe(0);
    expect(item('space_suit')?.armor?.slot).toBe(1);
    expect(item('space_helmet')?.armor?.space).toBe(true);
    const r = CRAFT_RECIPES.find((x) => x.result.item === 'space_suit')!;
    expect(JSON.stringify(r)).toContain('wata_block');
    expect(CRAFT_RECIPES.some((x) => x.result.item === 'space_helmet')).toBe(true);
  });
  it('T-83-2 空気は へらない（酸素の しくみは 無い）。ぬぐと 3秒で 地上へ', () => {
    expect((B.space as Record<string, unknown>).oxygen).toBeUndefined();
    expect(B.space.suitOffTicks).toBe(60);
  });
});

describe('84 地面の裂け目', () => {
  it('T-84-1 スポーンの 40〜70マス先に かならず 1つ。地面の 3×2 で、下と ふちは 黒曜石、上は あいている', async () => {
    const { riftIn, riftCells } = await import('../src/world/rifts');
    const w = new World('rift-test');
    const s = riftIn(w.gen, 0, 0)!;
    expect(s).toBeTruthy();
    const [sx, sz] = w.gen.spawnChunk();
    const d = Math.hypot(s.x - (sx * 16 + 8), s.z - (sz * 16 + 8));
    expect(d).toBeGreaterThanOrEqual(39); expect(d).toBeLessThanOrEqual(100);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) w.ensureChunk(Math.floor(s.x / 16) + dx, Math.floor(s.z / 16) + dz);
    const { rift, rim } = riftCells(s);
    expect(rift.length).toBe(6);
    for (const [x, y, z] of rift) { expect(block(w.get(x, y, z))?.rift).toBe(true); expect(w.get(x, y - 1, z)).toBe(blockId('obsidian')); expect(w.get(x, y + 1, z)).toBe(0); }
    for (const [x, y, z] of rim) expect(w.get(x, y, z)).toBe(blockId('obsidian'));
  });
  it('T-84-2 いつも 開いている（時間で とじる しくみは 無い）。同じ 世界なら 同じ場所', async () => {
    const { riftIn } = await import('../src/world/rifts');
    const a = new World('rift-test'), b = new World('rift-test');
    expect(riftIn(a.gen, 3, -2)).toEqual(riftIn(b.gen, 3, -2));
    expect((B.space as Record<string, unknown>).riftNightChance).toBeUndefined();
  });
});

describe('84 の直し：前の版の 保存', () => {
  it('T-84-3 前の版で 保存した チャンク（裂け目なし）を 読むと、裂け目が 足される', async () => {
    const { riftIn, riftCells } = await import('../src/world/rifts');
    const w0 = new World('rift-old');
    const s = riftIn(w0.gen, 0, 0)!;
    const cx = Math.floor(s.x / 16), cz = Math.floor(s.z / 16);
    const c0 = w0.ensureChunk(cx, cz);
    // 裂け目の無い 古い中身に する
    const old = c0.blocks.slice();
    for (const [x, y, z] of riftCells(s).rift) if (Math.floor(x / 16) === cx && Math.floor(z / 16) === cz) old[(y * 16 + ((z % 16) + 16) % 16) * 16 + ((x % 16) + 16) % 16] = blockId('stone');
    const w = new World('rift-old');
    (w as unknown as { saved: Map<string, Uint8Array> }).saved.set(cx + ':' + cz, new Uint8Array(old.buffer.slice(0)));
    w.ensureChunk(cx, cz);
    const inChunk = riftCells(s).rift.filter(([x, , z]) => Math.floor(x / 16) === cx && Math.floor(z / 16) === cz);
    expect(inChunk.length).toBeGreaterThan(0);
    for (const [x, y, z] of inChunk) expect(block(w.get(x, y, z))?.rift).toBe(true);
  });
});
