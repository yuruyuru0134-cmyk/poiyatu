// 強化（27 の 2章）：レベルと青晶石を払って、道具・武器・防具を強くする
import B from '../data/balance.json';
import ENCHANTS from '../data/enchants.json';
import { item } from '../core/registry';
import type { Slot } from './inventory';

export type EnchantKey = 'dig' | 'keep' | 'sharp' | 'guard' | 'power';
export interface EnchantDef { key: EnchantKey; name: string; max: number; types: string[] }
export const ENCHANT_DEFS = ENCHANTS as EnchantDef[];
const E = B.enchant;

/** 段階の書き方（I・II・III） */
export const ROMAN = ['', 'I', 'II', 'III'];

/** その物の「種類」：道具の種類、または armor */
function kindOf(key: string): string | null {
  const d = item(key);
  if (!d) return null;
  if (d.armor) return 'armor';
  return d.tool?.type && d.tool.type !== 'none' ? d.tool.type : null;
}

/** この物に付けられる強化の一覧 */
export function applicable(key: string): EnchantDef[] {
  const k = kindOf(key);
  return k ? ENCHANT_DEFS.filter((e) => e.types.includes(k)) : [];
}

export const rankOf = (s: Slot | undefined, e: EnchantKey): number => s?.ench?.[e] ?? 0;

/** 次の段階にするための値段 */
export function cost(nextRank: number) {
  return { levels: nextRank * E.levelPerRank, crystals: nextRank * E.crystalPerRank };
}

/** 強化を1段階上げる（値段の支払いは呼ぶ側）。上げられたら新しい段階を返す */
export function addRank(s: Slot, e: EnchantKey): number | null {
  const def = ENCHANT_DEFS.find((d) => d.key === e);
  if (!def || !applicable(s.key).some((d) => d.key === e)) return null;
  const now = rankOf(s, e);
  if (now >= def.max) return null;
  s.ench = { ...(s.ench ?? {}), [e]: now + 1 };
  return now + 1;
}

// ---- 効果 ----
/** 掘る速さの倍率 */
export const digMultiplier = (s: Slot | undefined) => 1 + rankOf(s, 'dig') * E.digPerRank;
/** 攻撃の上乗せ */
export const sharpBonus = (s: Slot | undefined) => rankOf(s, 'sharp') * E.sharpPerRank;
/** 守りの上乗せ */
export const guardBonus = (s: Slot | undefined) => rankOf(s, 'guard') * E.guardPerRank;
/** 矢のダメージ倍率 */
export const powerMultiplier = (s: Slot | undefined) => 1 + rankOf(s, 'power') * E.powerPerRank;
/** 使ったときに傷むか（長持ち：傷む確率 1/(段階+1)） */
export const shouldWear = (s: Slot | undefined, rand: () => number) => rand() < 1 / (rankOf(s, 'keep') + 1);

/** 画面に出す名前の一覧（例「掘り速 II・長持ち I」） */
export function enchantLabel(s: Slot): string {
  if (!s.ench) return '';
  return ENCHANT_DEFS.filter((d) => (s.ench?.[d.key] ?? 0) > 0).map((d) => `${d.name} ${ROMAN[s.ench![d.key]!]}`).join('・');
}
