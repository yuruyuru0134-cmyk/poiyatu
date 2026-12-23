import { DIFFICULTIES, type Difficulty } from '../gameplay/difficulty';
// キャラの見た目の設定と保存（14 キャラクター・視点仕様書 2〜3章）
import { B } from '../core/balance';

export type HairStyle = 'short' | 'long' | 'bald' | 'cap';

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
  createdAt: string;
}

export const PALETTE = {
  skin: ['#f6d7b8', '#eec39a', '#d9a066', '#b97a4b', '#8d5524', '#5c3a1e'],
  hair: ['#1d1a19', '#5a3a22', '#a86b32', '#e1c16e', '#c0392b', '#7d8ca3'],
  eye: ['#1d1a19', '#2e6bd1', '#2f8f4e', '#7a4a20'],
  top: ['#3d6fd6', '#d64545', '#3faa4f', '#f0b429', '#8e5bd6', '#f2f2f2', '#2b2b30', '#e67ec3'],
  bottom: ['#2c3e66', '#3b3b3f', '#6b4a2c', '#4f7a3a', '#8a8f99', '#6a2f2f', '#d9d2c0', '#1f5f6b'],
  shoes: ['#4a2f1c', '#1d1a19', '#e8e8e8', '#b8322f'],
};
export const HAIR_STYLES: { key: HairStyle; label: string }[] = [
  { key: 'short', label: '短い' },
  { key: 'long', label: '長い' },
  { key: 'bald', label: 'ぼうず' },
  { key: 'cap', label: '帽子' },
];

export function defaultCharacter(): CharacterDef {
  return { id: newId(), name: 'ぼうけんしゃ', skin: 1, hairStyle: 'short', hairColor: 0, eyeColor: 0, top: 0, bottom: 0, shoes: 0, createdAt: new Date().toISOString() };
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
