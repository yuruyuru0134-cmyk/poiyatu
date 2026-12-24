import { describe, expect, it } from 'vitest';
import { SpaceGenerator } from '../src/world/space';
import { World } from '../src/world/world';
import { block, blockId, item } from '../src/core/registry';
import { B } from '../src/core/balance';
import { ANIMAL_DEFS } from '../src/entity/mobs';
import { CRAFT_RECIPES } from '../src/gameplay/crafting';

describe('82 宇宙と ふしぎな仕様', () => {
  it('T-82-1 宇宙は 別の保存（S|）。着く島は 月の石で、帰りの裂け目が 2マス', () => {
    const w = new World('sp-test', 'space');
    expect(w.space).toBeTruthy();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) w.ensureChunk(dx, dz);
    const [hx, hy, hz] = w.space!.homeRift();
    expect(block(w.get(hx, hy, hz))?.rift).toBe(true);
    expect(block(w.get(hx, hy + 1, hz))?.rift).toBe(true);
    expect(w.get(hx, hy - 1, hz)).toBe(blockId('moon_rock'));
    expect(w.get(hx, hy - 1, hz - 3)).toBe(blockId('moon_rock'));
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
