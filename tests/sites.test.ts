import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { siteIn, sitesNear, siteChestTable } from '../src/world/sites';
import { breakTicks } from '../src/gameplay/breaking';
import { blockId, item } from '../src/core/registry';
import { B, CHUNK } from '../src/core/balance';
import ANIMALS from '../src/data/animals.json';
import NPCS from '../src/data/npcs.json';
import RECIPES from '../src/data/recipes.json';

const gen = new TerrainGenerator('poi-sites');
const chunkAt = (x: number, z: number) => gen.generate(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
const local = (v: number) => ((v % CHUNK) + CHUNK) % CHUNK;

describe('T-78 遺跡の場所（仕様書31）', () => {
  it('同じシードなら同じ場所、区画ごとに最大1つ', () => {
    const other = new TerrainGenerator('poi-sites');
    for (let rx = -2; rx <= 2; rx++) for (let rz = -2; rz <= 2; rz++) {
      expect(siteIn(other, 'ruin', rx, rz)).toEqual(siteIn(gen, 'ruin', rx, rz));
      const s = siteIn(gen, 'city', rx, rz);
      if (s) { expect(Math.floor(s.x / B.sites.city.region)).toBe(rx); expect(Math.floor(s.z / B.sites.city.region)).toBe(rz); }
    }
  });
  it('地上の遺跡：床・祠の宝箱・ひかり石が書き込まれる', () => {
    const r = sitesNear(gen, 'ruin', 0, 0, 4)[0];
    expect(r).toBeTruthy();
    const c = chunkAt(r.x + 2, r.z + 2);
    expect(c.get(local(r.x + 2), r.y + 1, local(r.z + 2))).toBe(blockId('chest'));
    expect(siteChestTable(gen, r.x + 2, r.y + 1, r.z + 2)).toBe('ruin_chest');
    const f = chunkAt(r.x + 6, r.z + 6).get(local(r.x + 6), r.y, local(r.z + 6));
    expect([blockId('ruin_brick'), blockId('mossy_ruin_brick'), blockId('grass')]).toContain(f);
  });
  it('地底都市：真ん中は空洞、床は深層レンガ、外は古代の岩盤', () => {
    const s = sitesNear(gen, 'city', 0, 0, 4)[0];
    expect(s).toBeTruthy();
    const C = B.sites.city;
    const c = chunkAt(s.x + 4, s.z);
    expect(c.get(local(s.x + 4), s.y + 5, local(s.z))).toBe(0);
    expect(c.get(local(s.x + 4), s.y, local(s.z))).toBe(blockId('deep_brick'));
    expect(c.get(local(s.x + 4), s.y - 1, local(s.z))).toBe(blockId('ancient_rock'));
    const e = chunkAt(s.x + C.radius, s.z);
    expect(e.get(local(s.x + C.radius), s.y + 3, local(s.z))).toBe(blockId('ancient_rock'));
  });
});

describe('T-79 古代の岩盤とドリル', () => {
  const rock = blockId('ancient_rock');
  it('ふつうのツルハシ・手では壊れない', () => {
    expect(breakTicks(rock, 'iron_pickaxe')).toBe(Infinity);
    expect(breakTicks(rock, null)).toBe(Infinity);
  });
  it('掘削ドリルなら壊せる', () => expect(breakTicks(rock, 'kussaku_drill')).toBeLessThan(200));
  it('ドリルは石もふつうに掘れる', () => expect(breakTicks(blockId('stone'), 'kussaku_drill')).toBeLessThanOrEqual(breakTicks(blockId('stone'), 'iron_pickaxe')));
});

describe('T-80 データのつながり', () => {
  const ok = (k: string) => expect(item(k), k).toBeTruthy();
  it('交換・宝箱・作り方が存在する物を指している', () => {
    for (const n of NPCS) { expect(n.lines.length).toBeGreaterThan(0); for (const t of n.trades) { t.give.forEach((g) => ok(g.item)); ok(t.get.item); } }
    for (const k of ['ruin_chest', 'deep_chest', 'mine_chest'] as const) B.loot[k].forEach((l) => ok(l.item));
    for (const key of ['iseki_compass', 'kussaku_drill']) {
      const r = (RECIPES as { result: { item: string }; keys?: Record<string, string> }[]).find((x) => x.result.item === key);
      expect(r, key).toBeTruthy();
      Object.values(r!.keys ?? {}).forEach(ok);
    }
  });
  it('遺跡ごとに敵・おとなしい動物・NPC がそろっている', () => {
    for (const site of ['ruin', 'city', 'mine']) {
      const list = (ANIMALS as { site?: string; hostile?: unknown; npc?: boolean; key: string }[]).filter((a) => a.site === site);
      expect(list.some((a) => a.hostile)).toBe(true);
      expect(list.some((a) => a.npc)).toBe(true);
      expect(list.some((a) => !a.hostile && !a.npc)).toBe(true);
      for (const a of list.filter((x) => x.npc)) expect(NPCS.some((n) => n.key === a.key)).toBe(true);
    }
  });
});

describe('T-84 古代の坑道（仕様書33）', () => {
  it('高さ2〜12の中だけ。交差点は空いていて天井にひかり石。宝箱は表の中身', () => {
    const s = sitesNear(gen, 'mine', 0, 0, 4)[0];
    expect(s).toBeTruthy();
    expect(s.y).toBe(B.sites.mine.floorY);
    const c = chunkAt(s.x, s.z);
    expect(c.get(local(s.x), s.y + 1, local(s.z))).toBe(0);
    expect(c.get(local(s.x), s.y + 3, local(s.z))).toBe(0);
    const top = c.get(local(s.x), s.y + 4, local(s.z)), top5 = c.get(local(s.x), s.y + 5, local(s.z));
    expect([top, top5]).toContain(blockId('hikari_ishi'));
    let chests = 0;
    const g = B.sites.mine.grid;
    for (let ci = -3; ci <= 3; ci++) for (let cj = -3; cj <= 3; cj++) {
      const x = s.x + ci * g + 2, z = s.z + cj * g + 2;
      if (Math.hypot(x - s.x, z - s.z) > B.sites.mine.radius) continue;
      const id = chunkAt(x, z).get(local(x), s.y + 1, local(z));
      if (id === blockId('chest')) { chests++; expect(siteChestTable(gen, x, s.y + 1, z)).toBe('mine_chest'); }
    }
    expect(chests).toBeGreaterThan(0);
    expect(s.y + 5).toBeLessThanOrEqual(12);
  });
});
