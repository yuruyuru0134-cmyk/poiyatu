import { describe, it, expect } from 'vitest';
import ANIMALS from '../src/data/animals.json';
import { item } from '../src/core/registry';
import balance from '../src/data/balance.json';

describe('動物のデータ（29 の 2章）', () => {
  it('T-74：全部の動物に体と頭と4本の足があり、出る地形と落とす物が正しい', () => {
    expect(ANIMALS.length).toBeGreaterThanOrEqual(31);
    expect(ANIMALS.filter((a) => a.move === 'swim').length).toBeGreaterThanOrEqual(8);
    expect(ANIMALS.filter((a) => a.move === 'fly').length).toBeGreaterThanOrEqual(4);
    for (const a of ANIMALS) {
      expect(a.parts.some((p) => p.r === 'body')).toBe(true);
      expect(a.parts.some((p) => p.r === 'head')).toBe(true);
      // 歩く動物は足4本（遺跡の番人・NPC・コケマルは2本足。31 章）、泳ぐ・飛ぶ生き物は足なし（29 の 4章）
      if (a.move === 'walk' || a.move === 'hop') expect(a.parts.filter((p) => p.r === 'leg').length).toBe((a as { site?: string }).site && ['ishimori', 'kokemaru', 'horibe', 'yamimori', 'tonne', 'hakase', 'sabiyoroi', 'gantetsu', 'soranomori', 'haruka'].includes(a.key) || ['masakari', 'honeyumi', 'noppokage', 'kusurimajo', 'shizumi', 'bowgan'].includes(a.key) || a.key.startsWith('mura_') || ['zombie_inoshishi', 'inoshishi', 'kurohone', 'puchinaut', 'tetsu_mamori', 'yuki_bouzu', 'hikarabi', 'koori_hone', 'zombie_murabito', 'youganaruki', 'yobidashi', 'kazemaru', 'kannushi', 'koyaban', 'kaguyahime', 'uchu_hikoushi'].includes(a.key) ? 2 : a.key === 'yatsuashi' ? 8 : a.key.startsWith('purupuru') || a.key.startsWith('magma_') || a.key === 'karagai' ? 0 : 4);
      if (a.move === 'fly') expect(a.parts.filter((p) => p.r === 'wing').length).toBe(2);
      for (const b of a.biomes) expect(['plains', 'forest', 'beach', 'mountain', 'ocean', 'cave']).toContain(b);
      for (const d of a.drops) expect(item(d.item), `${a.key} の ${d.item}`).toBeTruthy();
      expect(a.group[0]).toBeLessThanOrEqual(a.group[1]);
    }
  });
  it('T-76：リバイアサンは体力300、海竜のうろこを落とす。怪獣大決戦は めったに起きない', () => {
    expect(balance.leviathan.hp).toBe(300);
    expect(balance.loot.leviathan[0].item).toBe('kairyu_uroko');
    expect(balance.kaiju.chance).toBeLessThan(balance.dragon.chance);
  });
  it('T-75：トマラゴンは体力200、落とすのは竜のうろこ', () => {
    expect(balance.dragon.hp).toBe(200);
    expect(balance.loot.tomaragon[0].item).toBe('ryu_uroko');
    expect(item('ryu_uroko')).toBeTruthy();
  });
});
