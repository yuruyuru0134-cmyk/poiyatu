import tagsData from '../data/tags.json';
// 持ち物の出し入れ（19 の 1章）。数に限りがあり、同じ物は重ねられる（道具は1つずつ）
import { item } from '../core/registry';

export interface Slot { key: string; count: number; dur?: number; broken?: boolean; /** 強化（27 の 2章） */ ench?: Partial<Record<string, number>>; /** シュルカーボックスの中身（77 章。JSON） */ box?: string }

export const empty = (): Slot => ({ key: '', count: 0 });
export const isEmpty = (s: Slot) => !s.key || s.count <= 0;

/** 1枠に重ねられる数（道具は 1） */
export function maxStack(key: string): number {
  const d = item(key);
  if (!d) return 64;
  return d.tool ? 1 : d.maxStack ?? 64;
}

/** 新しく持つ物の形（道具なら耐久値を満タンで付ける） */
export function newStack(key: string, count: number): Slot {
  const d = item(key);
  if (d?.armor) return { key, count: 1, dur: d.armor.durability };
  return d?.tool ? { key, count: 1, dur: d.tool.durability } : { key, count };
}

/** 持ち物全体で key をいくつ持っているか */
/** 仲間の名前（62 章）：「板材」はどの木の板材でもよい、など。レシピの材料で使う */
const TAGS = tagsData as Record<string, string[]>;
export const matchesKey = (have: string, want: string) => have === want || (TAGS[want]?.includes(have) ?? false);

export function countOf(slots: Slot[], key: string): number {
  let n = 0;
  for (const s of slots) if (matchesKey(s.key, key) && !isEmpty(s) && !s.broken) n += s.count;
  return n;
}

/**
 * 物を入れる。先に同じ物の枠に重ね、あとは空いている枠へ（ホットバーが先）。
 * 入りきらなかった数を返す。slots の中身（オブジェクト）を直接書きかえる
 */
/** 道具の丈夫さ・こわれ・強化（落とし物になっても覚えておく。38 の 3章） */
export type ItemExtra = Pick<Slot, 'dur' | 'broken' | 'ench' | 'box'>;

export function addItem(slots: Slot[], key: string, count: number, extra?: ItemExtra): number {
  const max = maxStack(key);
  let left = count;
  if (max > 1) {
    for (const s of slots) {
      if (left <= 0) break;
      if (s.key !== key || isEmpty(s) || s.count >= max) continue;
      const k = Math.min(max - s.count, left);
      s.count += k;
      left -= k;
    }
  }
  for (const s of slots) {
    if (left <= 0) break;
    if (!isEmpty(s)) continue;
    const k = Math.min(max, left);
    Object.assign(s, newStack(key, k), { count: k }, extra ?? {});
    if (!extra?.broken) delete s.broken;
    if (!extra?.ench) delete s.ench;
    if (!extra?.box) delete s.box;
    left -= k;
  }
  return left;
}

/** key を n 個取り除く。足りなければ何もしないで false */
export function removeItem(slots: Slot[], key: string, n: number): boolean {
  if (countOf(slots, key) < n) return false;
  let left = n;
  // ホットバー以外（後ろ）から先に使う
  for (let i = slots.length - 1; i >= 0 && left > 0; i--) {
    const s = slots[i];
    if (!matchesKey(s.key, key) || isEmpty(s) || s.broken) continue;
    const k = Math.min(s.count, left);
    s.count -= k;
    left -= k;
    if (s.count <= 0) Object.assign(s, empty(), { dur: undefined, broken: undefined });
  }
  for (const s of slots) if (isEmpty(s)) { delete s.dur; delete s.broken; }
  return true;
}
