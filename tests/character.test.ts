import { describe, it, expect, beforeEach } from 'vitest';
import { cleanName, defaultCharacter, deleteCharacter, loadCharacters, saveCharacter } from '../src/entity/character';

// ブラウザの保存場所（localStorage）の代わり
beforeEach(() => {
  const m = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
});

describe('キャラの保存（14 の 3章）', () => {
  it('T-21：保存したキャラを読み直せる', () => {
    const c = { ...defaultCharacter(), name: 'たけし' };
    expect(saveCharacter(c)).toBe(true);
    expect(loadCharacters().map((x) => x.name)).toEqual(['たけし']);
  });
  it('T-22：6体目は保存できない', () => {
    for (let i = 0; i < 5; i++) expect(saveCharacter(defaultCharacter())).toBe(true);
    expect(saveCharacter(defaultCharacter())).toBe(false);
    expect(loadCharacters().length).toBe(5);
  });
  it('同じキャラを保存し直すと上書きになる（編集）', () => {
    const c = defaultCharacter();
    saveCharacter(c);
    saveCharacter({ ...c, name: '変更後' });
    expect(loadCharacters().length).toBe(1);
    expect(loadCharacters()[0].name).toBe('変更後');
  });
  it('消せる', () => {
    const c = defaultCharacter();
    saveCharacter(c);
    deleteCharacter(c.id);
    expect(loadCharacters()).toEqual([]);
  });
  it('名前は12文字まで、空なら初期名', () => {
    expect(cleanName('あいうえおかきくけこさしすせ')).toBe('あいうえおかきくけこさし');
    expect(cleanName('   ')).toBe('ぼうけんしゃ');
  });
});
