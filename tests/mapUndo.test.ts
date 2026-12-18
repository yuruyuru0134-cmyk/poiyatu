// 38 章：地図とバラす・捨てる
import { describe, expect, it } from 'vitest';
import { WorldMap } from '../src/gameplay/worldMap';
import { CRAFT_RECIPES, disassemble, needs, undoRecipeOf, undoYield } from '../src/gameplay/crafting';
import { addItem, countOf, empty, type Slot } from '../src/gameplay/inventory';
import { item } from '../src/core/registry';
import { B } from '../src/core/balance';

const slots = (n = 36): Slot[] => Array.from({ length: n }, empty);

describe('T-93 地図', () => {
  const sampler = (calls: number[]) => (x: number, z: number) => { calls[0]++; return { r: 10, g: 200, b: 30, h: 64 + ((x + z) & 3) }; };

  it('まわり15マスの円だけ描く', () => {
    const m = new WorldMap();
    const calls = [0];
    m.reveal(0.5, 0.5, sampler(calls));
    expect(m.get(15, 0)).not.toBeNull();
    expect(m.get(0, -15)).not.toBeNull();
    expect(m.get(16, 0)).toBeNull();
    expect(m.get(12, 12)).toBeNull(); // 円の外（√288 > 15）
    expect(m.get(3, 4)).toEqual([10, 200, 30, 64 + (7 & 3)]);
    expect(B.map.radius).toBe(15);
  });

  it('同じマスでは調べ直さず、1歩動くと新しい点だけ調べる', () => {
    const m = new WorldMap();
    const calls = [0];
    m.reveal(0.5, 0.5, sampler(calls));
    const first = calls[0];
    m.reveal(0.9, 0.2, sampler(calls));
    expect(calls[0]).toBe(first);
    m.reveal(1.5, 0.5, sampler(calls));
    expect(calls[0] - first).toBeLessThan(40);
    expect(calls[0] - first).toBeGreaterThan(0);
  });

  it('読み込まれていない所は描かず、あとで描く', () => {
    const m = new WorldMap();
    let ready = false;
    m.reveal(0.5, 0.5, (x) => (x > 5 && !ready ? null : { r: 1, g: 2, b: 3, h: 70 }));
    expect(m.get(10, 0)).toBeNull();
    ready = true;
    m.reveal(0.5, 0.5, () => ({ r: 1, g: 2, b: 3, h: 70 }));
    expect(m.get(10, 0)).toEqual([1, 2, 3, 70]);
  });

  it('保存して戻すと同じ', () => {
    const m = new WorldMap();
    m.reveal(-40.5, 77.5, (x, z) => ({ r: x & 255, g: z & 255, b: 9, h: 5 }));
    const back = WorldMap.decode(JSON.parse(JSON.stringify(m.encode())));
    for (const [x, z] of [[-40, 77], [-30, 70], [-52, 80]]) expect(back.get(x, z)).toEqual(m.get(x, z));
    expect(back.get(0, 0)).toBeNull();
  });
});

describe('T-94 バラす', () => {
  it('たいまつ4本 → 石炭1・棒1。3本ではバラせない', () => {
    const s = slots();
    addItem(s, 'torch', 7);
    const r = disassemble(s, 0)!;
    expect(r.got.get('coal')).toBe(1);
    expect(r.got.get('stick')).toBe(1);
    expect(countOf(s, 'torch')).toBe(3);
    expect(disassemble(s, 0)).toBeNull();
  });

  it('木のつるはし → 板3・棒2。半分傷んでいれば半分（切り捨て）', () => {
    const s = slots();
    addItem(s, 'wooden_pickaxe', 1);
    expect(disassemble(s, 0)!.got).toEqual(new Map([['planks', 3], ['stick', 2]]));
    expect(countOf(s, 'wooden_pickaxe')).toBe(0);
    const max = item('wooden_pickaxe')!.tool!.durability!;
    addItem(s, 'wooden_pickaxe', 1, { dur: Math.ceil(max / 2) });
    const i = s.findIndex((x) => x.key === 'wooden_pickaxe');
    expect(undoYield(s[i])).toEqual(new Map([['planks', 1], ['stick', 1]]));
  });

  it('こわれた道具・傷みすぎた道具は材料が戻らない', () => {
    expect(undoYield({ key: 'wooden_pickaxe', count: 1, dur: 0, broken: true })).toBeNull();
    expect(undoYield({ key: 'wooden_pickaxe', count: 1, dur: 1 })!.size).toBe(0);
    const s: Slot[] = [{ key: 'wooden_pickaxe', count: 1, dur: 1 }];
    expect(disassemble(s, 0)).toBeNull();
    expect(s[0].count).toBe(1);
  });

  it('食べ物・レシピの無い物はバラせない', () => {
    expect(undoRecipeOf('bread')).toBeUndefined();
    expect(undoRecipeOf('dirt')).toBeUndefined();
  });

  it('同じ物のレシピが複数なら、材料がいちばん少ないもの', () => {
    const all = CRAFT_RECIPES.filter((x) => x.result.item === 'straw_bed');
    expect(all.length).toBeGreaterThan(1);
    const total = (x: (typeof all)[number]) => [...needs(x).values()].reduce((a, b) => a + b, 0);
    expect(total(undoRecipeOf('straw_bed')!)).toBe(Math.min(...all.map(total)));
  });

  it('入りきらない分は left で返す', () => {
    const s: Slot[] = [{ key: 'torch', count: 4 }];
    const r = disassemble(s, 0)!;
    let got = 0;
    for (const n of r.got.values()) got += n;
    let left = 0;
    for (const n of r.left.values()) left += n;
    expect(got).toBe(2);
    expect(left).toBe(1); // 1枠しかないので、片方は入りきらない
  });
});
