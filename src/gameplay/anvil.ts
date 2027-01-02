// 金床と砥石（70 章）。数値は本家と同じ（R-165）
import { B } from '../core/balance';
import { item } from '../core/registry';
import { ENCHANT_DEFS, type EnchantKey } from './enchant';
import type { Slot } from './inventory';
import { RECIPES, needs } from './crafting';

type Ench = Partial<Record<string, number>>;

/** 道具・防具を直す材料。本家と同じく 作るのに使った材料（木は板、石は丸石） */
export function repairMaterial(key: string): string | null {
  const it = item(key);
  if (!it?.tool && !it?.armor) return null;
  if (key === 'elytra') return 'yozora_maku'; // 本家と同じく ファントムの膜で直す
  const pre = key.split('_')[0];
  const map: Record<string, string> = { wooden: 'planks', stone: 'cobblestone', iron: 'iron_ingot', gold: 'gold_ingot', diamond: 'diamond', leather: 'leather', chain: 'iron_ingot', mithril: 'mithril_ingot', orichalcum: 'orichalcum_ingot', hihiirokane: 'hihiirokane_ingot', kureria: 'kureria', bronze: 'bronze_ingot', plate: 'iron_ingot', netherite: 'netherite_ingot', star: 'star_shard' };
  if (map[pre]) return map[pre];
  // 110 章：名前で 決まらない 物は、作り方で いちばん 多く 使う 材料（道具・防具そのものと 棒・糸は のぞく）
  const r = RECIPES.find((x) => x.result.item === key && x.type !== 'smelt');
  if (r) {
    let best: string | null = null, bn = 0;
    for (const [k, n] of needs(r)) { if (k === 'stick' || k === 'string' || k.startsWith('#') || item(k)?.tool || item(k)?.armor) continue; if (n > bn) { bn = n; best = k; } }
    if (best && item(best)) return best;
  }
  // 作り方が ない 防具（もらい物・宝）は 鉄インゴットで 直せる
  return it.armor ? 'iron_ingot' : null;
}

/** 最大の丈夫さ */
export function maxDur(key: string): number {
  const it = item(key);
  return it?.tool?.durability ?? it?.armor?.durability ?? 0;
}

/** 強化を合わせる（本家と同じ）：同じ段階なら +1（上限まで）、ちがえば 高い方。いっしょに付けられない物は付けない */
export function mergeEnchants(a: Ench | undefined, b: Ench | undefined): Ench {
  const out: Ench = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) {
    if (!v) continue;
    const def = ENCHANT_DEFS.find((d) => d.key === k);
    if (!def) continue;
    if (def.conflicts?.some((c) => (out[c] ?? 0) > 0)) continue;
    const now = out[k] ?? 0;
    out[k] = now === v ? Math.min(def.max, v + 1) : Math.max(now, v);
  }
  return out;
}

/** 強化の段階の合計 */
export const rankSum = (e: Ench | undefined) => Object.values(e ?? {}).reduce((n: number, v) => n + (v ?? 0), 0);

/** 金床で2つを合わせる：残り＋残り＋最大の12%（最大まで）。かかるレベル＝2＋右の強化の段階の合計 */
export function anvilCombine(a: Slot, b: Slot): { result: Slot; levels: number } | null {
  if (a.key !== b.key) return null;
  const max = maxDur(a.key);
  if (!max) return null;
  const da = a.dur ?? max, db = b.dur ?? max;
  const dur = Math.min(max, da + db + Math.floor(max * B.anvil.combineBonus));
  const ench = mergeEnchants(a.ench, b.ench);
  const levels = 2 + rankSum(b.ench);
  const result: Slot = { key: a.key, count: 1, dur };
  if (rankSum(ench)) result.ench = ench;
  return { result, levels };
}

/** 金床で材料で直す：材料1つで最大の25%。かかるレベル＝使った材料の数。使う材料の数も返す */
export function anvilRepair(a: Slot, have: number): { dur: number; used: number; levels: number } | null {
  const max = maxDur(a.key);
  const cur = a.dur ?? max;
  if (!max || cur >= max || have <= 0) return null;
  const per = Math.floor(max * B.anvil.materialRepair);
  const used = Math.min(have, Math.ceil((max - cur) / per));
  return { dur: Math.min(max, cur + per * used), used, levels: used };
}

/** 砥石で2つを合わせる：残り＋残り＋最大の5%。強化は消える */
export function grindCombine(a: Slot, b: Slot): Slot | null {
  if (a.key !== b.key) return null;
  const max = maxDur(a.key);
  if (!max) return null;
  return { key: a.key, count: 1, dur: Math.min(max, (a.dur ?? max) + (b.dur ?? max) + Math.floor(max * B.grindstone.combineBonus)) };
}

/** 砥石で強化を外す：もどる経験値 */
export function grindXp(s: Slot): number {
  return rankSum(s.ench) * B.grindstone.xpPerRank;
}
export type { EnchantKey };
