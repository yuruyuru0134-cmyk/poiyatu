import { describe, expect, it } from 'vitest';
import { exits, shapeFrom, slopeY } from '../src/gameplay/rails';
import { item, block, blockId } from '../src/core/registry';
import { repairMaterial } from '../src/gameplay/anvil';
import { B } from '../src/core/balance';

describe('73 ボート・トロッコ・エリトラ', () => {
  it('T-73-1 レールの向き：となりから決まる', () => {
    expect(shapeFrom(['n'])).toBe('ns');
    expect(shapeFrom(['e', 'w'])).toBe('ew');
    expect(shapeFrom(['n', 'e'])).toBe('ne');
    expect(shapeFrom(['e', 's'])).toBe('se');
    expect(shapeFrom(['n'], { n: true })).toBe('an');
    expect(exits('sw').sort()).toEqual(['s', 'w']);
    expect(exits('ae')).toEqual(['e', 'w']);
  });
  it('T-73-2 坂：上る向きに進むと 0→1', () => {
    expect(slopeY('an', 's', 0)).toBe(0);
    expect(slopeY('an', 's', 1)).toBe(1);
    expect(slopeY('an', 'n', 0.25)).toBe(0.75);
    expect(slopeY('ns', 's', 0.5)).toBe(0);
  });
  it('T-73-3 数値は本家と同じ：ボート 水8・氷40、トロッコ最高8、エリトラ丈夫さ432', () => {
    expect(B.vehicles.boatWater).toBe(8);
    expect(B.vehicles.boatIce).toBe(40);
    expect(B.vehicles.cartMax).toBe(8);
    expect(item('elytra')!.armor!.durability).toBe(432);
    expect(item('elytra')!.armor!.glide).toBe(true);
    expect(repairMaterial('elytra')).toBe('yozora_maku');
    for (const k of ['rail', 'rail_ne', 'rail_an', 'gold_rail', 'gold_rail_ew']) expect(block(blockId(k))!.rail, k).toBeTruthy();
    expect(block(blockId('gold_rail'))!.powered).toBe(true);
  });
});
