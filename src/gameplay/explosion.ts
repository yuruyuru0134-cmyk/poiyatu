// 爆発の計算（13 の 4.3）。本家の方式を参考にした「見えない線（レイ）」方式
// ・立方体を 16×16×16 に区切った外側の点へ 1352本の線を伸ばす
// ・各線は「威力 ×（0.7〜1.3）」の強さで始まり、0.3マス進むごとに弱くなる
// ・通ったブロックの爆発耐性の分だけさらに弱くなり、強さが残っている間に通ったブロックは壊れる
import { B } from '../core/balance';
import { AIR, block, isLiquid } from '../core/registry';
import type { Rand } from '../core/rng';

const G = B.explosion.rayGrid;
/** 1352本の線の向き（一度だけ計算） */
export const RAY_DIRS: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  for (let i = 0; i < G; i++)
    for (let j = 0; j < G; j++)
      for (let k = 0; k < G; k++) {
        if (i !== 0 && i !== G - 1 && j !== 0 && j !== G - 1 && k !== 0 && k !== G - 1) continue;
        let x = (i / (G - 1)) * 2 - 1;
        let y = (j / (G - 1)) * 2 - 1;
        let z = (k / (G - 1)) * 2 - 1;
        const l = Math.hypot(x, y, z);
        out.push([x / l, y / l, z / l]);
      }
  return out;
})();

export interface BlockGetter {
  get(x: number, y: number, z: number): number;
}

/** 壊れるブロックの座標を返す（中身は変えない）。水の中の爆発は地形を壊さない */
export function computeExplosion(world: BlockGetter, cx: number, cy: number, cz: number, power: number, rand: Rand, waterId: number): [number, number, number][] {
  const wet = (id: number) => id === waterId || isLiquid(id);
  if (wet(world.get(Math.floor(cx), Math.floor(cy), Math.floor(cz)))) return [];
  const step = B.explosion.step;
  const hit = new Set<string>();
  const out: [number, number, number][] = [];
  for (const [dx, dy, dz] of RAY_DIRS) {
    let strength = power * (B.explosion.minMul + rand() * (B.explosion.maxMul - B.explosion.minMul));
    let x = cx, y = cy, z = cz;
    while (strength > 0) {
      const bx = Math.floor(x), by = Math.floor(y), bz = Math.floor(z);
      const id = world.get(bx, by, bz);
      if (id !== AIR) {
        const def = block(id);
        const res = def ? def.blastResistance : 0;
        if (res < 0) break; // 爆発で壊れない（岩盤）
        strength -= (res + 0.3) * step;
        if (strength > 0) {
          const k = bx + ',' + by + ',' + bz;
          if (!hit.has(k) && !wet(id)) {
            hit.add(k);
            out.push([bx, by, bz]);
          }
        }
      }
      x += dx * step;
      y += dy * step;
      z += dz * step;
      strength -= B.explosion.airLoss;
    }
  }
  return out;
}
