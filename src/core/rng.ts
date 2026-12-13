// シード付きの乱数（同じ元の文字なら、どの端末でも同じ数の並びになる）
import alea from 'alea';

export type Rand = () => number;

export function makeRng(seed: string): Rand {
  return alea(seed) as unknown as Rand;
}

/** 座標などから決まる乱数（チャンクごとの木や鉱石の配置に使う） */
export function rngFor(seed: string, ...parts: (string | number)[]): Rand {
  return makeRng(seed + ':' + parts.join(':'));
}

export function randInt(r: Rand, min: number, max: number): number {
  return min + Math.floor(r() * (max - min + 1));
}
