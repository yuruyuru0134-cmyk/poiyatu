// 39 章：はしご
import { describe, expect, it } from 'vitest';
import { Player } from '../src/entity/player';
import type { World } from '../src/world/world';
import { B } from '../src/core/balance';
import { AIR, block, blockId, isClimbable, isSolid } from '../src/core/registry';
import { CRAFT_RECIPES } from '../src/gameplay/crafting';
import { ladderPlacement } from '../src/gameplay/ladder';

const L = blockId('ladder_n');
// x=0,z=0 の柱の y 50〜60 がはしご。そのほかは空気
const world = { get: (x: number, y: number, z: number) => (x === 0 && z === 0 && y >= 50 && y <= 60 ? L : AIR) } as unknown as World;
const inp = { forward: 0, strafe: 0, jump: false, sneak: false, sprint: false };

describe('T-96 はしご', () => {
  it('棒7本で3つ。4つの向きがあり、通りぬけられて、こわすとはしご1つ', () => {
    const r = CRAFT_RECIPES.find((x) => x.result.item === 'ladder')!;
    expect(r.result.count).toBe(3);
    expect(r.pattern!.join('').split('').filter((c) => c === 'S').length).toBe(7);
    for (const k of ['ladder_n', 'ladder_s', 'ladder_e', 'ladder_w']) {
      const id = blockId(k);
      expect(isClimbable(id)).toBe(true);
      expect(isSolid(id)).toBe(false);
      expect(block(id)!.drops).toEqual([{ item: 'ladder', count: 1 }]);
    }
  });

  it('横の面をタップ：そのかべ側にはりつく', () => {
    const solid = () => true;
    expect(ladderPlacement(solid, { x: 5, y: 10, z: 5, nx: 0, ny: 0, nz: 1 }, 0)).toEqual({ x: 5, y: 10, z: 6, key: 'ladder_n' });
    expect(ladderPlacement(solid, { x: 5, y: 10, z: 5, nx: 0, ny: 0, nz: -1 }, 0)!.key).toBe('ladder_s');
    expect(ladderPlacement(solid, { x: 5, y: 10, z: 5, nx: 1, ny: 0, nz: 0 }, 0)!.key).toBe('ladder_w');
    expect(ladderPlacement(solid, { x: 5, y: 10, z: 5, nx: -1, ny: 0, nz: 0 }, 0)!.key).toBe('ladder_e');
  });

  it('縦穴の床をタップ：向いている方のかべ。かべが無ければ置けない', () => {
    // (0,y,0) の縦穴。まわりは全部かべ。yaw=0 は北（-z）向き
    const shaft = (x: number, _y: number, z: number) => !(x === 0 && z === 0);
    expect(ladderPlacement(shaft, { x: 0, y: 9, z: 0, nx: 0, ny: 1, nz: 0 }, 0)).toEqual({ x: 0, y: 10, z: 0, key: 'ladder_n' });
    expect(ladderPlacement(shaft, { x: 0, y: 9, z: 0, nx: 0, ny: 1, nz: 0 }, -Math.PI / 2)!.key).toBe('ladder_e');
    // 北のかべだけ無い → 別のかべ
    const noNorth = (x: number, y: number, z: number) => shaft(x, y, z) && !(x === 0 && z === -1);
    expect(ladderPlacement(noNorth, { x: 0, y: 9, z: 0, nx: 0, ny: 1, nz: 0 }, 0)!.key).not.toBe('ladder_n');
    expect(ladderPlacement(() => false, { x: 0, y: 9, z: 0, nx: 0, ny: 1, nz: 0 }, 0)).toBeNull();
  });

  it('上る・止まる・ゆっくり下りる。落下の高さはためない', () => {
    const p = new Player();
    p.x = 0.5; p.z = 0.5; p.y = 52; p.vy = 0;
    p.update(world, { ...inp, jump: true }, 0.05);
    expect(p.onLadder).toBe(true);
    expect(p.vy).toBeCloseTo(B.ladder.climbSpeed);
    p.update(world, { ...inp, forward: 1 }, 0.05);
    expect(p.vy).toBeCloseTo(B.ladder.climbSpeed);
    const y0 = p.y;
    for (let i = 0; i < 10; i++) p.update(world, { ...inp, sneak: true }, 0.05);
    expect(p.y).toBeCloseTo(y0);
    for (let i = 0; i < 15; i++) p.update(world, inp, 0.05);
    expect(p.vy).toBeGreaterThanOrEqual(-B.ladder.slideSpeed - 1e-6);
    expect(p.fallDistance).toBe(0);
    expect(p.y).toBeLessThan(y0);
  });

  it('はしごの外では、ふつうに落ちる', () => {
    const p = new Player();
    p.x = 3.5; p.z = 3.5; p.y = 52; p.vy = 0;
    for (let i = 0; i < 20; i++) p.update(world, inp, 0.05);
    expect(p.onLadder).toBe(false);
    expect(p.vy).toBeLessThan(-B.ladder.slideSpeed);
  });
});
