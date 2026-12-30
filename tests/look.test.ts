import { describe, it, expect } from 'vitest';
import { BODY_TYPES, armScale, normalizeCharacter, defaultCharacter, randomCharacter, HAIR_STYLES, TOP_STYLES, BOTTOM_STYLES, ACCESSORIES, PALETTE, hasHairStyle, type CharacterDef } from '../src/entity/character';

describe('102 見た目の バリエーション', () => {
  it('T-102-1 えらべる 数が ふえた', () => {
    expect(HAIR_STYLES.length).toBe(9);
    expect(PALETTE.hair.length).toBe(12);
    expect(TOP_STYLES.length).toBe(7);
    expect(BOTTOM_STYLES.length).toBe(3);
    expect(ACCESSORIES.length).toBe(5);
    expect(PALETTE.top.length).toBe(12);
    expect(PALETTE.bottom.length).toBe(12);
    expect(PALETTE.shoes.length).toBe(8);
    expect(PALETTE.eye.length).toBe(7);
  });
  it('T-102-2 古い キャラ（新しい 項目が 無い）は ふつうの 形で 読める', () => {
    const old = { id: 'c1', name: 'たろう', skin: 1, hairStyle: 'long', hairColor: 2, eyeColor: 1, top: 3, bottom: 4, shoes: 1, createdAt: '' } as CharacterDef;
    const n = normalizeCharacter(old);
    expect(n.topStyle).toBe('shirt'); expect(n.bottomStyle).toBe('pants'); expect(n.accessory).toBe('none');
    expect(n.hairStyle).toBe('long'); expect(n.top).toBe(3); expect(n.bodyType).toBe('normal');
  });
  it('T-102-3 こわれた 値は 0 か さいしょの 形に', () => {
    const bad = { ...defaultCharacter(), hairStyle: 'xx', hairColor: 99, top: -1, topStyle: 'zz' } as unknown as CharacterDef;
    const n = normalizeCharacter(bad);
    expect(n.hairStyle).toBe('short'); expect(n.hairColor).toBe(0); expect(n.top).toBe(0); expect(n.topStyle).toBe('shirt');
  });
  it('T-102-4 おまかせは いつも 使える 値', () => {
    for (let i = 0; i < 50; i++) { const r = randomCharacter(defaultCharacter()); expect(normalizeCharacter(r)).toEqual({ ...r }); }
  });
  it('T-102-5 ぼうずと 帽子は 髪の毛なし', () => {
    expect(hasHairStyle('bald')).toBe(false); expect(hasHairStyle('cap')).toBe(false); expect(hasHairStyle('pony')).toBe(true);
  });
});

describe('103 体型', () => {
  it('T-103-1 ふつう・ほそめ。ほそめは 腕の はばが 3/4', () => {
    expect(BODY_TYPES.map((b) => b.key)).toEqual(['normal', 'slim']);
    expect(armScale('slim')).toBe(0.75); expect(armScale('normal')).toBe(1); expect(armScale(undefined)).toBe(1);
  });
});
