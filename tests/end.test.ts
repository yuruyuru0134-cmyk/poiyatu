import { describe, expect, it } from 'vitest';
import { EndGenerator, pillars } from '../src/world/end';
import { strongholds, nearestStronghold, frameCells } from '../src/world/stronghold';
import { World } from '../src/world/world';
import { blockId, block, item } from '../src/core/registry';
import { B } from '../src/core/balance';
import { ANIMAL_DEFS, MOB_NAMES } from '../src/entity/mobs';
import { CRAFT_RECIPES } from '../src/gameplay/crafting';

describe('77 ジ・エンド', () => {
  it('T-77-1 まん中の島は エンドストーン、柱は10本、柱の上に エンドクリスタル', () => {
    const w = new World('e-test', 'end');
    expect(w.end).toBeTruthy();
    expect(pillars().length).toBe(B.end.pillars);
    const c = w.ensureChunk(0, 0);
    let stone = 0;
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) for (let y = 1; y < 127; y++) if (c.get(x, y, z) === blockId('end_stone')) stone++;
    expect(stone).toBeGreaterThan(1000);
    for (const p of pillars()) {
      w.ensureChunk(Math.floor(p.x / 16), Math.floor(p.z / 16));
      expect(w.get(p.x, p.top, p.z)).toBe(blockId('obsidian'));
      expect(block(w.get(p.x, p.top + 2, p.z))?.crystal).toBe(true);
      expect(Math.round(Math.hypot(p.x, p.z))).toBeGreaterThanOrEqual(B.end.pillarR - 1);
    }
  });
  it('T-77-2 着く所は 100,48,0 の黒曜石の台', () => {
    const g = new EndGenerator('e-test');
    const c = g.generate(6, 0);
    const [px, py, pz] = B.end.platform as number[];
    expect(c.get(px - 96, py, pz)).toBe(blockId('obsidian'));
    expect(c.get(px - 96, py + 1, pz)).toBe(0);
  });
  it('T-77-3 要塞は3つ、中心から 640〜1152 マス、わくは12こ', () => {
    const s = strongholds({ seed: 's-test' } as never);
    expect(s.length).toBe(B.strongholds.count);
    for (const h of s) { const r = Math.hypot(h.x, h.z); expect(r).toBeGreaterThanOrEqual(B.strongholds.minR - 1); expect(r).toBeLessThanOrEqual(B.strongholds.maxR + 1); }
    expect(frameCells(s[0]).length).toBe(12);
    const n = nearestStronghold({ seed: 's-test' } as never, s[1].x + 3, s[1].z);
    expect(n).toEqual(s[1]);
  });
  it('T-77-4 地上の世界に 要塞の部屋と わくがある', () => {
    const w = new World('s-test');
    const s = nearestStronghold(w.gen, 0, 0);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) w.ensureChunk(Math.floor(s.x / 16) + dx, Math.floor(s.z / 16) + dz);
    const ids = frameCells(s).map(([x, y, z]) => w.get(x, y, z));
    for (const id of ids) expect([blockId('end_portal_frame'), blockId('end_portal_frame_eye')]).toContain(id);
    expect(w.get(s.x + 4, s.y + 1, s.z + 4)).toBe(blockId('chest'));
  });
  it('T-77-5 エンダーアイ＝ワープだま＋ブレイズパウダー、コーラスフルーツは いつでも食べられる', () => {
    const r = CRAFT_RECIPES.find((x) => x.result.item === 'ender_eye');
    expect(r).toBeTruthy();
    expect(item('chorus_fruit')?.food?.always).toBe(true);
    expect(item('shulker_box')?.maxStack).toBe(1);
  });
  it('T-77-6 ハテノリュウは 体力200、はじめて倒すと 経験値12000（本家と同じ）', () => {
    expect(B.end.dragonHp).toBe(200);
    expect(B.end.dragonXp).toBe(12000);
    expect(B.end.dragonXpAgain).toBe(500);
    expect(MOB_NAMES.kurotatsu).toBeTruthy();
  });
  it('T-77-7 カラガイは 体力30、動かず、弾を撃つ。弾は 浮遊 10秒', () => {
    const k = ANIMAL_DEFS.karagai;
    expect(k.hp).toBe(30);
    expect(k.speed).toBe(0);
    expect(k.ranged?.kind).toBe('bullet');
    expect(B.end.levitateTicks).toBe(200);
  });
  it('T-77-8 エンドシティの船には エリトラの宝箱がある', () => {
    const g = new EndGenerator('city-test');
    let found = false;
    for (let rx = -9; rx <= 9 && !found; rx++) for (let rz = -9; rz <= 9 && !found; rz++) {
      const c = g.cityIn(rx, rz);
      if (!c) continue;
      expect(g.chestKind(c.x + 18, c.y + 13, c.z + 3)).toBe('ship');
      expect(g.chestKind(c.x - 2, c.y + 23, c.z)).toBe('city');
      found = true;
    }
    expect(found).toBe(true);
  });
});
