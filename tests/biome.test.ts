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
