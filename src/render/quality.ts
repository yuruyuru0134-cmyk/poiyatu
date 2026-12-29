// 画質（28 章）：低・中・高・最高（95 章：パソコン向け）。ページを開いたときに決まる（変えたら次に世界を開いたときから）
import B from '../data/balance.json';

export type QualityName = 'low' | 'mid' | 'high' | 'ultra';
export interface Quality { texScale: number; smooth: boolean; renderDistance: number; maxPixelRatio: number; /** 太陽の影（86 章） */ shadows?: boolean; /** 95 章：ふちのギザギザを なめらかに・影の細かさ・影の はんい・最初に読む はんい */ antialias?: boolean; shadowSize?: number; shadowRange?: number; loadDistance?: number }
const KEY = 'poi.quality';

const ALIVE = 'poi.alive';
/** 1だん 軽い 画質 */
export function lowerQuality(q: QualityName): QualityName { return q === 'ultra' ? 'high' : q === 'high' ? 'mid' : 'low'; }
/** 前回 遊んでいる 最中に とつぜん 終わったか（101 章）。終わっていたら その時の ようす */
export let crashedBefore: { q: QualityName; heap?: number; chunks?: number; at: number } | null = null;

function read(): QualityName {
  let q: QualityName | null = null;
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'low' || v === 'mid' || v === 'high' || v === 'ultra') q = v;
    const a = localStorage.getItem(ALIVE);
    if (a) {
      // 遊んでいる 最中に 画面が 消えた（メモリ不足で ブラウザが 止めた など）。次からは 1だん 軽く する
      localStorage.removeItem(ALIVE);
      try { crashedBefore = JSON.parse(a); } catch { crashedBefore = { q: q ?? 'mid', at: Date.now() }; }
      const now = q ?? autoQuality();
      q = lowerQuality(now);
      localStorage.setItem(KEY, q);
    }
  } catch { /* 読めない環境は「中」 */ }
  return q ?? autoQuality();
}

/** 遊んでいる しるし（5秒ごと）。止まらずに 終わるときは 消す */
export function markAlive(info: { heap?: number; chunks?: number }) {
  try { localStorage.setItem(ALIVE, JSON.stringify({ q: QUALITY_NAME, at: Date.now(), ...info })); } catch { /* なくても動く */ }
}
export function clearAlive() { try { localStorage.removeItem(ALIVE); } catch { /* なくても動く */ } }

/** はじめて開いたとき（78 章）：コア数とメモリで決める。強いスマホ・パソコンは「高」 */
export function autoQuality(cores = navigator.hardwareConcurrency ?? 4, mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4, pc = isPC()): QualityName {
  const A = B.graphics.auto;
  if (pc && cores >= A.ultraCores) return 'ultra'; // パソコンは「最高」
  if (cores >= A.highCores || (cores >= A.highCoresWithMem && mem >= A.highMem)) return 'high';
  return B.graphics.default as QualityName;
}

/** マウスで使う機械（パソコン）か。タッチの機械は ちがう */
function isPC(): boolean {
  try { return matchMedia('(pointer: fine)').matches && !matchMedia('(pointer: coarse)').matches; } catch { return false; }
}

/** このページで使っている画質 */
export const QUALITY_NAME: QualityName = read();
export const QUALITY: Quality = { ...B.graphics[QUALITY_NAME] };

/** 次に使う画質（保存だけ。反映は次に世界を開いたとき） */
let next: QualityName = QUALITY_NAME;
export const nextQuality = () => next;
export function setNextQuality(q: QualityName) {
  next = q;
  try { localStorage.setItem(KEY, q); } catch { /* 保存できなくても動く */ }
}
