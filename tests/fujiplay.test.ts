import { describe, it, expect } from 'vitest';
import { STATIONS, OHACHI, STAMPS, SUMMIT, stationNear, isPostBox } from '../src/world/fuji';
import { FUJI } from '../src/world/japan';
import { TerrainGenerator } from '../src/world/terrain';
import { fujiPlan } from '../src/world/villages';
import { blockId } from '../src/core/registry';
import ITEMS from '../src/data/items.json';
import ANIMALS from '../src/data/animals.json';
import NPCS from '../src/data/npcs.json';

const t = new TerrainGenerator('fuji-play');
const plan = fujiPlan(t);

describe('105 富士山の 頂上の 遊び', () => {
  it('T-105-1 山小屋は 5合目〜9合目の 5つ。上に いくほど 高く、頂上に 近い', () => {
    expect(STATIONS.map((s) => s.name)).toEqual(['5合目', '6合目', '7合目', '8合目', '9合目']);
    const hs = STATIONS.map((s) => t.heightAt(s.x, s.z));
    for (let i = 1; i < hs.length; i++) expect(hs[i]).toBeGreaterThan(hs[i - 1]);
    expect(STAMPS).toBe(6);
  });
  it('T-105-2 山小屋の人 5人と 神主さん 1人が 住む', () => {
    expect(plan.houses.filter((h) => h.job === 'koyaban').length).toBe(5);
    expect(plan.houses.filter((h) => h.job === 'kannushi').length).toBe(1);
    for (const k of ['koyaban', 'kannushi']) { expect((ANIMALS as { key: string; npc?: boolean }[]).find((a) => a.key === k)?.npc).toBe(true); expect(NPCS.some((n) => n.key === k)).toBe(true); }
  });
  it('T-105-3 お鉢巡りの 灯籠は 火口の ふちに 8つ（ばらばらの 場所）', () => {
    expect(OHACHI.length).toBe(8);
    expect(new Set(OHACHI.map((o) => o.x + ',' + o.z)).size).toBe(8);
    for (const o of OHACHI) expect(Math.abs(Math.hypot(o.x - FUJI.x, o.z - FUJI.z) - 6)).toBeLessThan(1);
  });
  it('T-105-4 郵便局の 赤い ポストが ある・建物は 世界の 高さに おさまる', () => {
    const [x, y, z] = plan.landmark!;
    expect(plan.cells.get(`${x},${y},${z}`)).toBe(blockId('concrete_red'));
    expect(isPostBox(plan, x, y, z)).toBe(true);
    for (const k of plan.cells.keys()) expect(Number(k.split(',')[1])).toBeLessThanOrEqual(126);
    expect(Math.hypot(SUMMIT.shrine.x - FUJI.x, SUMMIT.shrine.z - FUJI.z)).toBeLessThan(15);
  });
  it('T-105-5 いちばん 近い 山小屋', () => {
    expect(stationNear(STATIONS[2].x + 1, STATIONS[2].z)?.name).toBe('7合目');
    expect(stationNear(FUJI.x + 300, FUJI.z)).toBeNull();
  });
  it('T-105-6 金剛杖は 武器で こわれない（耐久なし）', () => {
    for (const k of ['kongo_zue', 'kongo_zue_full']) {
      const it = (ITEMS as { key: string; weapon?: { damage: number }; tool?: { dur?: number }; dur?: number }[]).find((i) => i.key === k)!;
      expect(it.weapon!.damage).toBeGreaterThan(0);
      expect(it.dur ?? it.tool?.dur).toBeUndefined();
    }
  });
});

import ZUKAN from '../src/data/zukan.json';
import { CATS } from '../src/gameplay/learn';
describe('105 図鑑の 分類', () => {
  it('T-105-7 図鑑の 分類は ぜんぶ タブに ある（三種の神器と 富士山の 品も 図鑑に 出る）', () => {
    for (const e of ZUKAN as { key: string; cat: string }[]) expect(CATS as string[], e.key).toContain(e.cat);
  });
});
