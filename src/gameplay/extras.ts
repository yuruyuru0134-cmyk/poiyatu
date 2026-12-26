// 88〜90 章：作業台・道具・生き物・建物で使う、決まりだけの小さな計算（テストしやすいように game.ts から分けた）
import { B } from '../core/balance';
import { block, blockId, item } from '../core/registry';

type Get = (x: number, y: number, z: number) => number;

/** コンポストに入れたとき、量が1つ増える確率（0＝入れられない）。本家の値に合わせた（葉・種 30%、小麦・リンゴ・カボチャ 65%、パン 85%、ケーキ 100%） */
export function compostChance(key: string): number {
  const C = B.stations.compost.chance as Record<string, number>;
  if (C[key] !== undefined) return C[key];
  if (key.endsWith('leaves')) return C.leaves;
  if (key.endsWith('seeds')) return C.seeds;
  const d = item(key);
  const bd = (() => { try { return block(blockId(key)); } catch { return undefined; } })();
  if (bd?.plant) return C.default;
  if (d?.food) return 0.65;
  return 0;
}

/** ビーコンの土台の段（0〜4）：下の段ほど広い 正方形が、全部 鉱物のブロック（本家と同じ） */
export function beaconLevel(get: Get, x: number, y: number, z: number): number {
  let lv = 0;
  for (let k = 1; k <= 4; k++) {
    for (let dx = -k; dx <= k; dx++) for (let dz = -k; dz <= k; dz++) if (!block(get(x + dx, y - k, z + dz))?.beaconBase) return lv;
    lv = k;
  }
  return lv;
}

/** メイスの上乗せダメージ（本家：はじめの3マスは1マスにつき+4、次の5マスは+2、そのあとは+1） */
export function maceBonus(fall: number): number {
  const a = Math.min(fall, 3), b = Math.min(Math.max(fall - 3, 0), 5), c = Math.max(fall - 8, 0);
  return Math.floor(a * 4 + b * 2 + c);
}

/** カボチャを置いた所の下が ゴーレムの形か。iron＝鉄ブロックの T 字、snow＝雪ブロック2つ。ゴーレムの体のマスを返す */
export function isGolemT(get: Get, x: number, y: number, z: number): { kind: 'tetsu_mamori' | 'yuki_bouzu'; cells: [number, number, number][] } | null {
  const iron = blockId('iron_block'), snow = blockId('snow_block');
  if (get(x, y - 1, z) === snow && get(x, y - 2, z) === snow) return { kind: 'yuki_bouzu', cells: [[x, y, z], [x, y - 1, z], [x, y - 2, z]] };
  if (get(x, y - 1, z) !== iron || get(x, y - 2, z) !== iron) return null;
  for (const [ax, az] of [[1, 0], [0, 1]]) {
    if (get(x + ax, y - 1, z + az) === iron && get(x - ax, y - 1, z - az) === iron) return { kind: 'tetsu_mamori', cells: [[x, y, z], [x, y - 1, z], [x, y - 2, z], [x + ax, y - 1, z + az], [x - ax, y - 1, z - az]] };
  }
  return null;
}

/** ソウルサンドの T 字の まん中の上か（ミツクビを呼ぶ形。上の段 3つ＋下に1つ） */
export function isWitherT(get: Get, x: number, y: number, z: number): [number, number, number][] | null {
  const ss = blockId('soul_sand');
  if (get(x, y, z) !== ss || get(x, y - 1, z) !== ss) return null;
  for (const [ax, az] of [[1, 0], [0, 1]]) if (get(x + ax, y, z + az) === ss && get(x - ax, y, z - az) === ss) return [[x, y, z], [x, y - 1, z], [x + ax, y, z + az], [x - ax, y, z - az]];
  return null;
}
