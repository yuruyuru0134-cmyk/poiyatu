// 明るさ（22 の 1章）：空の光とブロックの光（たいまつなど）を 0〜15 で計算する
// チャンクの形を作るたびに、まわり15マスも含めた範囲で計算する（光は最大14マス届くため）
import { CHUNK, HEIGHT } from '../core/balance';
import { AIR, allBlocks } from '../core/registry';
import type { World } from './world';

export const MARGIN = 15;
export const LW = CHUNK + MARGIN * 2; // 計算する範囲の幅

// ブロック番号 → 光を通さないか／自分が出す光
const OPAQUE = new Uint8Array(4096);
const EMIT = new Uint8Array(4096);
for (const b of allBlocks()) {
  OPAQUE[b.id] = (b.solid && !b.transparent) || b.opaqueLight ? 1 : 0; // 遮光ガラスは光を通さない（87 章）
  EMIT[b.id] = b.light;
}

export interface LightGrid {
  sky: Uint8Array;
  block: Uint8Array;
  /** チャンク内の座標（-MARGIN〜CHUNK+MARGIN-1）で明るさを引く */
  at(x: number, y: number, z: number): [number, number];
}

const idx = (x: number, y: number, z: number) => (y * LW + z) * LW + x;

export function computeLight(world: World, cx: number, cz: number): LightGrid {
  const n = LW * LW * HEIGHT;
  const vox = new Uint16Array(n);
  // 3×3 チャンクから、必要な範囲だけ写す
  for (let dz = -1; dz <= 1; dz++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = world.getChunk(cx + dx, cz + dz);
      if (!c) continue;
      for (let lz = 0; lz < CHUNK; lz++) {
        const gz = lz + dz * CHUNK + MARGIN;
        if (gz < 0 || gz >= LW) continue;
        for (let lx = 0; lx < CHUNK; lx++) {
          const gx = lx + dx * CHUNK + MARGIN;
          if (gx < 0 || gx >= LW) continue;
          for (let y = 0; y < HEIGHT; y++) vox[idx(gx, y, gz)] = c.blocks[(y * CHUNK + lz) * CHUNK + lx];
        }
      }
    }
  const sky = new Uint8Array(n);
  const blk = new Uint8Array(n);
  const queue = new Int32Array(n);

  // 空の光：上から下へ、光を通さないブロックに当たるまで 15
  for (let z = 0; z < LW; z++)
    for (let x = 0; x < LW; x++)
      for (let y = HEIGHT - 1; y >= 0; y--) {
        const i = idx(x, y, z);
        if (OPAQUE[vox[i]]) break;
        sky[i] = 15;
      }
  // 横や下へ1マスごとに1ずつ弱くなって広がる（洞窟の入り口あたりが少し明るい）
  let head = 0, tail = 0;
  for (let z = 0; z < LW; z++)
    for (let x = 0; x < LW; x++)
      for (let y = 0; y < HEIGHT; y++) {
        const i = idx(x, y, z);
        if (sky[i] !== 15) continue;
        // まわりに暗い空きマスがあるときだけ、広げる元にする
        if ((x > 0 && sky[i - 1] < 14 && !OPAQUE[vox[i - 1]]) || (x < LW - 1 && sky[i + 1] < 14 && !OPAQUE[vox[i + 1]]) || (z > 0 && sky[i - LW] < 14 && !OPAQUE[vox[i - LW]]) || (z < LW - 1 && sky[i + LW] < 14 && !OPAQUE[vox[i + LW]])) queue[tail++] = i;
      }
  spread(sky, vox, queue, head, tail);

  // ブロックの光
  head = tail = 0;
  for (let i = 0; i < n; i++) {
    const e = EMIT[vox[i]];
    if (e > 0) { blk[i] = e; queue[tail++] = i; }
  }
  if (tail) spread(blk, vox, queue, head, tail);

  return {
    sky,
    block: blk,
    at(x, y, z) {
      if (y >= HEIGHT) return [15, 0];
      if (y < 0) return [0, 0];
      const i = idx(x + MARGIN, y, z + MARGIN);
      return [sky[i], blk[i]];
    },
  };
}

/** 幅優先で光を広げる（1マスごとに -1） */
function spread(L: Uint8Array, vox: Uint16Array, q: Int32Array, head: number, tail: number) {
  const LL = LW * LW;
  const n = L.length;
  while (head < tail) {
    const i = q[head++];
    const v = L[i] - 1;
    if (v <= 0) continue;
    const x = i % LW, z = Math.floor(i / LW) % LW;
    const nb = [x > 0 ? i - 1 : -1, x < LW - 1 ? i + 1 : -1, z > 0 ? i - LW : -1, z < LW - 1 ? i + LW : -1, i >= LL ? i - LL : -1, i + LL < n ? i + LL : -1];
    for (const j of nb) {
      if (j < 0 || L[j] >= v || OPAQUE[vox[j]]) continue;
      L[j] = v;
      if (tail < q.length) q[tail++] = j;
    }
  }
}

/** ある1マスの、だいたいの明るさ（敵が出てよいかの判定用。22 の 3章）
 * 空：そのマスより上に光を通さないブロックがなければ 15、あれば 0
 * ブロック光：近くの光るブロックからの距離（間の壁は考えない） */
export function roughLight(world: World, x: number, y: number, z: number, daylight: number): number {
  let skyLit = true;
  for (let yy = y + 1; yy < HEIGHT; yy++) {
    const id = world.get(x, yy, z);
    if (id !== AIR && OPAQUE[id]) { skyLit = false; break; }
  }
  let b = 0;
  const R = 14;
  for (let dy = -R; dy <= R; dy++)
    for (let dz = -R; dz <= R; dz++)
      for (let dx = -R; dx <= R; dx++) {
        const d = Math.abs(dx) + Math.abs(dy) + Math.abs(dz);
        if (d > R) continue;
        const e = EMIT[world.get(x + dx, y + dy, z + dz)];
        if (e - d > b) b = e - d;
      }
  return Math.max(skyLit ? Math.round(15 * daylight) : 0, b);
}
