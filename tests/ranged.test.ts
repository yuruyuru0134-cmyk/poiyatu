import { describe, it, expect } from 'vitest';
import { item, blockId, block } from '../src/core/registry';
import { rollDrop, takeAmmo, shieldBlocks, shieldWear } from '../src/gameplay/weapon';
import { B } from '../src/core/balance';
import recipes from '../src/data/recipes.json';

const has = (k: string) => (recipes as { result: { item: string; count: number } }[]).find((r) => r.result.item === k);

describe('矢・盾・クロスボウ・トライデント（54 章）', () => {
  it('T-54-1：矢は 火打ち石＋棒＋羽根 で4本（本家と同じ）', () => {
    expect(has('arrow')?.result.count).toBe(4);
  });
  it('T-54-2：砂利は 10% で火打ち石、それ以外は砂利', () => {
    const d = block(blockId('gravel'))!.drops[0];
    expect(rollDrop(d, () => 0.05)).toBe('flint');
    expect(rollDrop(d, () => 0.5)).toBe('gravel');
  });
  it('T-54-3：矢は前の枠から1本ずつ減り、無ければ撃てない', () => {
    const slots = [{ key: 'dirt', count: 3 }, { key: 'arrow', count: 1 }, { key: 'arrow', count: 5 }];
    expect(takeAmmo(slots)).toBe(true);
    expect(slots[1]).toEqual({ key: '', count: 0 });
    expect(takeAmmo(slots)).toBe(true);
    expect(slots[2].count).toBe(4);
    expect(takeAmmo([{ key: 'dirt', count: 1 }])).toBe(false);
  });
  it('T-54-4：盾は構えて 5ティック後から、前の半分からの攻撃だけ防ぐ', () => {
    expect(shieldBlocks(4, B.shield.raiseTicks, 0, -1, 0, -3)).toBe(false);
    expect(shieldBlocks(5, B.shield.raiseTicks, 0, -1, 0, -3)).toBe(true);
    expect(shieldBlocks(5, B.shield.raiseTicks, 0, -1, 2, -1)).toBe(true);
    expect(shieldBlocks(9, B.shield.raiseTicks, 0, -1, 0, 3)).toBe(false); // 後ろから
  });
  it('T-54-5：盾が減るのは 3 以上の攻撃だけ（切り捨て＋1）', () => {
    expect(shieldWear(2)).toBe(0);
    expect(shieldWear(3)).toBe(4);
    expect(shieldWear(6.5)).toBe(7);
  });
  it('T-54-6：数値は本家と同じ（盾 336、クロスボウ 465・9・25ティック、トライデント 9／投げ 8・250）', () => {
    expect(item('shield')!.tool!.durability).toBe(336);
    expect(item('crossbow')!.tool!.durability).toBe(465);
    expect(item('crossbow')!.weapon!.arrow).toBe(9);
    expect(item('crossbow')!.weapon!.cooldownTicks).toBe(25);
    expect(item('trident')!.weapon!.damage).toBe(9);
    expect(item('trident')!.weapon!.thrown).toBe(8);
    expect(item('trident')!.tool!.durability).toBe(250);
  });
  it('T-54-7：トライデントは作れない。リバイアサンが落とす', () => {
    expect(has('trident')).toBeUndefined();
    expect((B.loot as unknown as Record<string, { item: string }[]>).leviathan.some((l) => l.item === 'trident')).toBe(true);
    expect(has('shield')).toBeDefined();
    expect(has('crossbow')).toBeDefined();
  });
});

import { ANIMAL_DEFS } from '../src/entity/mobs';
describe('マサカリ兵（55 の 1章）', () => {
  it('T-55-1：体力 24・斧 13・斧を持つ・盾は 100ティック使えなくなる', () => {
    const d = ANIMAL_DEFS.masakari;
    expect(d.hp).toBe(24);
    expect(d.neutral?.attack).toBe(13);
    expect(d.axe).toBe(true);
    expect(B.shield.axeDisableTicks).toBe(100);
  });
});
