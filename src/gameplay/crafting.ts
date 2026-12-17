// 物作り（19 の 2〜4章）。レシピはデータ（src/data/recipes.json）。
// スマホ版の本家と同じく「レシピ一覧から選んで作る」形にした（材料を並べる操作はしない）
import recipesData from '../data/recipes.json';
import fuelsData from '../data/fuels.json';
import { addItem, countOf, removeItem, type Slot } from './inventory';

export interface Recipe {
  type: 'shaped' | 'shapeless' | 'smelt';
  pattern?: string[];
  keys?: Record<string, string>;
  ingredients?: string[];
  input?: string;
  result: { item: string; count: number };
  time?: number;
  /** 作るのに要るレベル（27 の 1章） */
  level?: number;
  /** 持っていれば使える道具（なくならない）。調理キットなど（21 の 4章） */
  tool?: string;
  /** 実験・化学反応の説明（32 の 4章）。zukan.json の chem の key */
  learn?: string;
  /** 解放に使うレベルの種類（36 章）。無ければ工作 */
  skill?: 'craft' | 'cook';
}

export const RECIPES = recipesData as Recipe[];
export const CRAFT_RECIPES = RECIPES.filter((r) => r.type !== 'smelt');
export const SMELT_RECIPES = RECIPES.filter((r) => r.type === 'smelt');
const FUELS = new Map((fuelsData as { item: string; burnTime: number }[]).map((f) => [f.item, f.burnTime]));

/** 燃料なら燃える時間（ティック）、燃料でなければ 0 */
export const burnTime = (key: string) => FUELS.get(key) ?? 0;
/** かまどで焼けるなら、そのレシピ */
export const smeltOf = (key: string) => SMELT_RECIPES.find((r) => r.input === key);

/** レシピに要る材料（物 → 数） */
export function needs(r: Recipe): Map<string, number> {
  const m = new Map<string, number>();
  if (r.type === 'shaped') {
    for (const row of r.pattern!) for (const ch of row) if (ch !== ' ') { const k = r.keys![ch]; m.set(k, (m.get(k) ?? 0) + 1); }
  } else for (const k of r.ingredients ?? []) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
}

/** 2×2（持ち物の画面）で作れるか。3×3 が要る物は作業台の近くでだけ作れる */
export function fitsSmall(r: Recipe): boolean {
  if (r.type === 'shaped') return r.pattern!.length <= 2 && r.pattern!.every((row) => row.length <= 2);
  return (r.ingredients?.length ?? 0) <= 4;
}

/** 材料が足りているか */
export function canCraft(slots: Slot[], r: Recipe): boolean {
  for (const [k, n] of needs(r)) if (countOf(slots, k) < n) return false;
  if (r.tool && countOf(slots, r.tool) < 1) return false;
  return true;
}

/** レベルが足りているか（27 の 1章）。bestLevel＝今までに届いた一番高いレベル */
export const levelOk = (r: Recipe, bestLevel: number) => (r.level ?? 0) <= bestLevel;

/** レベル lv で新しく作れるようになるレシピ */
export const unlockedAt = (lv: number, skill: 'craft' | 'cook' = 'craft') => RECIPES.filter((r) => r.type !== 'smelt' && (r.level ?? 0) === lv && (r.skill ?? 'craft') === skill);

/** 1回作る。材料を使い、できた物を入れる。入りきらなかった数を返す（作れなければ -1） */
export function craft(slots: Slot[], r: Recipe): number {
  if (!canCraft(slots, r)) return -1;
  for (const [k, n] of needs(r)) removeItem(slots, k, n);
  return addItem(slots, r.result.item, r.result.count);
}

// ---------------- かまど（19 の 4章） ----------------
export interface Furnace { input: Slot; fuel: Slot; output: Slot; burn: number; burnMax: number; progress: number }

export const newFurnace = (): Furnace => ({ input: { key: '', count: 0 }, fuel: { key: '', count: 0 }, output: { key: '', count: 0 }, burn: 0, burnMax: 0, progress: 0 });

/** かまどを1ティック進める。焼けたら true */
export function furnaceTick(f: Furnace): boolean {
  const r = f.input.count > 0 ? smeltOf(f.input.key) : undefined;
  const outOk = r && (f.output.count === 0 || (f.output.key === r.result.item && f.output.count + r.result.count <= 64));
  if (f.burn > 0) f.burn--;
  if (!r || !outOk) { f.progress = 0; return false; }
  if (f.burn <= 0) {
    // 燃料を1つ入れる
    const bt = f.fuel.count > 0 ? burnTime(f.fuel.key) : 0;
    if (!bt) { f.progress = Math.max(0, f.progress - 2); return false; }
    f.fuel.count--;
    if (f.fuel.count <= 0) f.fuel = { key: '', count: 0 };
    f.burn = f.burnMax = bt;
  }
  if (++f.progress < (r.time ?? 200)) return false;
  f.progress = 0;
  f.input.count--;
  if (f.input.count <= 0) f.input = { key: '', count: 0 };
  if (f.output.count === 0) f.output = { key: r.result.item, count: r.result.count };
  else f.output.count += r.result.count;
  return true;
}
