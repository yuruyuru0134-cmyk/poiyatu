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
