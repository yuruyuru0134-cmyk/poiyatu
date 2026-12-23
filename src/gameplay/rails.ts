// レール（73 章）。置くと となりのレールとつながる向きが自動で決まる（本家と同じ考え方）
// 向き：ns・ew＝まっすぐ、ne/nw/se/sw＝曲がり（つながる2方向）、an/as/ae/aw＝その方向に上る坂
export type Dir = 'n' | 's' | 'e' | 'w';
export const DIRV: Record<Dir, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
export const OPP: Record<Dir, Dir> = { n: 's', s: 'n', e: 'w', w: 'e' };
export type RailShape = 'ns' | 'ew' | 'ne' | 'nw' | 'se' | 'sw' | 'an' | 'as' | 'ae' | 'aw';

/** その形のレールがつながる2方向 */
export function exits(sh: RailShape): [Dir, Dir] {
  if (sh[0] === 'a') { const d = sh[1] as Dir; return [d, OPP[d]]; }
  if (sh === 'ns') return ['n', 's'];
  if (sh === 'ew') return ['e', 'w'];
  return [sh[0] as Dir, sh[1] as Dir];
}

/** 2つの方向から形を決める。1つだけなら そのまっすぐ。up＝その方向の1つ上にレールがある（坂） */
export function shapeFrom(dirs: Dir[], up: Partial<Record<Dir, boolean>> = {}): RailShape {
  const [a, b] = dirs;
  if (!a) return 'ns';
  if (!b || b === OPP[a]) {
    for (const d of [a, b].filter(Boolean) as Dir[]) if (up[d]) return ('a' + d) as RailShape;
    return a === 'n' || a === 's' ? 'ns' : 'ew';
  }
  const ns = [a, b].find((d) => d === 'n' || d === 's')!, ew = [a, b].find((d) => d === 'e' || d === 'w')!;
  return (ns + ew) as RailShape;
}

/** 坂の高さ：形 sh の上で、方向 d に向かって t（0〜1）進んだ所の高さ（0〜1） */
export function slopeY(sh: RailShape, from: Dir, t: number): number {
  if (sh[0] !== 'a') return 0;
  const up = sh[1] as Dir;
  return from === OPP[up] ? t : 1 - t; // 上る向きに進むと 0→1
}
