// 38 章 7：場所ごとの BGM（自動作曲）
import { describe, expect, it } from 'vitest';
import { composeSection, pickScene, SCENES, chordTones, type SceneKey } from '../src/audio/compose';

const KEYS = Object.keys(SCENES) as SceneKey[];

describe('T-95 BGM の自動作曲', () => {
  it('どの場面も、同じシードなら同じ曲・メロディは場面の音階の音だけ', () => {
    for (const k of KEYS) {
      const a = composeSection(k, '777', 3), b = composeSection(k, '777', 3);
      expect(a).toEqual(b);
      const sc = SCENES[k];
      expect(a.beats).toBe(sc.prog.length * 2 * sc.meter);
      const allowed = new Set([...sc.mel, ...sc.mode].map((x) => (sc.root + x) % 12));
      const lead = a.notes.filter((n) => n.inst === sc.lead && n.d > 0);
      expect(lead.length, k).toBeGreaterThan(3);
      for (const n of lead) expect(allowed.has(((n.m % 12) + 12) % 12), `${k} ${n.m}`).toBe(true);
      for (const n of a.notes) { expect(n.t).toBeGreaterThanOrEqual(0); expect(n.t).toBeLessThan(a.beats); }
    }
  });

  it('区切りごとに少しずつちがう曲になる', () => {
    const m = (i: number) => composeSection('day', '1', i).notes.filter((n) => n.inst === 'piano' && n.m >= 60).map((n) => n.m).join(',');
    expect(m(0)).not.toBe(m(1));
  });

  it('場所の曲は、しるしのフレーズで始まる（偶数番目の区切り）', () => {
    for (const k of ['ruin', 'city', 'mine', 'sea', 'sky', 'tower'] as SceneKey[]) {
      const sc = SCENES[k];
      const first = composeSection(k, 'x', 0).notes.filter((n) => n.inst === sc.lead).sort((a, b) => a.t - b.t)[0];
      const again = composeSection(k, 'y', 2).notes.filter((n) => n.inst === sc.lead).sort((a, b) => a.t - b.t)[0];
      expect(first.t).toBe(0);
      expect(first.m).toBe(again.m);
    }
  });

  it('和音：triad は3音、fifths は根音と5度', () => {
    expect(chordTones(SCENES.day, 0)).toEqual([60, 64, 67]);
    expect(chordTones(SCENES.ruin, 0)).toEqual([62, 69]);
  });

  it('場面の選び方：遺跡 > 水の中 > 地下 > クリエイティブ > 夜／昼', () => {
    const base = { creative: false, site: null, y: 70, inWater: false, night: false, sea: 62 };
    expect(pickScene(base)).toBe('day');
    expect(pickScene({ ...base, night: true })).toBe('night');
    expect(pickScene({ ...base, y: 30 })).toBe('cave');
    expect(pickScene({ ...base, inWater: true, y: 30 })).toBe('water');
    expect(pickScene({ ...base, creative: true })).toBe('creative');
    for (const s of ['ruin', 'city', 'mine', 'sea', 'sky', 'tower']) expect(pickScene({ ...base, site: s, inWater: true })).toBe(s);
  });
});
