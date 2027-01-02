// 地図の 層（109 章）：地上・地下の 断面・ネザーの 断面・宇宙
// 地下と ネザーは 高さ 8マスごとの「断面」（その 高さで 輪切りに した 図）を 覚える
import { B } from '../core/balance';

export type LayerKind = 'over' | 'cave' | 'nether' | 'space';
export interface Layer { kind: LayerKind; band: number }

/** 高さ → 断面の 番号 */
export const bandOf = (y: number) => Math.floor(y / B.map.bandH);
/** 断面の 高さの はんい */
export const bandRange = (band: number): [number, number] => [band * B.map.bandH, band * B.map.bandH + B.map.bandH - 1];
/** 保存や 地図の 名前：地上は ''（今までの 保存と 同じ）、地下は C○、ネザーは N○ */
export function layerKey(l: Layer): string {
  return l.kind === 'over' ? '' : l.kind === 'cave' ? 'C' + l.band : l.kind === 'nether' ? 'N' + l.band : 'S';
}
export function parseLayerKey(k: string): Layer | null {
  if (k === '') return { kind: 'over', band: 0 };
  if (k === 'S') return { kind: 'space', band: 0 };
  const m = /^([CN])(-?\d+)$/.exec(k);
  return m ? { kind: m[1] === 'C' ? 'cave' : 'nether', band: Number(m[2]) } : null;
}
/** 地下に いるか：頭の 上 3マスより 上に かたい 地面が ある（屋根が ある） */
export function underground(surfaceY: number, y: number): boolean { return surfaceY > y + B.map.caveRoof; }

/** 断面の 1点：上から 見て、その 断面の 中で いちばん 上の「空いた 所の 床」。床が 無ければ 岩の かべ（暗い 色） */
export function sliceSample(
  get: (x: number, y: number, z: number) => number, x: number, z: number, band: number,
  isOpen: (id: number) => boolean, isFloor: (id: number) => boolean, color: (id: number) => [number, number, number] | null,
): { r: number; g: number; b: number; h: number; open: boolean } {
  const [lo, hi] = bandRange(band);
  for (let y = hi; y >= lo; y--) {
    const id = get(x, y, z);
    if (!isOpen(id)) continue;
    const below = get(x, y - 1, z);
    if (!isFloor(below) && y > lo) continue;
    const c = color(isFloor(below) ? below : id) ?? [90, 90, 96];
    // 空いた 所は 明るめに（かべと 見分けやすく）
    return { r: Math.min(255, c[0] * 1.15 + 20), g: Math.min(255, c[1] * 1.15 + 20), b: Math.min(255, c[2] * 1.15 + 20), h: y, open: true };
  }
  const W = B.map.wallColor;
  return { r: W[0], g: W[1], b: W[2], h: lo, open: false };
}

/** 地図を ひらいた ときの 層：今 いる 世界と 高さで きめる */
export function layerFor(dim: string, y: number, isUnder: boolean): Layer {
  if (dim === 'space') return { kind: 'space', band: 0 };
  if (dim === 'nether') return { kind: 'nether', band: bandOf(y) };
  if (dim === 'over' && isUnder) return { kind: 'cave', band: bandOf(y) };
  return { kind: 'over', band: 0 };
}
/** ▲（up=1）▼（up=-1）で となりの 層へ。地上の 下は 地下、地下の いちばん 上の 上は 地上 */
export function stepLayer(l: Layer, up: number, playerBand: number): Layer {
  const top = bandOf(127);
  if (l.kind === 'space') return l;
  if (l.kind === 'over') return up < 0 ? { kind: 'cave', band: Math.min(playerBand, top - 1) } : l;
  const b = l.band + up;
  if (l.kind === 'cave' && b > top - 1) return { kind: 'over', band: 0 };
  return { kind: l.kind, band: Math.max(0, Math.min(top, b)) };
}
