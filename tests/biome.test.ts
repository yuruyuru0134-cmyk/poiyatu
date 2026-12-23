import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { blockId, block } from '../src/core/registry';
import { canCraft, craft, CRAFT_RECIPES, smeltOf } from '../src/gameplay/crafting';
import { countOf } from '../src/gameplay/inventory';

describe('木の種類・地形・雪・氷・サボテン（62 章）', () => {
  it('T-62-1：広い場所には 新しい地形（シラカバの森・トウヒの森・雪原・砂漠）がある', () => {
    const g = new TerrainGenerator('biome-test');
    const seen = new Set<string>();
    for (let x = -3000; x <= 3000; x += 40) for (let z = -3000; z <= 3000; z += 40) seen.add(g.biomeAt(x, z, g.heightAt(x, z)));
    for (const b of ['birch_forest', 'taiga', 'snowy', 'desert', 'forest', 'plains']) expect(seen.has(b), b).toBe(true);
  });
  it('T-62-2：どの木の板材でも 作業台が作れる。どの原木も 焼くと石炭', () => {
    const r = CRAFT_RECIPES.find((x) => x.result.item === 'crafting_table')!;
    const slots = [{ key: 'birch_planks', count: 2 }, { key: 'spruce_planks', count: 2 }];
    expect(canCraft(slots, r)).toBe(true);
    craft(slots, r);
    expect(countOf(slots, 'crafting_table')).toBe(1);
    expect(smeltOf('spruce_log')?.result.item).toBe('coal');
  });
  it('T-62-3：雪ブロック→雪玉4、氷は何も落とさない、サボテンは とげ1・焼くと緑の染料（本家と同じ）', () => {
    expect(block(blockId('snow_block'))!.drops[0]).toEqual({ item: 'snowball', count: 4 });
    expect(block(blockId('ice'))!.drops).toEqual([]);
    expect(block(blockId('ice'))!.ice).toBe(true);
    expect(block(blockId('cactus'))!.thorny).toBe(1);
    expect(smeltOf('cactus')?.result.item).toBe('dye_green');
  });
});

import { Player } from '../src/entity/player';
import { item } from '../src/core/registry';
import type { World } from '../src/world/world';
describe('氷・雪玉・沼（63 章）', () => {
  it('T-63-1：氷の上では、歩くのをやめても すぐには止まらない', () => {
    const ICE = blockId('ice'), STONE = blockId('stone');
    const run = (floor: number) => {
      const world = { get: (_x: number, y: number) => (y < 70 ? floor : 0) } as unknown as World;
      const p = new Player();
      p.x = 0.5; p.z = 0.5; p.y = 70; p.onGround = true;
      for (let i = 0; i < 30; i++) p.update(world, { forward: 0, strafe: 1, jump: false, sneak: false, sprint: false }, 0.05);
      const x0 = p.x;
      for (let i = 0; i < 10; i++) p.update(world, { forward: 0, strafe: 0, jump: false, sneak: false, sprint: false }, 0.05);
      return p.x - x0;
    };
    expect(run(ICE)).toBeGreaterThan(run(STONE) + 0.5);
  });
  it('T-63-2：雪玉は16個まで重なる（本家と同じ）', () => {
    expect(item('snowball')!.maxStack).toBe(16);
  });
  it('T-63-3：沼があり、水たまりの底は粘土・水面にスイレンの葉', { timeout: 30000 }, () => {
    const g = new TerrainGenerator('biome-test');
    let spot: [number, number] | null = null;
    for (let x = -3000; x <= 3000 && !spot; x += 24) for (let z = -3000; z <= 3000 && !spot; z += 24) if (g.biomeAt(x, z, g.heightAt(x, z)) === 'swamp') spot = [x, z];
    expect(spot).not.toBeNull();
    const [sx, sz] = spot!;
    let clay = 0, lily = 0;
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const c = g.generate(Math.floor(sx / 16) + dx, Math.floor(sz / 16) + dz);
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) for (let y = 55; y < 70; y++) {
        const id = c.get(x, y, z);
        if (id === blockId('clay')) clay++;
        if (id === blockId('lily_pad')) lily++;
      }
    }
    expect(clay).toBeGreaterThan(0);
    expect(lily).toBeGreaterThan(0);
  });
});
