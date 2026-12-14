// 敵が落とす物の抽選（16 の 6章）。それぞれ別々にくじを引き、何も当たらなければ石炭1個
import { B } from '../core/balance';
import type { Rand } from '../core/rng';

export interface LootEntry { item: string; min: number; max: number; chance: number }

export function rollLoot(table: LootEntry[], rand: Rand): { item: string; count: number }[] {
  const out: { item: string; count: number }[] = [];
  for (const e of table) {
    if (rand() >= e.chance) continue;
    out.push({ item: e.item, count: e.min + Math.floor(rand() * (e.max - e.min + 1)) });
  }
  if (!out.length) out.push({ item: B.loot.mobFallback.item, count: B.loot.mobFallback.count });
  return out;
}
