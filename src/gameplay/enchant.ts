// 強化（27 の 2章）：レベルと青晶石を払って、道具・武器・防具を強くする
import B from '../data/balance.json';
import ENCHANTS from '../data/enchants.json';
import { item } from '../core/registry';
import type { Slot } from './inventory';

export type EnchantKey = 'dig' | 'keep' | 'sharp' | 'guard' | 'power' | 'loyalty' | 'riptide' | 'channeling' | 'impaling';
export interface EnchantDef { key: EnchantKey; name: string; max: number; types: string[]; /** いっしょに付けられない強化（55 の 2章） */ conflicts?: EnchantKey[] }
export const ENCHANT_DEFS = ENCHANTS as EnchantDef[];
const E = B.enchant;

/** 段階の書き方（I・II・III） */
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];

/** その物の「種類」：道具の種類、または armor */
function kindOf(key: string): string | null {
  const d = item(key);
  if (!d) return null;
  if (d.armor) return 'armor';
  if (d.enchKind) return d.enchKind; // トライデントは専用の強化（55 の 2章）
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
  if (def.conflicts?.some((c) => rankOf(s, c) > 0)) return null; // 激流と忠誠・召雷はいっしょに付かない（本家と同じ）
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

/** トライデント（55 の 2章） */
export const loyaltyRank = (s: { ench?: Partial<Record<string, number>> } | undefined) => s?.ench?.loyalty ?? 0;
export const riptideRank = (s: { ench?: Partial<Record<string, number>> } | undefined) => s?.ench?.riptide ?? 0;
export const channelingRank = (s: { ench?: Partial<Record<string, number>> } | undefined) => s?.ench?.channeling ?? 0;
export const impalingRank = (s: { ench?: Partial<Record<string, number>> } | undefined) => s?.ench?.impaling ?? 0;
/** 激流で飛ぶ距離（マス）：雨の中・水に立っている時 6×段階+3、水の中 4×段階+3（本家と同じ） */
export function riptideDistance(rank: number, underwater: boolean): number {
  if (rank <= 0) return 0;
  return (underwater ? 4 : 6) * rank + 3;
}
