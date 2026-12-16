import B from '../data/balance.json';
// 経験値とレベル（20 の 2章）。本家と同じく、レベル L から次へは 2L＋7（L が 0〜15 のとき）
export function xpToNext(level: number): number {
  if (level < 16) return 2 * level + 7;
  if (level < 31) return 5 * level - 38;
  return 9 * level - 158;
}

/** 合計の経験値から、レベルと「次のレベルまでの割合」 */
export function levelOf(total: number): { level: number; ratio: number } {
  let level = 0;
  let rest = Math.max(0, Math.floor(total));
  while (rest >= xpToNext(level)) { rest -= xpToNext(level); level++; }
  return { level, ratio: rest / xpToNext(level) };
}

/** そのレベルちょうどになるのに要る、経験値の合計 */
export function xpForLevel(level: number): number {
  let total = 0;
  for (let l = 0; l < level; l++) total += xpToNext(l);
  return total;
}

/** レベルを n 払う（27 の 2章）。次のレベルまでの進み具合（割合）はそのまま残す */
export function spendLevels(total: number, n: number): number {
  const { level, ratio } = levelOf(total);
  const to = Math.max(0, level - n);
  return xpForLevel(to) + Math.round(ratio * xpToNext(to));
}

/** レベルで増える最大の体力（27 の 3章）：今までに届いた一番高いレベル 5 ごとに +2（ハート1つ）、40 まで */
export function maxHpFor(bestLevel: number): number {
  const L = B.levelHp;
  return Math.min(L.maxHp, B.health.max + Math.floor(bestLevel / L.everyLevels) * L.hpPerStep);
}
