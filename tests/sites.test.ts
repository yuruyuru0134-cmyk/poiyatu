import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { siteIn, sitesNear, siteChestTable, towerPos } from '../src/world/sites';
import { breakTicks } from '../src/gameplay/breaking';
import { blockId, item } from '../src/core/registry';
import { B, CHUNK, SEA } from '../src/core/balance';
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
    for (const k of ['ruin_chest', 'deep_chest', 'mine_chest', 'sea_chest', 'sky_chest'] as const) B.loot[k].forEach((l) => ok(l.item));
    for (const key of ['iseki_compass', 'kussaku_drill', 'sensui_helmet', 'fuyu_boots']) {
      const r = (RECIPES as { result: { item: string }; keys?: Record<string, string> }[]).find((x) => x.result.item === key);
      expect(r, key).toBeTruthy();
      Object.values(r!.keys ?? {}).forEach(ok);
    }
  });
  it('遺跡ごとに敵・おとなしい動物・NPC がそろっている', () => {
    for (const site of ['ruin', 'city', 'mine', 'sea', 'sky']) {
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

describe('T-85 沈んだ神殿・天空の都（仕様書34）', () => {
  it('神殿は深い海の底にあり、中は水。宝箱は表の中身', () => {
    const s = sitesNear(gen, 'sea', 0, 0, 5)[0];
    expect(s).toBeTruthy();
    expect(SEA - s.y).toBeGreaterThanOrEqual(30); // 深海：海面から30マス以上下
    expect(chunkAt(s.x, s.z).get(local(s.x), s.y + 20, local(s.z))).toBe(blockId('water')); // 上は海溝の水
    const c = chunkAt(s.x + 3, s.z + 3);
    expect(c.get(local(s.x + 3), s.y + 1, local(s.z + 3))).toBe(blockId('chest'));
    expect(siteChestTable(gen, s.x + 3, s.y + 1, s.z + 3)).toBe('sea_chest');
    expect(chunkAt(s.x + 2, s.z).get(local(s.x + 2), s.y + 3, local(s.z))).toBe(blockId('water'));
  });
  it('天空の都は高さ96の空中。島の下は空いていて、塔に宝箱とクレリアの塊', () => {
    const s = sitesNear(gen, 'sky', 0, 0, 5)[0];
    expect(s).toBeTruthy();
    expect(s.y).toBe(B.sites.sky.baseY);
    const c = chunkAt(s.x + 1, s.z + 1);
    expect(c.get(local(s.x + 1), s.y + 1, local(s.z + 1))).toBe(blockId('chest'));
    expect(siteChestTable(gen, s.x + 1, s.y + 1, s.z + 1)).toBe('sky_chest');
    const m = chunkAt(s.x, s.z);
    expect(m.get(local(s.x), s.y + B.sites.sky.towerHeight + 1, local(s.z))).toBe(blockId('kureria_block'));
    expect(m.get(local(s.x), s.y - 30, local(s.z))).not.toBe(blockId('cloud_stone'));
    expect(m.get(local(s.x), s.y - 3, local(s.z))).toBe(blockId('cloud_stone'));
  });
});

describe('T-87 遺跡は世界の底・天から30マス以内（依頼主の指示 2026-12-18）', () => {
  const Z = B.sites.zone, S = B.sites;
  it('数値：地下の遺跡は高さ30以下、空の遺跡は高さ97以上・127以下', () => {
    expect(S.city.floorY - S.city.shell).toBeGreaterThanOrEqual(1);
    expect(S.city.floorY + S.city.shell + S.city.domeHeight).toBeLessThanOrEqual(Z.bottom);
    expect(S.sea.floorY + 9).toBeLessThanOrEqual(Z.bottom);
    expect(S.mine.floorY + 5).toBeLessThanOrEqual(Z.bottom);
    expect(S.sky.baseY + S.sky.towerHeight + 1).toBeLessThanOrEqual(127);
  });
  it('実際の天空の都：島のいちばん下も高さ97以上', () => {
    const s = sitesNear(gen, 'sky', 0, 0, 5)[0];
    let lowest = 999, highest = 0;
    const cloud = blockId('cloud_stone'), kb = blockId('kureria_block');
    const cache = new Map<string, ReturnType<typeof chunkAt>>();
    const get = (x: number, z: number) => { const k = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK); let c = cache.get(k); if (!c) { c = chunkAt(x, z); cache.set(k, c); } return c; };
    for (let dx = -42; dx <= 42; dx += 1) for (let dz = -42; dz <= 42; dz += 1) {
      const c = get(s.x + dx, s.z + dz);
      for (let y = 60; y < 128; y++) { const id = c.get(local(s.x + dx), y, local(s.z + dz)); if (id === cloud) lowest = Math.min(lowest, y); if (id === kb) highest = Math.max(highest, y); }
    }
    expect(lowest).toBeGreaterThanOrEqual(Z.top);
    expect(highest).toBeLessThanOrEqual(127);
  });
});

describe('T-91 遺跡のモチーフ（仕様書37）', () => {
  const cache = new Map<string, ReturnType<typeof chunkAt>>();
  const at = (x: number, y: number, z: number) => { const k = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK); let c = cache.get(k); if (!c) { c = chunkAt(x, z); cache.set(k, c); } return c.get(local(x), y, local(z)); };
  it('風化の神殿：岩戸でふさがれたほら穴の中に太陽の石', () => {
    const r = sitesNear(gen, 'ruin', 0, 0, 4)[0];
    expect(at(r.x, r.y + 1, r.z + 9)).toBe(blockId('cobblestone'));
    expect(at(r.x, r.y + 1, r.z + 12)).toBe(blockId('hikari_ishi'));
    expect(at(r.x, r.y + 2, r.z + 11)).toBe(0);
  });
  it('沈んだ神殿：陸の輪とオリハルコンの柱', () => {
    const s = sitesNear(gen, 'sea', 0, 0, 5)[0];
    expect(at(s.x, s.y + 4, s.z)).toBe(blockId('orichalcum_ore'));
    expect(at(s.x + 8, s.y + 1, s.z + 2)).toBe(blockId('sea_brick'));
    expect(at(s.x + 10, s.y + 1, s.z + 0)).toBe(blockId('water')); // 水路の切れ目
  });
  it('ふかやみの都：地底の海と巨大キノコ', () => {
    const c = sitesNear(gen, 'city', 0, 0, 4)[0];
    expect(at(c.x + 20, c.y, c.z + 20)).toBe(blockId('water'));
    expect(at(c.x + 9, c.y + 3, c.z + 9)).toBe(blockId('kinoko_stem'));
  });
  it('古代の坑道：小さなベッドが7つ', () => {
    const m = sitesNear(gen, 'mine', 0, 0, 4)[0];
    let beds = 0;
    for (let dx = -4; dx <= 4; dx++) if (at(m.x + dx, m.y + 1, m.z - 2) === blockId('straw_bed')) beds++;
    expect(beds).toBe(7);
  });
  it('天空の都の下：クレーターとダームの塔（高さ100まで、らせん階段）', () => {
    const s = sitesNear(gen, 'sky', 0, 0, 5)[0];
    const tp = towerPos(s), top = B.motif.towerTop, tb = blockId('tower_brick');
    expect(at(tp.x + 4, top, tp.z)).toBe(tb);
    expect(at(tp.x + 2, top + 1, tp.z)).toBe(blockId('chest'));
    expect(siteChestTable(gen, tp.x + 2, top + 1, tp.z)).toBe('tower_chest');
    // らせん階段：どの高さにも段がある（中の輪のどこかに塔のレンガ）
    const base = gen.heightAt(tp.x, tp.z);
    for (let y = base + 2; y < top; y += 3) {
      let found = false;
      for (let dx = -3; dx <= 3 && !found; dx++) for (let dz = -3; dz <= 3 && !found; dz++) { const r = Math.hypot(dx, dz); if (r > 1.6 && r < 3.5 && at(tp.x + dx, y, tp.z + dz) === tb) found = true; }
      expect(found, `y=${y}`).toBe(true);
    }
    // クレーター：真下は元の地面より低い（陸の上のとき）
    const h0 = gen.heightAt(s.x, s.z);
    if (h0 > SEA + 2) expect(at(s.x, h0, s.z)).toBe(0);
  });
});

describe('T-92 図鑑「おはなし」', () => {
  it('5つの話に3段階の文と出どころ', async () => {
    const { ZUKAN_ENTRIES } = await import('../src/gameplay/learn');
    const st = ZUKAN_ENTRIES.filter((z) => z.cat === 'story');
    expect(st.map((z) => z.key).sort()).toEqual(['story:atlantis', 'story:iwato', 'story:snowwhite', 'story:verne', 'story:ys']);
    for (const z of st) { expect(z.legend).toBeTruthy(); for (const l of ['easy', 'normal', 'detail'] as const) expect(z.text[l].length).toBeGreaterThan(20); }
  });
});
