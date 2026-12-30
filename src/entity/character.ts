import { DIFFICULTIES, type Difficulty } from '../gameplay/difficulty';
// キャラの見た目の設定と保存（14 キャラクター・視点仕様書 2〜3章）
import { B } from '../core/balance';

export type HairStyle = 'short' | 'long' | 'bald' | 'cap' | 'pony' | 'twin' | 'bun' | 'spiky' | 'bob';
/** 服の形（102 章） */
export type TopStyle = 'shirt' | 'tee' | 'hoodie' | 'jacket' | 'stripe' | 'kimono' | 'dress';
/** 下の形（102 章） */
export type BottomStyle = 'pants' | 'shorts' | 'skirt';
/** かざり（102 章） */
export type Accessory = 'none' | 'glasses' | 'ribbon' | 'crown' | 'flower';
/** 体型（103 章）：ほそめは 腕が 細い（本家の 細い腕の モデルと 同じ 考え） */
export type BodyType = 'normal' | 'slim';

export interface CharacterDef {
  id: string;
  name: string;
  skin: number;
  hairStyle: HairStyle;
  hairColor: number;
  eyeColor: number;
  top: number;
  bottom: number;
  shoes: number;
  /** 102 章で ふえた。古い キャラは 無いので normalizeCharacter で うめる */
  topStyle?: TopStyle;
  bottomStyle?: BottomStyle;
  accessory?: Accessory;
  bodyType?: BodyType;
  createdAt: string;
}

export const PALETTE = {
  skin: ['#f6d7b8', '#eec39a', '#d9a066', '#b97a4b', '#8d5524', '#5c3a1e'],
  hair: ['#1d1a19', '#5a3a22', '#a86b32', '#e1c16e', '#c0392b', '#7d8ca3', '#f29ac0', '#3f7fe0', '#3fae6a', '#f1efe8', '#8a5ad6', '#ef7a2a'],
  eye: ['#1d1a19', '#2e6bd1', '#2f8f4e', '#7a4a20', '#c0392b', '#8e5bd6', '#d9a020'],
  top: ['#3d6fd6', '#d64545', '#3faa4f', '#f0b429', '#8e5bd6', '#f2f2f2', '#2b2b30', '#e67ec3', '#ef7a2a', '#2fb5c8', '#8b5a2b', '#a6d66b'],
  bottom: ['#2c3e66', '#3b3b3f', '#6b4a2c', '#4f7a3a', '#8a8f99', '#6a2f2f', '#d9d2c0', '#1f5f6b', '#2a2a60', '#c8a2d8', '#e8b0b0', '#3a6fd6'],
  shoes: ['#4a2f1c', '#1d1a19', '#e8e8e8', '#b8322f', '#3f7fe0', '#e6c040', '#e67ec3', '#3faa4f'],
};
export const HAIR_STYLES: { key: HairStyle; label: string }[] = [
  { key: 'short', label: '短い' },
  { key: 'long', label: '長い' },
  { key: 'bald', label: 'ぼうず' },
  { key: 'cap', label: '帽子' },
  { key: 'pony', label: 'ポニーテール' },
  { key: 'twin', label: 'ツインテール' },
  { key: 'bun', label: 'おだんご' },
  { key: 'spiky', label: 'ツンツン' },
  { key: 'bob', label: 'おかっぱ' },
];
export const TOP_STYLES: { key: TopStyle; label: string }[] = [
  { key: 'shirt', label: 'シャツ' },
  { key: 'tee', label: 'Tシャツ' },
  { key: 'hoodie', label: 'パーカー' },
  { key: 'jacket', label: 'ジャケット' },
  { key: 'stripe', label: 'しましま' },
  { key: 'kimono', label: '着物' },
  { key: 'dress', label: 'ワンピース' },
];
export const BOTTOM_STYLES: { key: BottomStyle; label: string }[] = [
  { key: 'pants', label: '長ズボン' },
  { key: 'shorts', label: '半ズボン' },
  { key: 'skirt', label: 'スカート' },
];
export const BODY_TYPES: { key: BodyType; label: string }[] = [
  { key: 'normal', label: 'ふつう' },
  { key: 'slim', label: 'ほそめ' },
];
/** 腕の 太さの 倍率（ほそめは 4ドットの 腕を 3ドットに した 割合） */
export const armScale = (b: BodyType | undefined) => (b === 'slim' ? 0.75 : 1);
export const ACCESSORIES: { key: Accessory; label: string }[] = [
  { key: 'none', label: 'なし' },
  { key: 'glasses', label: 'めがね' },
  { key: 'ribbon', label: 'リボン' },
  { key: 'crown', label: 'かんむり' },
  { key: 'flower', label: '花' },
];

/** 古い キャラや こわれた 値を、使える 値に そろえる（102 章） */
export function normalizeCharacter(c: CharacterDef): Required<CharacterDef> {
  const idx = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
  const pick = <T extends string>(v: unknown, list: { key: T }[]): T => (list.some((x) => x.key === v) ? (v as T) : list[0].key);
  return {
    ...c,
    skin: idx(c.skin, PALETTE.skin.length), hairStyle: pick(c.hairStyle, HAIR_STYLES), hairColor: idx(c.hairColor, PALETTE.hair.length),
    eyeColor: idx(c.eyeColor, PALETTE.eye.length), top: idx(c.top, PALETTE.top.length), bottom: idx(c.bottom, PALETTE.bottom.length), shoes: idx(c.shoes, PALETTE.shoes.length),
    topStyle: pick(c.topStyle, TOP_STYLES), bottomStyle: pick(c.bottomStyle, BOTTOM_STYLES), accessory: pick(c.accessory, ACCESSORIES), bodyType: pick(c.bodyType, BODY_TYPES),
  };
}
/** 髪の毛が ある 髪型 */
export const hasHairStyle = (h: HairStyle) => h !== 'bald' && h !== 'cap';

export function defaultCharacter(): CharacterDef {
  return { id: newId(), name: 'ぼうけんしゃ', skin: 1, hairStyle: 'short', hairColor: 0, eyeColor: 0, top: 0, bottom: 0, shoes: 0, topStyle: 'shirt', bottomStyle: 'pants', accessory: 'none', bodyType: 'normal', createdAt: new Date().toISOString() };
}

export function randomCharacter(base: CharacterDef): CharacterDef {
  const r = (n: number) => Math.floor(Math.random() * n);
  return {
    ...base,
    skin: r(PALETTE.skin.length),
    hairStyle: HAIR_STYLES[r(HAIR_STYLES.length)].key,
    hairColor: r(PALETTE.hair.length),
    eyeColor: r(PALETTE.eye.length),
    top: r(PALETTE.top.length),
    bottom: r(PALETTE.bottom.length),
    shoes: r(PALETTE.shoes.length),
    bodyType: BODY_TYPES[r(BODY_TYPES.length)].key,
    topStyle: TOP_STYLES[r(TOP_STYLES.length)].key,
    bottomStyle: BOTTOM_STYLES[r(BOTTOM_STYLES.length)].key,
    accessory: r(3) ? 'none' : ACCESSORIES[1 + r(ACCESSORIES.length - 1)].key,
  };
}

function newId(): string {
  return 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** 名前は 1〜12文字（14 の 2.1） */
export function cleanName(s: string): string {
  const n = [...s.trim()].slice(0, 12).join('');
  return n || 'ぼうけんしゃ';
}

// ---- 保存（試作版は localStorage。使えない環境でも落ちないようにする） ----
const KEY = 'poi.characters';
const LAST = 'poi.lastChar';

export function loadCharacters(): CharacterDef[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** 保存する。最大数を超えるときは false を返す（14 の 3章） */
export function saveCharacter(c: CharacterDef): boolean {
  const list = loadCharacters();
  const i = list.findIndex((x) => x.id === c.id);
  if (i >= 0) list[i] = c;
  else {
    if (list.length >= B.character.maxSaved) return false;
    list.push(c);
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    localStorage.setItem(LAST, c.id);
  } catch { /* 保存できない環境では、その回だけ使う */ }
  return true;
}

export function deleteCharacter(id: string) {
  const list = loadCharacters().filter((x) => x.id !== id);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 無視 */ }
}

export function lastCharacterId(): string | null {
  try { return localStorage.getItem(LAST); } catch { return null; }
}
export function setLastCharacter(id: string) {
  try { localStorage.setItem(LAST, id); } catch { /* 無視 */ }
}

// ---- 設定（視点・操作方式） ----
/** rules：難しさ（67 章）。ピース／やさしい（低学年向け。56 章）／ふつう（本家と同じ）／むずかしい */
export interface Settings { view: 'first' | 'third'; control: 'tap' | 'crosshair'; rules: Difficulty }
export function loadSettings(): Settings {
  try {
    const v = JSON.parse(localStorage.getItem('poi.settings') ?? '{}');
    return { view: v.view === 'third' ? 'third' : 'first', control: v.control === 'crosshair' ? 'crosshair' : 'tap', rules: (DIFFICULTIES as string[]).includes(v.rules) ? v.rules : 'easy' };
  } catch {
    return { view: 'first', control: 'tap', rules: 'easy' };
  }
}
export function saveSettings(s: Settings) {
  try { localStorage.setItem('poi.settings', JSON.stringify(s)); } catch { /* 無視 */ }
}
