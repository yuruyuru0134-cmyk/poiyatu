// 難しさ（67 章）。本家の ピース・イージー・ノーマル・ハード と同じ決まり
import { B } from '../core/balance';

export type Difficulty = 'baby' | 'peaceful' | 'easy' | 'normal' | 'hard';
/** おちび（98 章）は 3さいでも遊べる きまり。本家に無い このゲームだけの もの */
export const DIFFICULTIES: Difficulty[] = ['baby', 'peaceful', 'easy', 'normal', 'hard'];

/** 次の難しさ（ボタンを押すたびに おちび→ピース→やさしい→ふつう→むずかしい→おちび） */
export function nextDifficulty(d: Difficulty): Difficulty {
  return DIFFICULTIES[(DIFFICULTIES.indexOf(d) + 1) % DIFFICULTIES.length];
}

/** 敵から受けるダメージ。ピース 0・やさしい 半分＋1（元より大きくしない）・ふつう そのまま・むずかしい 1.5倍。R-159 */
export function mobDamage(d: Difficulty, n: number): number {
  if (d === 'peaceful') return 0;
  if (d === 'baby') return n > 0 ? Math.min(n, B.baby.hit) : 0;
  if (d === 'easy') return Math.min(n / 2 + 1, n);
  if (d === 'hard') return n * B.difficulty.hardMul;
  return n;
}

/** おなかがすきすぎた時、体力がどこまで減るか。やさしい 10・ふつう 1・むずかしい 0（死ぬ）。R-159 */
export function starveFloor(d: Difficulty): number {
  return (B.difficulty.starveFloor as Record<string, number>)[d] ?? 1;
}

/** 低学年向けのやさしい決まり（56 章：矢がへらない・ふっ飛ばされない・マサカリ兵が弱い）を使うか */
export const kidRules = (d: Difficulty) => d === 'baby' || d === 'peaceful' || d === 'easy';
