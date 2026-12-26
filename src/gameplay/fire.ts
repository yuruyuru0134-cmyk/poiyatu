// 火（87 章）：燃える物にうつり、年れいがたつと消える。雨の空の下では消えやすい（本家と同じ考え）
import { B } from '../core/balance';
import { AIR, block } from '../core/registry';
import type { Rand } from '../core/rng';

const F = B.fire;

/** 燃える物か（名前で決める。原木・板材・葉・羊毛・本だな・草・竹など） */
export function isFlammable(id: number): boolean {
  const d = block(id);
  if (!d || d.fire || d.liquid || d.lava) return false;
  return F.flammable.some((k: string) => d.key.includes(k));
}

type Get = (x: number, y: number, z: number) => number;
const N6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;

/** となりに燃える物があるか */
export function nearFuel(get: Get, x: number, y: number, z: number): boolean {
  return N6.some(([dx, dy, dz]) => isFlammable(get(x + dx, y + dy, z + dz)));
}

/** 火が置けるか：空気で、下が固い物か、となりに燃える物がある */
export function canHoldFire(get: Get, x: number, y: number, z: number): boolean {
  if (get(x, y, z) !== AIR) return false;
  const below = block(get(x, y - 1, z));
  return (!!below && below.solid && !below.fire) || nearFuel(get, x, y, z);
}

export interface FireStep { out: boolean; burn: [number, number, number][]; spread: [number, number, number][] }

/** 1回分の火のふるまい。age＝何回目か、wet＝雨の空の下、spread＝広がってよいか（やさしいモードは広がらない） */
export function fireStep(get: Get, x: number, y: number, z: number, age: number, wet: boolean, spread: boolean, r: Rand): FireStep {
  const res: FireStep = { out: false, burn: [], spread: [] };
  const fuel = nearFuel(get, x, y, z);
  const below = block(get(x, y - 1, z));
  const everlasting = below?.key === 'netherrack' || below?.key === 'magma_block'; // ネザーラックの上の火は消えない（本家と同じ）
  if (!everlasting && ((wet && r() < F.rainOut) || (!fuel && (!below?.solid || age > 3)) || age > F.maxAge + (fuel ? 6 : 0))) { res.out = true; return res; }
  if (!spread) return res;
  for (const [dx, dy, dz] of N6) {
    const nx = x + dx, ny = y + dy, nz = z + dz;
    if (isFlammable(get(nx, ny, nz)) && r() < F.burnChance) res.burn.push([nx, ny, nz]);
  }
  // 近くの空気のマスで、燃える物のとなりへ（上には少し遠くまで。本家も上へ広がりやすい）
  if (r() < F.spreadChance) {
    const tx = x + Math.floor(r() * 3) - 1, ty = y + Math.floor(r() * 4) - 1, tz = z + Math.floor(r() * 3) - 1;
    if (get(tx, ty, tz) === AIR && nearFuel(get, tx, ty, tz)) res.spread.push([tx, ty, tz]);
  }
  return res;
}
