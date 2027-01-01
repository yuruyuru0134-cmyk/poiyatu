import { describe, it, expect } from 'vitest';
import { MOON, STATION, TREASURES, RINGS, RING_R, spaceSites, spaceSitesIn, treasureAt, treasureChest, reservedRegion } from '../src/world/spaceSites';
import { SpaceGenerator } from '../src/world/space';
import { B, CHUNK } from '../src/core/balance';
import { blockId } from '../src/core/registry';
import { nearestRock } from '../src/gameplay/spaceGravity';
import ITEMS from '../src/data/items.json';
import NPCS from '../src/data/npcs.json';

const g = new SpaceGenerator('space-events');
const R = B.space.region;
const rocksAround = (x: number, z: number) => { const out = []; for (let rx = Math.floor(x / R) - 1; rx <= Math.floor(x / R) + 1; rx++) for (let rz = Math.floor(z / R) - 1; rz <= Math.floor(z / R) + 1; rz++) out.push(...g.rocksIn(rx, rz)); return out; };

describe('107 宇宙の イベント', () => {
  it('T-107-1 竹取物語の 5つの 宝の 星。宝箱が あり、光の 柱が 立つ', () => {
    expect(TREASURES.map((t) => t.key)).toEqual(['hotoke_hachi', 'horai_eda', 'hinezumi_kawa', 'ryu_tama', 'tsubame_kai']);
    const cells = spaceSites().cells;
    for (const t of TREASURES) {
      const [x, y, z] = treasureChest(t);
      expect(cells.get(`${x},${y},${z}`)).toBe(blockId('chest'));
      expect(treasureAt(x, y, z)?.key).toBe(t.key);
      expect(g.chestAt(x, y, z)).toBe(false); // ふつうの 宇宙船の 宝箱とは べつ
      expect((ITEMS as { key: string }[]).some((i) => i.key === t.key)).toBe(true);
    }
  });
  it('T-107-2 月・ステーション・宝の星は 衛星（重さが とどく）', () => {
    for (const r of [MOON, STATION, ...TREASURES]) {
      const found = nearestRock(rocksAround(r.x, r.z), r.x + 0.5, r.y + r.r, r.z + 0.5, B.space.field);
      expect(found && found.x === r.x && found.z === r.z).toBe(true);
    }
  });
  it('T-107-3 とくべつな 場所の 区画には 自然の 島を 置かない', () => {
    for (const r of [MOON, STATION, ...TREASURES]) {
      const rx = Math.floor(r.x / R), rz = Math.floor(r.z / R);
      expect(reservedRegion(rx, rz)).toBe(true);
      expect(g.rocksIn(rx, rz).every((k) => 'kind' in k)).toBe(true);
    }
  });
  it('T-107-4 星の リング 8つ。同じ 間かくで 並び、まん中は 空いている', () => {
    expect(RINGS.length).toBe(8);
    for (let i = 1; i < RINGS.length; i++) expect(RINGS[i].z - RINGS[i - 1].z).toBe(B.space.sites.rings.gap);
    const cells = spaceSites().cells;
    for (const r of RINGS) { expect(cells.get(`${r.x},${r.y},${r.z}`)).toBeUndefined(); expect(RING_R).toBeGreaterThanOrEqual(3); }
  });
  it('T-107-5 住む人：かぐや姫・月の うさぎ 2匹・宇宙飛行士。交換は 星のかけら', () => {
    const jobs = spaceSites().houses.map((h) => h.job).sort();
    expect(jobs).toEqual(['kaguyahime', 'tsuki_usagi', 'tsuki_usagi', 'uchu_hikoushi']);
    const astro = NPCS.find((n) => n.key === 'uchu_hikoushi')!;
    expect(astro.trades.length).toBeGreaterThan(0);
  });
  it('T-107-6 建物は チャンクに 入る（月の都の 金の 屋根が 作られる）', () => {
    const cx = Math.floor(MOON.x / CHUNK), cz = Math.floor(MOON.z / CHUNK);
    const c = g.generate(cx, cz);
    const list = spaceSitesIn(cx, cz);
    expect(list.length).toBeGreaterThan(0);
    const gold = list.find((q) => q[3] === blockId('gold_block'))!;
    expect(c.get(gold[0] - cx * CHUNK, gold[1], gold[2] - cz * CHUNK)).toBe(blockId('gold_block'));
  });
});
