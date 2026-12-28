// ブロック・アイテムの定義を JSON から読み込んで、番号や名前で引けるようにする
import blocksJson from '../data/blocks.json';
import itemsJson from '../data/items.json';

export type ToolType = 'pickaxe' | 'axe' | 'shovel' | 'hammer' | 'sword' | 'bow' | 'hoe' | 'none';
export type Tier = 'none' | 'wood' | 'stone' | 'iron' | 'diamond' | 'legend' | 'ancient';

export interface BlockDef {
  id: number;
  key: string;
  name: string;
  textures: { all?: string; top?: string; bottom?: string; side?: string; /** 向きのある面（74 章）：front＝facing の面、back＝その反対 */ front?: string; back?: string };
  /** 正面の向き（n=-z, s=+z, e=+x, w=-x, u=上, d=下） */
  facing?: 'n' | 's' | 'e' | 'w' | 'u' | 'd';
  solid: boolean;
  transparent: boolean;
  hardness: number;
  tool: ToolType;
  minTier: Tier;
  /** else：確率で出なかった時に代わりに出る物（砂利 → 火打ち石 10%、ほかは砂利。54 章） */
  drops: { item: string; count: number; chance?: number; else?: string }[];
  light: number;
  gravity: boolean;
  blastResistance: number;
  explosive?: { power: number; fuseTicks: number };
  /** 水（15 の 2章）。level 0＝水源、1〜7＝流れる水、falling＝落ちる水 */
  liquid?: { level: number; falling?: boolean };
  /** 溶岩（51章）。level 0=源 1..3=流れ */
  lava?: { level: number; falling?: boolean };
  /** 上に乗るとやけどする（マグマブロック、17 の 5章）。0.5秒ごとのダメージ */
  hot?: number;
  /** 作物の育ち具合（0〜7。21 の 3章） */
  crop?: number;
  /** どの作物か（64 章）。段階のブロックは「名前_段階」 */
  cropOf?: string;
  /** 草などの小さな植物（下のブロックが無くなると一緒に消える） */
  plant?: boolean;
  /** 箱でない形（22 章）。torch＝細い棒、bed＝低い台 */
  shape?: 'torch' | 'bed' | 'door_x' | 'door_z' | 'ladder_n' | 'ladder_s' | 'ladder_e' | 'ladder_w' | 'slab_bottom' | 'slab_top' | 'stairs_n' | 'stairs_s' | 'stairs_e' | 'stairs_w' | 'sign_n' | 'sign_s' | 'sign_e' | 'sign_w' | 'cactus' | 'lily' | 'bamboo' | 'leaf_litter' | 'cauldron' | 'cauldron_full' | 'stonecutter' | 'banner' | 'lectern' | 'bell' | 'armor_stand' | 'pot' | 'cake_0' | 'cake_1' | 'cake_2' | 'cake_3' | 'cake_4' | 'cake_5' | 'cake_6';
  /** サトウキビ（65 章） */
  cane?: boolean;
  /** 87 章：火・竹・実のなるくき・芽生えたアメジスト・鍾乳石・粉雪・コンブ・水の中の物・スポンジ・ホタル・光を通さないガラス */
  /** 88〜90 章：作業台の種類・足場・リスポーンアンカーの充電・あやしい砂・植木鉢の花・コンクリートパウダー・ビーコンの土台・試練のスポナー */
  station?: string; scaffold?: boolean; anchor?: number; suspicious?: string; potted?: string; powderOf?: string; beaconBase?: boolean; trialSpawner?: boolean;
  fire?: boolean; bamboo?: boolean; fruit?: string; budding?: boolean; spike?: boolean; powderSnow?: boolean; kelp?: boolean; waterlogged?: boolean; sponge?: boolean; fireflies?: boolean; opaqueLight?: boolean;
  /** ケーキの食べた切れ数（65 章） */
  cakeBites?: number;
  /** 氷（62 章）：こわすと水になる */
  ice?: boolean;
  /** さわるとチクッとする（サボテン。62 章）。0.5秒ごとのダメージ */
  thorny?: number;
  /** 看板（61 章）：タップで文字を書く */
  sign?: boolean;
  /** ぶつかる箱（1/16 マス単位の [x0,y0,z0,x1,y1,z1] の並び）。無ければ 1マスまるごと（58 章） */
  boxes?: number[][];
  /** 向き・上下ちがいの仲間（持ち物にはならない。こわすと元の物が出る。58 章） */
  variantOf?: string;
  /** かべかざり（71 章）：額縁か絵画 */
  deco?: 'item_frame' | 'painting';
  /** レールの形（73 章） */
  rail?: string;
  /** レッドストーンの部品（74 章） */
  rs?: string;
  /** ネザーの門（75 章） */
  portal?: boolean;
  /** エンドポータル・ゲートウェイ・エンドクリスタル（77 章） */
  endPortal?: boolean;
  /** 時空の裂け目（82 章） */
  rift?: boolean;
  /** プレゼント箱（82 章） */
  present?: boolean;
  gateway?: boolean;
  crystal?: boolean;
  /** ソウルサンド：上を歩くと おそい */
  soulSand?: boolean;
  /** ネザーウォートの段階 */
  wart?: number;
  /** 入れ物（樽・ホッパー・ディスペンサー） */
  container?: boolean;
  /** オンの状態 */
  on?: boolean;
  /** ピストン：粘着・のびている */
  sticky?: boolean;
  extended?: boolean;
  /** 金のレール：トロッコが速くなる */
  powered?: boolean;
  /** ハーフ・階段の元のブロック（ハーフ2枚で元のブロックになる。58 章） */
  half?: string;
  /** となりとつながる形（59 章） */
  connect?: 'fence' | 'wall' | 'pane' | 'gate' | 'trapdoor';
  /** 柵の門の向き（x＝東西にのびる） */
  gateAxis?: 'x' | 'z';
  /** トラップドアを開けた時に板が来る側 */
  trapSide?: 'n' | 's' | 'e' | 'w';
  /** はしご：上り下りできる（39 の 3章） */
  climb?: boolean;
  /** ドア（23 の 2章）。open＝開いている、toggle＝タップで変わる先 */
  door?: { open: boolean; toggle: string };
}

export interface ItemDef {
  /** 88〜90 章：レコード番号・不死のお守り・望遠鏡・まとめ袋・はけ・風の玉・メイス */
  /** 96 章：三種の神器 */
  sacred?: boolean;
  disc?: number; totem?: boolean; spyglass?: boolean; bundle?: boolean; brush?: boolean; throwWind?: boolean; mace?: boolean;
  key: string;
  name: string;
  maxStack: number;
  igniter?: boolean;
  repairKit?: boolean;
  tool?: { type: ToolType; tier: Tier; speed: number; durability: number; area?: number };
  placeBlock?: string;
  /** 武器（17 の 6章）。damage＝近くで叩く、arrow＝矢1本 */
  /** 食べ物（21 の 1章）。hunger＝満腹度、saturation＝隠し満腹度 */
  food?: { hunger: number; saturation: number; /** 満腹でも食べられる */ always?: boolean; /** 再生 [強さ, ティック] */ regen?: [number, number]; /** 衝撃吸収 [量, ティック] */ absorb?: [number, number]; /** 毒 [強さ, ティック]（69 章） */ poison?: [number, number] };
  /** 飲み物（43 の 3章）：heal＝すぐ治る量、leaves＝飲んだあと残る物 */
  potion?: { heal: number; leaves?: string; /** くすりの種類（76 章） */ kind?: string; splash?: boolean };
  /** 植える物（種）。置くブロック */
  plant?: string;
  /** 防具（23 の 3章）。slot 0頭 1胴 2脚 3足、points＝守り、durability＝耐久 */
  /** attackBonus＝着ていると攻撃 +、reflect＝受けた攻撃の何割を敵へはね返すか（55 の 4章） */
  armor?: { slot: number; points: number; durability: number; attackBonus?: number; reflect?: number; /** かたさ（ダイヤ 2。70 章） */ toughness?: number; /** エリトラ（73 章） */ glide?: boolean; /** 宇宙服（83 章） */ space?: boolean };
  /** 武器（52 章）：reach＝届く距離の足し引き、crit＝会心、knockMul＝ふっ飛ばしの倍率 */
  weapon?: { damage?: number; sweep?: number; sweepRadius?: number; arrow?: number; cooldownTicks?: number; speed?: number; reach?: number; crit?: { chance: number; mul: number }; knockMul?: number; element?: 'flame' | 'ice' | 'wind'; holyBonus?: number; thrown?: number; throwCooldownTicks?: number; throwSpeed?: number };
  /** 盾（54 章） */
  /** arc＝前の何度まで防ぐか、counter＝防いだ時に敵へ、reflect＝防いだ攻撃の何割を敵へ、noWear＝減らない（55 の 5章） */
  shield?: { raiseTicks: number; arc?: number; counter?: number; reflect?: number; noWear?: boolean };
  /** 強化の種類を道具の種類と別にする（トライデント。55 の 2章） */
  enchKind?: string;
}

export const AIR = 0;

const blocks: BlockDef[] = blocksJson as BlockDef[];
const byId: (BlockDef | undefined)[] = [];
const byKey = new Map<string, BlockDef>();
for (const b of blocks) {
  byId[b.id] = b;
  byKey.set(b.key, b);
}

const items = new Map<string, ItemDef>();
for (const i of itemsJson as ItemDef[]) items.set(i.key, i);
// ブロックはすべて、同じ key の「置くためのアイテム」を自動で持つ（08 データ仕様書 2章）
for (const b of blocks) {
  if (b.liquid || b.lava || b.variantOf) continue; // 水・溶岩・向きちがいの仲間は持ち物にならない
  if (!items.has(b.key)) items.set(b.key, { key: b.key, name: b.name, maxStack: 64, placeBlock: b.key });
}

export function block(id: number): BlockDef | undefined {
  return byId[id];
}
export function blockId(key: string): number {
  const b = byKey.get(key);
  if (!b) throw new Error(`unknown block ${key}`);
  return b.id;
}
export function item(key: string): ItemDef | undefined {
  return items.get(key);
}
/** すべてのアイテム（ブロックを含む） */
export function allItems(): ItemDef[] {
  return [...items.values()];
}
export function allBlocks(): BlockDef[] {
  return blocks;
}

/** ぶつかる（通り抜けられない）ブロックか */
export function isSolid(id: number): boolean {
  return id !== AIR && (byId[id]?.solid ?? false);
}
/** 向こうが透けるか（隣の面を描くかどうかの判定に使う） */
export function isTransparent(id: number): boolean {
  return id === AIR || (byId[id]?.transparent ?? true);
}

export const TIER_RANK: Record<Tier, number> = { none: 0, wood: 1, stone: 2, iron: 3, diamond: 4, legend: 5, ancient: 6 };

/** 水（水源・流れる水・落ちる水）か */
export function isLiquid(id: number): boolean {
  return !!byId[id]?.liquid;
}
/** 見た目の水面の高さ（0〜1）。15 の 2章 */
export function liquidHeight(id: number): number {
  const l = byId[id]?.liquid;
  if (!l) return 0;
  if (l.falling || l.level === 0) return 0.9;
  return (8 - l.level) / 9;
}

/** 草や作物（狙えるが、ぶつからない。下が無くなると一緒に消える） */
/** 通り抜けられるが、タップで狙える物（草・作物・たいまつ・開いたドア） */
export function isPickable(id: number): boolean {
  return isPlant(id) || !!byId[id]?.door || !!byId[id]?.sign || !!byId[id]?.deco || !!byId[id]?.rail;
}
/** はしごか（39 の 3章） */
export function isClimbable(id: number): boolean {
  return !!byId[id]?.climb;
}

export function isPlant(id: number): boolean {
  const b = byId[id];
  return !!b && (!!b.plant || b.crop !== undefined);
}

/** ぶつかる箱（マス内 0〜1）。boxes が無い固いブロックは 1マスまるごと（58 章） */
export function collisionBoxes(id: number): number[][] | null {
  const b = byId[id];
  if (!b || !b.solid) return null;
  return b.boxes ? b.boxes.map((v) => v.map((n) => n / 16)) : FULL_BOX;
}
const FULL_BOX = [[0, 0, 0, 1, 1, 1]];
