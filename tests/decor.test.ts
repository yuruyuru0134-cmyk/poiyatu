import { describe, expect, it } from 'vitest';
import { Achievements, ACHIEVEMENTS } from '../src/gameplay/achievements';
import { artIndex, ART_COUNT } from '../src/render/decor';
import { block, blockId, item, isPickable } from '../src/core/registry';
import RECIPES from '../src/data/recipes.json';

describe('71 本・かざり・名札・リード・実績', () => {
  it('T-71-1 実績：できごとで1回だけそろう。数の実績は数がそろった時', () => {
    const a = new Achievements();
    expect(a.event('mine', 'log').map((x) => x.key)).toEqual(['first_log']);
    expect(a.event('mine', 'log')).toEqual([]);
    expect(a.event('level', '', 9)).toEqual([]);
    expect(a.event('level', '', 10).map((x) => x.key)).toEqual(['level10']);
    for (let i = 0; i < 49; i++) a.add('killed');
    expect(a.add('killed').map((x) => x.key)).toEqual(['monster50']);
    expect(a.event('equip', 'iron_helmet').map((x) => x.key)).toEqual(['iron_wear']);
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(20);
  });
  it('T-71-2 額縁と絵画：4つの向き、さわれる、絵は6つ', () => {
    for (const w of 'nsew') { expect(block(blockId('item_frame_' + w))!.deco).toBe('item_frame'); expect(isPickable(blockId('painting_' + w))).toBe(true); }
    const s = new Set<number>();
    for (let x = 0; x < 50; x++) s.add(artIndex(x, 64, x * 3));
    expect(s.size).toBe(ART_COUNT);
  });
  it('T-71-3 作り方：紙はサトウキビ3で3枚、本、本だな、リード、額縁、絵画、時計', () => {
    const R = RECIPES as { result: { item: string; count: number } }[];
    expect(R.find((r) => r.result.item === 'paper')!.result.count).toBe(3);
    for (const k of ['book', 'bookshelf', 'lead', 'item_frame', 'painting', 'clock']) expect(R.some((r) => r.result.item === k), k).toBe(true);
    expect(item('name_tag')).toBeTruthy();
  });
});
