import { describe, it, expect } from 'vitest';
import { blockId, block } from '../src/core/registry';
import { TerrainGenerator } from '../src/world/terrain';
import recipes from '../src/data/recipes.json';

type R = { type: string; result: { item: string; count: number }; input?: string; pattern?: string[] };
const find = (k: string) => (recipes as R[]).find((r) => r.result.item === k && r.type !== 'smelt');

describe('建築ブロック（57 章）', () => {
  it('T-57-1：作り方と数は本家と同じ', () => {
    expect(find('stone_bricks')?.result.count).toBe(4); // 石4 → 石レンガ4
    expect(find('bricks')?.result.count).toBe(1); // レンガ4 → レンガブロック1
    expect(find('sandstone')?.result.count).toBe(1);
    expect((recipes as R[]).some((r) => r.type === 'smelt' && r.input === 'clay_ball' && r.result.item === 'brick')).toBe(true);
    expect((recipes as R[]).some((r) => r.type === 'smelt' && r.input === 'stone' && r.result.item === 'smooth_stone')).toBe(true);
    expect(block(blockId('clay'))!.drops[0]).toEqual({ item: 'clay_ball', count: 4 });
  });
  it('T-57-2：海の底に粘土ができる（同じシードなら同じ）', { timeout: 20000 }, () => {
    const count = (seed: string) => {
      const g = new TerrainGenerator(seed);
      let n = 0;
      for (let cx = -4; cx < 4; cx++) for (let cz = -4; cz < 4; cz++) {
        const c = g.generate(cx, cz);
        for (let y = 20; y < 70; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (c.get(x, y, z) === blockId('clay')) n++;
      }
      return n;
    };
    const a = count('clay-test');
    expect(a).toBeGreaterThan(0);
    expect(count('clay-test')).toBe(a);
  });
});

import { collisionBoxes, item } from '../src/core/registry';
import { Player } from '../src/entity/player';
import type { World } from '../src/world/world';

describe('ハーフブロックと階段（58 章）', () => {
  it('T-58-1：作り方は本家と同じ（3つで ハーフ6、6つで 階段4）。向きちがいは持ち物にならない', () => {
    for (const m of ['planks', 'cobblestone', 'stone', 'stone_bricks', 'bricks', 'sandstone']) {
      expect(find(`${m}_slab`)?.result.count).toBe(6);
      expect(find(`${m}_stairs`)?.result.count).toBe(4);
      expect(item(`${m}_slab_top`)).toBeUndefined();
      expect(item(`${m}_stairs_e`)).toBeUndefined();
      expect(block(blockId(`${m}_stairs_e`))!.drops[0].item).toBe(`${m}_stairs`);
    }
  });
  it('T-58-2：ハーフは下半分だけぶつかる。階段は2つの箱', () => {
    expect(collisionBoxes(blockId('stone_slab'))).toEqual([[0, 0, 0, 1, 0.5, 1]]);
    expect(collisionBoxes(blockId('stone_slab_top'))).toEqual([[0, 0.5, 0, 1, 1, 1]]);
    expect(collisionBoxes(blockId('stone_stairs'))!.length).toBe(2);
    expect(collisionBoxes(blockId('stone'))).toEqual([[0, 0, 0, 1, 1, 1]]);
  });
  it('T-58-3：ハーフの段差は歩くだけで上がる（ジャンプしない）', () => {
    const STONE = blockId('stone'), SLAB = blockId('stone_slab');
    const world = { get: (x: number, y: number, _z: number) => (y < 70 ? STONE : y === 70 && x >= 2 ? SLAB : 0) } as unknown as World;
    const p = new Player();
    p.autoJump = false;
    p.x = 0.5; p.z = 0.5; p.y = 70; p.vy = 0; p.onGround = true;
    for (let i = 0; i < 40; i++) p.update(world, { forward: 0, strafe: 1, jump: false, sneak: false, sprint: false }, 0.05);
    expect(p.x).toBeGreaterThan(2.5);
    expect(p.y).toBeCloseTo(70.5, 1);
  });
});

import { connections, collisionBoxesAt, visualBoxes } from '../src/world/connect';
describe('フェンス・塀・ガラス板・門・トラップドア（59 章）', () => {
  const F = blockId('fence'), S = blockId('stone'), P = blockId('glass_pane');
  const map = new Map<string, number>([['0,0,0', F], ['1,0,0', F], ['0,0,-1', S], ['5,0,0', P]]);
  const get = (x: number, y: number, z: number) => map.get(`${x},${y},${z}`) ?? 0;
  it('T-59-1：フェンスは となりのフェンスと 固いブロックに つながる', () => {
    expect([...connections(get, 0, 0, 0, 'fence')].sort()).toEqual(['e', 'n']);
  });
  it('T-59-2：フェンスは 1.5マスの高さでぶつかる（本家と同じ）。開いた門は通れる', () => {
    const bx = collisionBoxesAt(get, 0, 0, 0, F)!;
    expect(Math.max(...bx.map((b) => b[4]))).toBe(1.5);
    expect(collisionBoxesAt(get, 9, 0, 9, blockId('fence_gate_open'))).toBeNull();
    expect(collisionBoxesAt(get, 9, 0, 9, blockId('fence_gate'))![0][4]).toBe(1.5);
  });
  it('T-59-3：どこともつながらないガラス板は十字になる', () => {
    expect(visualBoxes(get, 5, 0, 0, P).length).toBe(5);
  });
  it('T-59-4：作り方は本家と同じ（フェンス3、門1、塀6、ガラス板16、トラップドア2）', () => {
    expect(find('fence')?.result.count).toBe(3);
    expect(find('fence_gate')?.result.count).toBe(1);
    expect(find('cobblestone_wall')?.result.count).toBe(6);
    expect(find('glass_pane')?.result.count).toBe(16);
    expect(find('trapdoor')?.result.count).toBe(2);
    expect(item('fence_gate_open')).toBeUndefined();
    expect(block(blockId('trapdoor_open_e'))!.door!.toggle).toBe('trapdoor_e');
  });
});

describe('フェンスは飛びこえられない（59 章）', () => {
  it('T-59-5：フェンスの列に向かってジャンプし続けても、通りぬけない', () => {
    const F = blockId('fence'), S = blockId('stone');
    const world = { get: (x: number, y: number, _z: number) => (y < 70 ? S : y === 70 && x === 3 ? F : 0) } as unknown as World;
    const p = new Player();
    p.x = 0.5; p.z = 0.5; p.y = 70; p.onGround = true;
    for (let i = 0; i < 60; i++) p.update(world, { forward: 0, strafe: 1, jump: true, sneak: false, sprint: false }, 0.05);
    expect(p.x).toBeLessThan(3.4);
  });
});

describe('花・染料・色のブロック（60 章）', () => {
  type SL = { type: string; ingredients?: string[]; result: { item: string; count: number }; input?: string };
  const R = recipes as SL[];
  it('T-60-1：花から染料（本家と同じ組み合わせ）、骨粉→白、色つきわた、テラコッタ8＋染料1→8', () => {
    const dyeOf = (f: string) => R.find((r) => r.type === 'shapeless' && r.ingredients?.length === 1 && r.ingredients[0] === f)?.result.item;
    expect(dyeOf('dandelion')).toBe('dye_yellow');
    expect(dyeOf('poppy')).toBe('dye_red');
    expect(dyeOf('cornflower')).toBe('dye_blue');
    expect(dyeOf('orange_tulip')).toBe('dye_orange');
    expect(dyeOf('bone_meal')).toBe('dye_white');
    expect(R.find((r) => r.result.item === 'wata_red')?.ingredients?.sort()).toEqual(['dye_red', 'wata_block']);
    expect(R.find((r) => r.result.item === 'terracotta_blue')?.result.count).toBe(8);
    expect(R.some((r) => r.type === 'smelt' && r.input === 'clay' && r.result.item === 'terracotta')).toBe(true);
  });
  it('T-60-2：草地か森に花が咲く（同じシードなら同じ）', { timeout: 20000 }, () => {
    const ids = ['dandelion', 'poppy', 'cornflower', 'allium', 'oxeye_daisy', 'orange_tulip'].map((k) => blockId(k));
    const count = (seed: string) => {
      const g = new TerrainGenerator(seed);
      let n = 0;
      for (let cx = -3; cx < 3; cx++) for (let cz = -3; cz < 3; cz++) {
        const c = g.generate(cx, cz);
        for (let y = 50; y < 110; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (ids.includes(c.get(x, y, z))) n++;
      }
      return n;
    };
    const a = count('flower-test');
    expect(a).toBeGreaterThan(0);
    expect(count('flower-test')).toBe(a);
  });
});

import { fitSignText } from '../src/render/signs';
describe('看板（61 章）', () => {
  it('T-61-1：板材6＋棒1で3つ（本家と同じ）。4行・1行12文字にそろえる', () => {
    expect(find('sign')?.result.count).toBe(3);
    expect(fitSignText('あいうえおかきくけこさしすせそ\n2\n3\n4\n5')).toBe('あいうえおかきくけこさし\n2\n3\n4');
    expect(fitSignText('  ')).toBe('');
    expect(item('sign_e')).toBeUndefined();
  });
});
