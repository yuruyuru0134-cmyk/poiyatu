// 40 章：落とし物の拾い方
import { describe, expect, it, vi } from 'vitest';
import { inPickupBox } from '../src/entity/entities';
import { blockId } from '../src/core/registry';

describe('T-97 落とし物の拾える範囲（本家と同じ箱）', () => {
  it('となりの2段の上は取れる。1段下・遠い物・高すぎる物は取れない', () => {
    const p = [10.5, 64, 10.5] as const;
    const at = (x: number, y: number, z: number) => inPickupBox(x, y, z, p[0], p[1], p[2]);
    expect(at(10.5, 64.12, 10.5)).toBe(true); // 足元
    expect(at(11.6, 66.12, 10.5)).toBe(true); // となりの2段の上（本家も取れる）
    expect(at(11.9, 64.12, 10.5)).toBe(true); // 横 1.4
    expect(at(12.5, 64.12, 10.5)).toBe(false); // 2マス先
    expect(at(11.5, 63.12, 10.5)).toBe(false); // 1段下の穴（本家も取れない）
    expect(at(10.5, 67.12, 10.5)).toBe(false); // 3段上
  });
});

describe('T-97 葉っぱ', () => {
  it('落とし物は葉の上に乗る（本家と同じ）', async () => {
    vi.resetModules();
    const { Entities } = await import('../src/entity/entities');
    const LEAVES = blockId('leaves'), STONE = blockId('stone');
    // y 64 が地面（石）、y 68〜70 が葉っぱ
    const world = { get: (_x: number, y: number) => (y === 64 ? STONE : y >= 68 && y <= 70 ? LEAVES : 0) };
    const scene = { add: () => {}, remove: () => {} };
    const ents = new Entities({ scene } as never);
    (ents as unknown as { itemMesh: () => object }).itemMesh = () => ({ position: { set() {} }, rotation: {} });
    ents.dropItem('bone', 1, 0.5, 71.2, 0.5, 0);
    for (let i = 0; i < 200; i++) ents.tick(world as never, 100, 64, 100, () => 0);
    expect(ents.items[0].y).toBeCloseTo(71.12, 1);
  });
});
