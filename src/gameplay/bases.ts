// 拠点（100 章）の 決まり
export interface Base { name: string; x: number; y: number; z: number; yaw: number }

/** 新しい 拠点の 番号：使われていない いちばん 小さい 番号 */
export function nextBaseNum(names: string[], nameOf: (n: number) => string): number {
  let n = 1; while (names.includes(nameOf(n))) n++;
  return n;
}

/** 復活地点の 拠点を 消したら、のこりの うち 最後に 登録した 拠点が 復活地点。のこりが なければ そのまま */
export function spawnAfterRemove(bases: Base[]): Base | null {
  return bases.length ? bases[bases.length - 1] : null;
}
