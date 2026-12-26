import { describe, it, expect } from 'vitest';
import { blockId, block, item } from '../src/core/registry';
import { beaconLevel, compostChance, isGolemT, isWitherT, maceBonus } from '../src/gameplay/extras';
import { stationRecipes, CRAFT_RECIPES, furnaceTick, newFurnace } from '../src/gameplay/crafting';
import { TerrainGenerator } from '../src/world/terrain';
import { NetherGenerator } from '../src/world/nether';
import { planOf, structIn } from '../src/world/villages';
import { ANIMAL_DEFS } from '../src/entity/mobs';
import B from '../src/data/balance.json';

const world = (m: Map<string, number>) => (x: number, y: number, z: number) => m.get(`${x},${y},${z}`) ?? 0;

describe('作業台と道具（88 章）', () => {
  it('T-88-1：コンポストの確率は本家と同じ（種 30%、小麦 65%、パン 85%、ケーキ 100%）。石は入れられない', () => {
    expect(compostChance('wheat_seeds')).toBe(0.3);
    expect(compostChance('wheat')).toBe(0.65);
    expect(compostChance('bread')).toBe(0.85);
    expect(compostChance('cake')).toBe(1);
    expect(compostChance('cobblestone')).toBe(0);
  });
  it('T-88-2：ビーコンの段は 下の正方形の台で決まる', () => {
    const m = new Map<string, number>();
    const iron = blockId('iron_block');
    for (let k = 1; k <= 2; k++) for (let dx = -k; dx <= k; dx++) for (let dz = -k; dz <= k; dz++) m.set(`${dx},${10 - k},${dz}`, iron);
    expect(beaconLevel(world(m), 0, 10, 0)).toBe(2);
    m.delete('2,8,2');
    expect(beaconLevel(world(m), 0, 10, 0)).toBe(1);
  });
  it('T-88-3：石切台と機織り機のレシピは ふつうの作業台には出ない', () => {
    expect(stationRecipes('stonecutter').length).toBeGreaterThan(8);
    expect(stationRecipes('loom').length).toBeGreaterThanOrEqual(15);
    expect(CRAFT_RECIPES.some((r) => r.station)).toBe(false);
    for (const r of [...stationRecipes('stonecutter'), ...stationRecipes('loom')]) for (const k of r.ingredients ?? []) expect(item(k), k).toBeTruthy();
  });
  it('T-88-4：いぶし器は食べ物だけ、溶鉱炉は鉱石だけ。どちらも 2倍の速さ', () => {
    const f = newFurnace(); f.input = { key: 'raw_iron', count: 1 }; f.fuel = { key: 'coal', count: 1 };
    let n = 0; while (!furnaceTick(f, () => 2, (o) => !item(o)?.food) && n < 400) n++;
    expect(n).toBeLessThan(110);
    const g = newFurnace(); g.input = { key: 'raw_iron', count: 1 }; g.fuel = { key: 'coal', count: 1 };
    for (let i = 0; i < 300; i++) furnaceTick(g, () => 2, (o) => !!item(o)?.food);
    expect(g.output.count).toBe(0);
  });
  it('T-88-5：コンクリートパウダーは 水で固まる物を知っている', () => {
    expect(block(blockId('concrete_powder_red'))?.powderOf).toBe('concrete_red');
    expect(block(blockId('concrete_powder_red'))?.gravity).toBe(true);
  });
});

describe('生き物（89 章）', () => {
  it('T-89-1：鉄ブロックの T 字＋カボチャでテツノマモリ、雪ブロック2つでユキボウズ', () => {
    const m = new Map<string, number>(), iron = blockId('iron_block');
    m.set('0,10,0', iron); m.set('0,11,0', iron); m.set('1,11,0', iron); m.set('-1,11,0', iron);
    expect(isGolemT(world(m), 0, 12, 0)?.kind).toBe('tetsu_mamori');
    m.delete('1,11,0');
    expect(isGolemT(world(m), 0, 12, 0)).toBeNull();
    const s = new Map<string, number>([['0,10,0', blockId('snow_block')], ['0,11,0', blockId('snow_block')]]);
    expect(isGolemT(world(s), 0, 12, 0)?.kind).toBe('yuki_bouzu');
  });
  it('T-89-2：ソウルサンドの T 字でミツクビ。体力 300、ネザースターを落とす', () => {
    const ss = blockId('soul_sand'), m = new Map<string, number>([['0,10,0', ss], ['0,11,0', ss], ['0,11,1', ss], ['0,11,-1', ss]]);
    expect(isWitherT(world(m), 0, 11, 0)?.length).toBe(4);
    expect(ANIMAL_DEFS.mitsukubi.hp).toBe(300);
    expect(ANIMAL_DEFS.mitsukubi.drops.some((d) => d.item === 'nether_star')).toBe(true);
  });
  it('T-89-3：本家の数（テツノマモリ 100、アバレギュウ 100、トゲウオ 30、オオトゲウオ 80、カゼマル 30）', () => {
    expect(ANIMAL_DEFS.tetsu_mamori.hp).toBe(100);
    expect(ANIMAL_DEFS.abare_gyu.hp).toBe(100);
    expect(ANIMAL_DEFS.togeuo.hp).toBe(30);
    expect(ANIMAL_DEFS.oo_togeuo.hp).toBe(80);
    expect(ANIMAL_DEFS.kazemaru.hp).toBe(30);
    expect(ANIMAL_DEFS.yobidashi.drops.some((d) => d.item === 'totem_of_undying')).toBe(true);
  });
  it('T-89-4：メイスは落ちた高さで強くなる（本家の式）', () => {
    expect(maceBonus(1)).toBe(4);
    expect(maceBonus(3)).toBe(12);
    expect(maceBonus(8)).toBe(22);
    expect(maceBonus(10)).toBe(24);
  });
});

describe('建物（90 章）', () => {
  const t = new TerrainGenerator('bcd-seed');
  const find = (kind: 'mansion' | 'monument' | 'trial') => { for (let rx = -6; rx <= 6; rx++) for (let rz = -6; rz <= 6; rz++) { const s = structIn(t, kind, rx, rz); if (s) return s; } return null; };
  it('T-90-1：試練の間には スポナー4つと宝物庫2つ', () => {
    const s = find('trial');
    expect(s).toBeTruthy();
    const p = planOf(t, s!);
    expect(p.spawners?.length).toBe(4);
    expect(p.vaults?.length).toBe(2);
    const c = t.generate(Math.floor((s!.x - 6) / 16), Math.floor((s!.z - 6) / 16));
    let n = 0;
    for (let y = 0; y < 128; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (c.get(x, y, z) === blockId('trial_spawner')) n++;
    expect(n).toBeGreaterThan(0);
  });
  it('T-90-2：森の洋館には宝箱、海底神殿には金ブロック8こ', () => {
    const m = find('mansion');
    if (m) expect(planOf(t, m).chests.length).toBe(6);
    const o = find('monument');
    if (o) { let g = 0; for (const b of planOf(t, o).cells.values()) if (b === blockId('gold_block')) g++; expect(g).toBe(8); }
    expect(m || o).toBeTruthy();
  });
  it('T-90-3：ネザーにブタの砦（ブラックストーンと金ブロック）', () => {
    const n = new NetherGenerator('bcd-seed');
    let b = null;
    for (let rx = -4; rx <= 4 && !b; rx++) for (let rz = -4; rz <= 4 && !b; rz++) b = n.bastionIn(rx, rz);
    expect(b).toBeTruthy();
    const c = n.generate(Math.floor(b!.x / 16), Math.floor(b!.z / 16));
    let gold = 0, black = 0;
    for (let y = 0; y < 128; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const id = c.get(x, y, z); if (id === blockId('gold_block')) gold++; if (id === blockId('blackstone') || id === blockId('polished_blackstone_bricks')) black++; }
    expect(gold).toBeGreaterThan(0);
    expect(black).toBeGreaterThan(50);
    expect(B.raid.waves.length).toBe(3);
  });
});
