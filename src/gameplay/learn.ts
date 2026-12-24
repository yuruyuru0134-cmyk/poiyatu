// 学べる要素（32 章）：難しさの設定・図鑑・豆知識・クイズ
import { B } from '../core/balance';
import ZUKAN from '../data/zukan.json';
import QUIZ from '../data/quiz.json';
import { makeSchoolQuiz, SUBJECTS, type Subject } from './schoolQuiz';

export type LearnLevel = 'easy' | 'normal' | 'detail' | 'adult';
export const LEVELS: LearnLevel[] = ['easy', 'normal', 'detail', 'adult'];
export type ZukanCat = 'mineral' | 'metal' | 'legend' | 'creature' | 'chem' | 'story';
export const CATS: ZukanCat[] = ['mineral', 'metal', 'legend', 'creature', 'chem', 'story'];

export interface ZukanEntry {
  key: string; cat: ZukanCat; name: string; rarity: number; items: string[];
  text: Record<LearnLevel, string>; formula?: string; mohs?: string; legend?: string; real?: string | null;
}
export interface QuizItem { id: string; level: LearnLevel; q: string; choices: string[]; answer: number; explain: string; /** 同じ問題・同じ答えの、言いかえ（49 章） */ alts?: { q: string; choices: string[] }[] }

export const ZUKAN_ENTRIES = ZUKAN as ZukanEntry[];
export const QUIZ_ITEMS = QUIZ as QuizItem[];

/** アイテムの key → 図鑑の項目の key（持ち物に入ったら見つけたことにする） */
const byItem = new Map<string, string>();
for (const z of ZUKAN_ENTRIES) for (const it of z.items) if (!byItem.has(it)) byItem.set(it, z.key);
export const entryForItem = (itemKey: string) => byItem.get(itemKey);
export const entry = (key: string) => ZUKAN_ENTRIES.find((z) => z.key === key);

/** 難しさ（端末ごとに保存。最初は「やさしい」＝小学校低学年） */
export function learnLevel(): LearnLevel {
  try {
    const v = localStorage.getItem('poi.learn');
    if ((LEVELS as string[]).includes(v ?? '')) return v as LearnLevel;
  } catch { /* 無視 */ }
  return B.learn.default as LearnLevel;
}
export function setLearnLevel(v: LearnLevel) {
  try { localStorage.setItem('poi.learn', v); } catch { /* 無視 */ }
}

/** 豆知識：説明の最初の1文 */
export function firstSentence(text: string): string {
  const i = text.search(/[。！？]/);
  return i < 0 ? text : text.slice(0, i + 1);
}

/** 出す教科（85 章）。'all' は ぜんぶ、'game' は ぼうけんの話（前からの問題）だけ */
export type SubjectPick = 'all' | Subject;
export const SUBJECT_PICKS: SubjectPick[] = ['all', ...SUBJECTS, 'game'];
export function quizSubject(): SubjectPick {
  try { const v = localStorage.getItem('poi.subject'); if ((SUBJECT_PICKS as string[]).includes(v ?? '')) return v as SubjectPick; } catch { /* 無視 */ }
  return 'all';
}
export function setQuizSubject(v: SubjectPick) { try { localStorage.setItem('poi.subject', v); } catch { /* 無視 */ } }

/** 作った 学校の問題を 覚えておく（答え合わせで 使う） */
const made = new Map<string, QuizItem>();
export const quizById = (id: string): QuizItem | undefined => QUIZ_ITEMS.find((x) => x.id === id) ?? made.get(id);
/** 作った問題か（正解しても「解いた問題」に 入れない。保存が ふくらまないように） */
export const isMadeQuiz = (id: string) => id.startsWith('s:');

/** 今の難しさで出すクイズを1つ選ぶ。学校の勉強（85 章）を schoolRate の 割合で まぜる */
export function pickQuiz(level: LearnLevel, solved: Set<string>, rand: () => number, skip?: string, subject: SubjectPick = quizSubject()): QuizItem | null {
  if (subject !== 'game' && (subject !== 'all' || rand() < B.learn.schoolRate)) {
    const q = makeSchoolQuiz(level, rand, subject === 'all' ? undefined : subject);
    if (q) {
      // 答えの 並びを まぜる（正解が いつも 1番目に ならないように。言いかえも 同じ 並び）
      const order = q.choices.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      q.choices = order.map((i) => q.choices[i]);
      for (const a of q.alts ?? []) a.choices = order.map((i) => a.choices[i]);
      q.answer = order.indexOf(q.answer);
      if (made.size > 200) made.clear();
      made.set(q.id, q);
      return q;
    }
  }
  return pickGameQuiz(level, solved, rand, skip);
}
/** ぼうけんの話（前からの問題）。まだ正解していない問題を先に出す */
export function pickGameQuiz(level: LearnLevel, solved: Set<string>, rand: () => number, skip?: string): QuizItem | null {
  const pool = QUIZ_ITEMS.filter((x) => x.level === level && x.id !== skip);
  const fresh = pool.filter((x) => !solved.has(x.id));
  const from = fresh.length ? fresh : pool;
  return from.length ? from[Math.floor(rand() * from.length)] : null;
}

/** 始めた時・続きから・復活した時のクイズ（48 章）。ふだんは学びの設定の難しさ。
 *  ときどき（upChance）一段上の難しさの問題を出す。「おとな」の時は出さない（子どもの学びのための機能） */
export function pickMomentQuiz(level: LearnLevel, solved: Set<string>, rand: () => number, upChance: number): { quiz: QuizItem | null; level: LearnLevel; up: boolean } {
  if (level === 'adult') return { quiz: null, level, up: false };
  const i = LEVELS.indexOf(level);
  const up = i >= 0 && i < LEVELS.length - 1 && rand() < upChance;
  const lv = up ? LEVELS[i + 1] : level;
  return { quiz: pickQuiz(lv, solved, rand), level: lv, up };
}

/** クイズのごほうびの抽選（48 の 5章）。重み w の大きい物ほど当たりやすい */
export function pickPrize(table: { item: string; count: number; w: number }[], rand: () => number): { item: string; count: number } | null {
  const total = table.reduce((a, e) => a + e.w, 0);
  if (total <= 0) return null;
  let x = rand() * total;
  for (const e of table) { x -= e.w; if (x < 0) return { item: e.item, count: e.count }; }
  const e = table[table.length - 1];
  return { item: e.item, count: e.count };
}

/** 言いかえた出し方（49 章）。n=0 はもとの文、1 から先は言いかえを順に使う（無ければもとの文）。
 *  答えの並びは rand で入れかえる。answer は並べかえた後の正解の場所 */
export function quizVariant(q: QuizItem, n: number, rand: () => number): { q: string; choices: string[]; answer: number; order: number[] } {
  const alts = q.alts ?? [];
  const v = n === 0 || !alts.length ? { q: q.q, choices: q.choices } : alts[(n - 1) % alts.length];
  const order = v.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return { q: v.q, choices: order.map((i) => v.choices[i]), answer: order.indexOf(q.answer), order };
}
