import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { breakTicks, canHarvest } from '../src/gameplay/breaking';
import { block, blockId, item } from '../src/core/registry';
import { B, CHUNK, HEIGHT } from '../src/core/balance';
import { ZUKAN_ENTRIES, QUIZ_ITEMS, LEVELS, entryForItem, pickQuiz, pickGameQuiz, firstSentence } from '../src/gameplay/learn';
import ANIMALS from '../src/data/animals.json';
import RECIPES from '../src/data/recipes.json';

describe('T-81 新しい鉱石のでき方（仕様書32）', () => {
  const gen = new TerrainGenerator('ore-test');
  const count = new Map<string, number[]>();
  for (let cx = 0; cx < 10; cx++) for (let cz = 0; cz < 10; cz++) {
    const c = gen.generate(cx, cz);
    for (let i = 0; i < c.blocks.length; i++) {
      const k = block(c.blocks[i])?.key;
      if (!k || !k.endsWith('_ore')) continue;
      const y = Math.floor(i / (CHUNK * CHUNK));
      (count.get(k) ?? count.set(k, []).get(k)!).push(y);
    }
  }
  it('スズ・亜鉛・石英・ダイヤ・クレリアが、決まった高さにだけできる', () => {
    const O = B.ores as unknown as Record<string, { minY: number; maxY: number }>;
    for (const [k, o] of [['tin_ore', O.tin], ['zinc_ore', O.zinc], ['quartz_ore', O.quartz], ['diamond_ore', O.diamond], ['kureria_ore', O.kureria]] as const) {
      const ys = count.get(k) ?? [];
      expect(ys.length, k).toBeGreaterThan(0);
      for (const y of ys) { expect(y).toBeGreaterThanOrEqual(o.minY); expect(y).toBeLessThanOrEqual(o.maxY); }
    }
  });
  it('ダイヤはスズより ずっとめずらしい', () => expect((count.get('diamond_ore') ?? []).length * 5).toBeLessThan((count.get('tin_ore') ?? []).length));
  it('同じシードなら同じ', () => {
    const a = new TerrainGenerator('ore-test').generate(3, 4).blocks, b = gen.generate(3, 4).blocks;
    expect(a.every((v, i) => v === b[i])).toBe(true);
    expect(HEIGHT).toBeGreaterThan(0);
  });
});

describe('T-82 道具の強さの順', () => {
  const ore = (k: string) => block(blockId(k))!;
  it('ヒヒイロカネは鉄・ダイヤでは取れず、伝説のツルハシで取れる', () => {
    expect(canHarvest(ore('hihiirokane_ore'), item('iron_pickaxe'))).toBe(false);
    expect(canHarvest(ore('hihiirokane_ore'), item('diamond_pickaxe'))).toBe(false);
    expect(canHarvest(ore('hihiirokane_ore'), item('mithril_pickaxe'))).toBe(true);
  });
  it('ダイヤは鉄のツルハシから、オリハルコンはダイヤから', () => {
    expect(canHarvest(ore('diamond_ore'), item('stone_pickaxe'))).toBe(false);
    expect(canHarvest(ore('diamond_ore'), item('iron_pickaxe'))).toBe(true);
    expect(canHarvest(ore('orichalcum_ore'), item('iron_pickaxe'))).toBe(false);
    expect(canHarvest(ore('orichalcum_ore'), item('diamond_pickaxe'))).toBe(true);
  });
  it('速い順：ヒヒイロカネ ＞ オリハルコン ＞ ダイヤ ＞ 鉄', () => {
    const s = blockId('stone');
    expect(breakTicks(s, 'hihiirokane_pickaxe')).toBeLessThanOrEqual(breakTicks(s, 'orichalcum_pickaxe'));
    expect(breakTicks(s, 'orichalcum_pickaxe')).toBeLessThanOrEqual(breakTicks(s, 'diamond_pickaxe'));
    expect(breakTicks(s, 'diamond_pickaxe')).toBeLessThan(breakTicks(s, 'iron_pickaxe'));
  });
});

describe('T-83 図鑑・クイズ・実験のデータ', () => {
  it('全部の項目に3段階の文があり、伝説には出どころが書いてある', () => {
    for (const z of ZUKAN_ENTRIES) {
      for (const l of LEVELS) expect(z.text[l].length, `${z.key} ${l}`).toBeGreaterThan(5);
      if (z.cat === 'legend') expect(z.legend, z.key).toBeTruthy();
      for (const i of z.items) expect(item(i), `${z.key} の ${i}`).toBeTruthy();
    }
  });
  it('新しい鉱石は全部、図鑑にのる', () => {
    for (const k of ['diamond', 'quartz', 'raw_tin', 'raw_zinc', 'raw_mithril', 'kureria', 'raw_orichalcum', 'raw_hihiirokane', 'bronze_ingot', 'brass_ingot', 'steel_ingot']) expect(entryForItem(k), k).toBeTruthy();
  });
  it('NPC 以外の生き物は全部、図鑑にのる', () => {
    for (const a of ANIMALS as { key: string; npc?: boolean }[]) if (!a.npc) expect(ZUKAN_ENTRIES.some((z) => z.key === a.key), a.key).toBe(true);
  });
  it('実験の作り方には、図鑑の説明がある', () => {
    const labs = (RECIPES as { learn?: string }[]).filter((r) => r.learn);
    expect(labs.length).toBeGreaterThanOrEqual(5);
    for (const r of labs) expect(ZUKAN_ENTRIES.some((z) => z.key === 'chem:' + r.learn), r.learn).toBe(true);
  });
  it('クイズは各段階 12問以上、答えは選択肢の中、まだ解いていない問題から出る', () => {
    for (const l of LEVELS) expect(QUIZ_ITEMS.filter((q) => q.level === l).length).toBeGreaterThanOrEqual(12);
    for (const q of QUIZ_ITEMS) { expect(q.choices.length).toBe(3); expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(3); }
    const easy = QUIZ_ITEMS.filter((q) => q.level === 'easy');
    const solved = new Set(easy.slice(1).map((q) => q.id));
    expect(pickGameQuiz('easy', solved, () => 0.5)?.id).toBe(easy[0].id);
  });
  it('豆知識は最初の1文', () => expect(firstSentence('あいう。えお。')).toBe('あいう。'));
});
