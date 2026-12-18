// BGM の自動作曲（38 の 7章）。音の並びだけを決める（鳴らすのは bgm.ts）
// 場面ごとのルールは src/data/bgm.json。メロディはその場で作る。場所の「しるし」のフレーズもこのゲームのオリジナル
import data from '../data/bgm.json';
import { B } from '../core/balance';
import { rngFor, type Rand } from '../core/rng';

export type SceneKey = keyof typeof data.scenes;
export interface Scene {
  name: string; root: number; tempo: number; meter: number; mode: number[]; mel: number[]; prog: number[];
  harmony: string; lead: string; bass: string; pad: string | null; arp: string | null; perc: string | null;
  density: number; gap: number; motif?: string;
}
/** 1つの音。t・d は拍、m は MIDI の音の高さ（60＝ド）、v は強さ 0〜1 */
export interface Note { t: number; d: number; m: number; inst: string; v: number }

export const SCENES = data.scenes as Record<SceneKey, Scene>;
const MOTIFS = data.motifs as unknown as Record<string, [number, number][]>;

/** 音階の n 番目の音（はみ出したら 1オクターブ上・下へ） */
function stepTone(root: number, scale: number[], n: number): number {
  const L = scale.length;
  return root + scale[((n % L) + L) % L] + 12 * Math.floor(n / L);
}

const inScale = (sc: Scene, m: number) => sc.mode.includes((((m - sc.root) % 12) + 12) % 12);

/** 和音の音（triad＝1・3・5 番目、fifths＝根音と5度） */
export function chordTones(sc: Scene, deg: number): number[] {
  if (sc.harmony === 'fifths') {
    // 根音と、5度（半音7つ上）にいちばん近い音階の音
    const r = stepTone(sc.root, sc.mode, deg);
    let best = r + 7;
    for (let k = 1; k <= sc.mode.length; k++) { const m = stepTone(sc.root, sc.mode, deg + k); if (Math.abs(m - r - 7) < Math.abs(best - r - 7) || best === r + 7 && !inScale(sc, r + 7)) best = m; }
    return [r, inScale(sc, r + 7) ? r + 7 : best];
  }
  return [0, 2, 4].map((k) => stepTone(sc.root, sc.mode, deg + k));
}

/** メロディに使える音の一覧（root から上に 1オクターブ半ほど） */
function melRange(sc: Scene): number[] {
  const out: number[] = [];
  for (let n = 0; n < sc.mel.length * 3; n++) {
    const m = stepTone(sc.root, sc.mel, n);
    if (m >= sc.root && m <= sc.root + 19) out.push(m);
  }
  return out;
}

const nearestIdx = (list: number[], m: number) => list.reduce((bi, x, i) => (Math.abs(x - m) < Math.abs(list[bi] - m) ? i : bi), 0);

/** 1小節ぶんのメロディ（強い拍は和音の音に寄せる） */
function leadBar(r: Rand, sc: Scene, range: number[], start: number, chord: number[], from: number): { notes: Note[]; last: number } {
  const notes: Note[] = [];
  const steps = sc.meter * 2;
  let idx = from;
  let open: Note | null = null;
  for (let s = 0; s < steps; s++) {
    const beat = s / 2;
    const strong = s === 0 || (sc.meter === 4 && s === 4);
    if (r() < sc.density * (strong ? 1.3 : 0.75)) {
      idx = Math.max(0, Math.min(range.length - 1, idx + Math.round((r() - 0.5) * 4)));
      let m = range[idx];
      if (strong) {
        const target = chord.map((c) => { let x = c; while (x < sc.root) x += 12; while (x > sc.root + 19) x -= 12; return x; });
        m = target[nearestIdx(target, m)];
        idx = nearestIdx(range, m);
      }
      open = { t: start + beat, d: 0.5, m, inst: sc.lead, v: strong ? 0.75 : 0.55 + r() * 0.15 };
      notes.push(open);
    } else if (open) open.d += 0.5;
  }
  return { notes, last: idx };
}

/** 場所の「しるし」のフレーズ */
function motifNotes(sc: Scene, start: number): Note[] {
  const out: Note[] = [];
  let t = start;
  for (const [n, d] of MOTIFS[sc.motif!] ?? []) {
    out.push({ t, d, m: stepTone(sc.root, sc.mel, n), inst: sc.lead, v: 0.8 });
    t += d;
  }
  return out;
}

function percBar(r: Rand, sc: Scene, bar: number, start: number): Note[] {
  const out: Note[] = [];
  const rnd = (n: number, inst: string, lo: number, v: number) => {
    for (let i = 0; i < n; i++) out.push({ t: start + Math.floor(r() * sc.meter * 2) / 2, d: 0.5, m: lo + Math.floor(r() * 12), inst, v });
  };
  switch (sc.perc) {
    case 'taiko': out.push({ t: start, d: 1, m: 40, inst: 'taiko', v: 0.8 }); if (bar % 2) out.push({ t: start + 3.5, d: 0.5, m: 43, inst: 'taiko', v: 0.45 }); break;
    case 'drip': rnd(r() < 0.6 ? 1 : 2, 'drip', sc.root + 36, 0.4); break;
    case 'bubble': rnd(2 + Math.floor(r() * 2), 'bubble', sc.root + 24, 0.3); break;
    case 'anvil': if (bar % 2 === 0) out.push({ t: start, d: 0.5, m: 96, inst: 'anvil', v: 0.4 }); break;
    case 'toll': if (bar % 2 === 0) out.push({ t: start, d: sc.meter * 2, m: sc.root - 12, inst: 'bell', v: 0.5 }); break;
  }
  return out;
}

/** 1区切り（和音の進みを2回＝ふつう8小節）を作る。index が同じなら毎回同じ曲になる */
export function composeSection(key: SceneKey, seed: string, index: number): { beats: number; notes: Note[] } {
  const sc = SCENES[key];
  const r = rngFor('bgm', seed, key, index);
  const bars = sc.prog.length * 2;
  const range = melRange(sc);
  const notes: Note[] = [];
  let idx = Math.floor(range.length / 3);
  const kept: Note[][] = [];
  const motif = sc.motif && index % 2 === 0 ? motifNotes(sc, 0) : [];
  const motifBars = Math.ceil(motif.reduce((a, n) => a + n.d, 0) / sc.meter);
  notes.push(...motif);
  for (let b = 0; b < bars; b++) {
    const start = b * sc.meter;
    const chord = chordTones(sc, sc.prog[b % sc.prog.length]);
    // 低い音
    const low = chord[0] - (chord[0] >= 50 ? 24 : 12);
    if (sc.bass === 'drone') notes.push({ t: start, d: sc.meter, m: low, inst: 'drone', v: 0.5 });
    else if (sc.meter === 3) {
      notes.push({ t: start, d: 1, m: low, inst: sc.bass, v: 0.6 });
      for (const k of [1, 2]) notes.push({ t: start + k, d: 0.8, m: chord[k] - 12, inst: sc.bass, v: 0.35 });
    } else {
      notes.push({ t: start, d: 2, m: low, inst: sc.bass, v: 0.55 });
      notes.push({ t: start + 2, d: 2, m: chord[chord.length - 1] - (chord[0] >= 50 ? 24 : 12), inst: sc.bass, v: 0.4 });
    }
    if (sc.pad) for (const m of chord) notes.push({ t: start, d: sc.meter, m: m - 12, inst: sc.pad, v: 0.3 });
    if (sc.arp) chord.concat(chord.map((m) => m + 12)).slice(0, sc.meter * 2).forEach((m, i) => notes.push({ t: start + i / 2, d: 1, m, inst: sc.arp!, v: 0.3 }));
    notes.push(...percBar(r, sc, b, start));
    // メロディ：しるしのフレーズの小節は空ける。3・4小節目は1・2小節目のくり返し（和音に合わせ直す）
    if (b < motifBars) continue;
    if (b === bars - 1) { notes.push({ t: start, d: sc.meter, m: chord.map((c) => { let x = c; while (x < sc.root) x += 12; return x; })[0], inst: sc.lead, v: 0.6 }); continue; }
    const half = sc.prog.length / 2;
    if (b % sc.prog.length >= half && kept[b - half]) {
      for (const n of kept[b - half]) {
        const target = chord.map((c) => { let x = c; while (x < sc.root) x += 12; return x; });
        const m = n.t % sc.meter === 0 ? target[nearestIdx(target, n.m)] : n.m;
        notes.push({ ...n, t: n.t + half * sc.meter, m });
      }
      continue;
    }
    const lb = leadBar(r, sc, range, start, chord, idx);
    idx = lb.last;
    kept[b] = lb.notes;
    notes.push(...lb.notes);
  }
  return { beats: bars * sc.meter, notes };
}

/** 今の場所で流す場面を決める（38 の 7章） */
export function pickScene(o: { creative: boolean; site: string | null; y: number; inWater: boolean; night: boolean; sea: number }): SceneKey {
  if (o.site && o.site in SCENES) return o.site as SceneKey;
  if (o.inWater) return 'water';
  if (o.y < o.sea - B.bgm.caveBelowSea) return 'cave';
  if (o.creative) return 'creative';
  return o.night ? 'night' : 'day';
}
