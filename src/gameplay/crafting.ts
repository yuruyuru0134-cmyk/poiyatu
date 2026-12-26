// 物作り（19 の 2〜4章）。レシピはデータ（src/data/recipes.json）。
// スマホ版の本家と同じく「レシピ一覧から選んで作る」形にした（材料を並べる操作はしない）
import { matchesKey } from './inventory';
import recipesData from '../data/recipes.json';
import fuelsData from '../data/fuels.json';
import { addItem, countOf, removeItem, type Slot } from './inventory';
import { item } from '../core/registry';

export interface Recipe {
  type: 'shaped' | 'shapeless' | 'smelt';
  pattern?: string[];
  keys?: Record<string, string>;
  ingredients?: string[];
  /** 作ったあとに もどる物（ケーキのバケツ。65 章） */
  returns?: { item: string; count: number }[];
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
  /** 使う作業台（88 章）：石切台・機織り機。無ければ ふつうの作業台 */
  station?: string;
}

export const RECIPES = recipesData as Recipe[];
export const CRAFT_RECIPES = RECIPES.filter((r) => r.type !== 'smelt' && !r.station);
/** 作業台ごとのレシピ（88 章） */
export const stationRecipes = (st: string) => RECIPES.filter((r) => r.station === st);
export const SMELT_RECIPES = RECIPES.filter((r) => r.type === 'smelt');
const FUELS = new Map((fuelsData as { item: string; burnTime: number }[]).map((f) => [f.item, f.burnTime]));

/** 燃料なら燃える時間（ティック）、燃料でなければ 0 */
export const burnTime = (key: string) => FUELS.get(key) ?? 0;
const FUEL_LEAVES = new Map((fuelsData as { item: string; leaves?: string }[]).filter((f) => f.leaves).map((f) => [f.item, f.leaves!]));
/** かまどで焼けるなら、そのレシピ */
export const smeltOf = (key: string) => SMELT_RECIPES.find((r) => r.input === key) ?? SMELT_RECIPES.find((r) => !!r.input && matchesKey(key, r.input));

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
  for (const b of r.returns ?? []) addItem(slots, b.item, b.count); // 空のバケツがもどる（本家と同じ）
  return addItem(slots, r.result.item, r.result.count);
}

// ---------------- かまど（19 の 4章） ----------------
export interface Furnace { input: Slot; fuel: Slot; output: Slot; burn: number; burnMax: number; progress: number; /** いぶし器・溶鉱炉（88 章） */ kind?: string }

export const newFurnace = (): Furnace => ({ input: { key: '', count: 0 }, fuel: { key: '', count: 0 }, output: { key: '', count: 0 }, burn: 0, burnMax: 0, progress: 0 });

/** かまどを1ティック進める。焼けたら true */
/** speed：進む速さ（食べ物は料理レベルで速くなる。46 章） */
export function furnaceTick(f: Furnace, speed: (out: string) => number = () => 1, allow: (out: string) => boolean = () => true): boolean {
  const r0 = f.input.count > 0 ? smeltOf(f.input.key) : undefined;
  const r = r0 && allow(r0.result.item) ? r0 : undefined; // いぶし器は食べ物だけ、溶鉱炉は鉱石だけ（88 章）
  const outOk = r && (f.output.count === 0 || (f.output.key === r.result.item && f.output.count + r.result.count <= 64));
  if (f.burn > 0) f.burn--;
  if (!r || !outOk) { f.progress = 0; return false; }
  if (f.burn <= 0) {
    // 燃料を1つ入れる
    const bt = f.fuel.count > 0 ? burnTime(f.fuel.key) : 0;
    if (!bt) { f.progress = Math.max(0, f.progress - 2); return false; }
    const back = FUEL_LEAVES.get(f.fuel.key); // 溶岩バケツは、燃えたあと空のバケツが残る（51 の 6章）
    f.fuel.count--;
    if (f.fuel.count <= 0) f.fuel = back ? { key: back, count: 1 } : { key: '', count: 0 };
    f.burn = f.burnMax = bt;
  }
  f.progress += speed(r.result.item);
  if (f.progress < (r.time ?? 200)) return false;
  f.progress = 0;
  f.input.count--;
  if (f.input.count <= 0) f.input = { key: '', count: 0 };
  if (f.output.count === 0) f.output = { key: r.result.item, count: r.result.count };
  else f.output.count += r.result.count;
  return true;
}

// ---------------- バラす（38 の 2章） ----------------

/** バラす時に使うレシピ。料理・食べ物と実験は除く。同じ物のレシピが複数なら材料の合計がいちばん少ないもの */
export function undoRecipeOf(key: string): Recipe | undefined {
  if (item(key)?.food) return undefined;
  let best: Recipe | undefined;
  let bestN = Infinity;
  for (const r of CRAFT_RECIPES) {
    if (r.result.item !== key || r.skill === 'cook' || r.learn) continue;
    let n = 0;
    for (const v of needs(r).values()) n += v;
    if (n < bestN) { best = r; bestN = n; }
  }
  return best;
}

/** その枠をバラすと戻る材料（物 → 数）。バラせなければ null。傷んだ道具は丈夫さの割合だけ（切り捨て） */
export function undoYield(s: Slot): Map<string, number> | null {
  if (!s.key || s.count <= 0 || s.broken) return null;
  const r = undoRecipeOf(s.key);
  if (!r || s.count < r.result.count) return null;
  const def = item(s.key);
  const max = def?.tool?.durability ?? def?.armor?.durability;
  const ratio = s.dur !== undefined && max ? Math.max(0, Math.min(1, s.dur / max)) : 1;
  const out = new Map<string, number>();
  for (const [k, n] of needs(r)) { const m = Math.floor(n * ratio); if (m > 0) out.set(k, m); }
  return out;
}

/** バラす。成功したら戻った材料（持ち物に入りきらなかった分は left に）。だめなら null */
export function disassemble(slots: Slot[], index: number): { got: Map<string, number>; left: Map<string, number> } | null {
  const s = slots[index];
  const got = undoYield(s);
  if (!got || got.size === 0) return null;
  const r = undoRecipeOf(s.key)!;
  s.count -= r.result.count;
  if (s.count <= 0) Object.assign(s, { key: '', count: 0 }), delete s.dur, delete s.broken, delete s.ench;
  const left = new Map<string, number>();
  for (const [k, n] of got) { const l = addItem(slots, k, n); if (l > 0) left.set(k, l); }
  return { got, left };
}
