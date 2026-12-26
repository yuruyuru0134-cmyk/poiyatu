// 画質（28 章）：低・中・高。ページを開いたときに決まる（変えたら次に世界を開いたときから）
import B from '../data/balance.json';

export type QualityName = 'low' | 'mid' | 'high';
export interface Quality { texScale: number; smooth: boolean; renderDistance: number; maxPixelRatio: number; /** 太陽の影（86 章） */ shadows?: boolean }
const KEY = 'poi.quality';

function read(): QualityName {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'low' || v === 'mid' || v === 'high') return v;
  } catch { /* 読めない環境は「中」 */ }
  return autoQuality();
}

/** はじめて開いたとき（78 章）：コア数とメモリで決める。強いスマホ・パソコンは「高」 */
export function autoQuality(cores = navigator.hardwareConcurrency ?? 4, mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 4): QualityName {
  const A = B.graphics.auto;
  if (cores >= A.highCores || (cores >= A.highCoresWithMem && mem >= A.highMem)) return 'high';
  return B.graphics.default as QualityName;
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
