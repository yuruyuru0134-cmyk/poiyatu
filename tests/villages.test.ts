import { describe, expect, it } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { planOf, structsNear, structIn, structChestTable } from '../src/world/villages';
import { blockId, item } from '../src/core/registry';
import NPCS from '../src/data/npcs.json';
import { ANIMAL_DEFS } from '../src/entity/mobs';

const gen = new TerrainGenerator('777');
function find(kind: 'village' | 'pyramid' | 'outpost' | 'hut') {
  for (let r = 0; r < 12; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const s = structIn(gen, kind, a, b); if (s) return s; }
  return null;
}

describe('72 村と本家の建物', () => {
  it('T-72-1 場所はシードで決まり、同じ答えになる', () => {
    const v = find('village');
    expect(v).toBeTruthy();
    expect(structsNear(gen, 'village', v!.x, v!.z)[0]).toEqual(v);
    expect(['plains', 'desert', 'snowy', 'taiga']).toContain(v!.style);
  });
  it('T-72-2 村には家（住人の仕事つき）と井戸の水がある', () => {
    const v = find('village')!;
    const p = planOf(gen, v);
    expect(p.houses.length).toBeGreaterThanOrEqual(2);
    for (const h of p.houses) expect(['farmer', 'librarian', 'smith', 'fisher', 'shepherd']).toContain(h.job);
    expect([...p.cells.values()].filter((b) => b === blockId('water')).length).toBeGreaterThan(0);
  });
  it('T-72-3 ピラミッド：宝箱4つ、爆弾9つ（本家と同じ）', () => {
    const s = find('pyramid')!;
    expect(s).toBeTruthy();
    const p = planOf(gen, s);
    expect(p.chests.length).toBe(4);
    expect([...p.cells.values()].filter((b) => b === blockId('bomb')).length).toBe(9);
    const [x, y, z] = p.chests[0].split(',').map(Number);
    expect(structChestTable(gen, x, y, z)).toBe('pyramid_chest');
  });
  it('T-72-4 村人の交換は本家と同じ数（小麦20・紙24・石炭15・糸20 → エメラルド1）', () => {
    const tr = (k: string) => (NPCS as { key: string; trades: { give: { item: string; count: number }[]; get: { item: string; count: number } }[] }[]).find((n) => n.key === k)!.trades;
    expect(tr('mura_noufu')[0].give[0]).toEqual({ item: 'wheat', count: 20 });
    expect(tr('mura_shisho')[0].give[0]).toEqual({ item: 'paper', count: 24 });
    expect(tr('mura_kaji')[0].give[0]).toEqual({ item: 'coal', count: 15 });
    expect(tr('mura_ryoushi')[0].give[0]).toEqual({ item: 'shadow_thread', count: 20 });
    for (const n of NPCS as { trades: { give: { item: string }[]; get: { item: string } }[] }[]) for (const t of n.trades) { for (const g of t.give) expect(item(g.item), g.item).toBeTruthy(); expect(item(t.get.item), t.get.item).toBeTruthy(); }
    expect(ANIMAL_DEFS.bowgan.hp).toBe(24);
  });
});
