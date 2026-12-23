// 難しさ（67 章）。本家の ピース・イージー・ノーマル・ハード と同じ決まり
import { B } from '../core/balance';

export type Difficulty = 'peaceful' | 'easy' | 'normal' | 'hard';
export const DIFFICULTIES: Difficulty[] = ['peaceful', 'easy', 'normal', 'hard'];

/** 次の難しさ（ボタンを押すたびに ピース→やさしい→ふつう→むずかしい→ピース） */
export function nextDifficulty(d: Difficulty): Difficulty {
  return DIFFICULTIES[(DIFFICULTIES.indexOf(d) + 1) % DIFFICULTIES.length];
}

/** 敵から受けるダメージ。ピース 0・やさしい 半分＋1（元より大きくしない）・ふつう そのまま・むずかしい 1.5倍。R-159 */
export function mobDamage(d: Difficulty, n: number): number {
  if (d === 'peaceful') return 0;
  if (d === 'easy') return Math.min(n / 2 + 1, n);
  if (d === 'hard') return n * B.difficulty.hardMul;
  return n;
}

/** おなかがすきすぎた時、体力がどこまで減るか。やさしい 10・ふつう 1・むずかしい 0（死ぬ）。R-159 */
export function starveFloor(d: Difficulty): number {
  return (B.difficulty.starveFloor as Record<string, number>)[d] ?? 1;
}

/** 低学年向けのやさしい決まり（56 章：矢がへらない・ふっ飛ばされない・マサカリ兵が弱い）を使うか */
export const kidRules = (d: Difficulty) => d === 'peaceful' || d === 'easy';
