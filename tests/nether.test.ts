import { describe, expect, it } from 'vitest';
import { NetherGenerator } from '../src/world/nether';
import { World } from '../src/world/world';
import { blockId, block } from '../src/core/registry';
import { B } from '../src/core/balance';
import { ANIMAL_DEFS } from '../src/entity/mobs';

describe('75 ネザー', () => {
  it('T-75-1 上と下は岩盤、高さ31より下の空きは溶岩、ネザーラックがある', () => {
    const g = new NetherGenerator('n-test');
    const c = g.generate(0, 0);
    expect(c.get(3, 0, 3)).toBe(blockId('bedrock'));
    expect(c.get(3, 127, 3)).toBe(blockId('bedrock'));
    let lava = 0, rack = 0, air31 = 0;
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) for (let y = 5; y < 120; y++) {
      const id = c.get(x, y, z);
      if (id === blockId('lava')) { lava++; expect(y).toBeLessThanOrEqual(B.nether.lavaSea); }
      if (id === blockId('netherrack')) rack++;
      if (id === 0 && y <= B.nether.lavaSea) air31++;
    }
    expect(rack).toBeGreaterThan(5000);
    expect(air31).toBe(0);
  });
  it('T-75-2 ネザーの世界は 別の保存の名前（N|）で、地上の8マスが1マス', () => {
    const w = new World('n-test', 'nether');
    expect(w.nether).toBeTruthy();
    expect(B.nether.scale).toBe(8);
    expect(B.nether.portalTicks).toBe(80);
  });
  it('T-75-3 砦は 区画ごとに決まり、まん中の部屋にネザーウォート', () => {
    const g = new NetherGenerator('n-test');
    let f = null;
    for (let a = -4; a <= 4 && !f; a++) for (let b = -4; b <= 4 && !f; b++) f = g.fortressIn(a, b);
    expect(f).toBeTruthy();
    expect(g.inFortress(f!.x + 10, f!.y + 1, f!.z)).toBe(true);
    expect(block(blockId('nether_wart_3'))!.wart).toBe(3);
  });
  it('T-75-4 ネザーの敵は本家と同じ体力（ガスト10・ゾンビピグリン20・ピグリン16・ブレイズ20・ウィザースケルトン20）', () => {
    const D = ANIMAL_DEFS;
    expect([D.nakikurage.hp, D.zombie_inoshishi.hp, D.inoshishi.hp, D.hinokosei.hp, D.kurohone.hp]).toEqual([10, 20, 16, 20, 20]);
    expect(D.hinokosei.fireproof && D.kurohone.fortress).toBe(true);
  });
});
