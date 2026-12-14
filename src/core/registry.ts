// ブロック・アイテムの定義を JSON から読み込んで、番号や名前で引けるようにする
import blocksJson from '../data/blocks.json';
import itemsJson from '../data/items.json';

export type ToolType = 'pickaxe' | 'axe' | 'shovel' | 'hammer' | 'sword' | 'none';
export type Tier = 'none' | 'wood' | 'stone' | 'iron';

export interface BlockDef {
  id: number;
  key: string;
  name: string;
  textures: { all?: string; top?: string; bottom?: string; side?: string };
  solid: boolean;
  transparent: boolean;
  hardness: number;
  tool: ToolType;
  minTier: Tier;
  drops: { item: string; count: number }[];
  light: number;
  gravity: boolean;
  blastResistance: number;
  explosive?: { power: number; fuseTicks: number };
}

export interface ItemDef {
  key: string;
  name: string;
  maxStack: number;
  igniter?: boolean;
  repairKit?: boolean;
  tool?: { type: ToolType; tier: Tier; speed: number; durability: number; area?: number };
  placeBlock?: string;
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

export const TIER_RANK: Record<Tier, number> = { none: 0, wood: 1, stone: 2, iron: 3 };
