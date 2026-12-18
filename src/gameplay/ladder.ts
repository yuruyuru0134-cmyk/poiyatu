// はしごの置き場所（39 の 2章）
export type Wall = 'n' | 's' | 'e' | 'w';
/** かべの向き → そのかべのブロックへの向き（n＝北＝-z） */
export const WALL_DIR: Record<Wall, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

export interface LadderSpot { x: number; y: number; z: number; key: string }

/** タップした面から、はしごを置くマスとブロックの種類を決める。置けなければ null */
export function ladderPlacement(
  solidAt: (x: number, y: number, z: number) => boolean,
  hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number },
  yaw: number,
): LadderSpot | null {
  const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
  // 横の面：タップしたブロックがかべ
  if (hit.ny === 0) {
    const want: [number, number] = [-hit.nx, -hit.nz];
    const w = (Object.keys(WALL_DIR) as Wall[]).find((k) => WALL_DIR[k][0] === want[0] && WALL_DIR[k][1] === want[1])!;
    return solidAt(hit.x, hit.y, hit.z) ? { x, y, z, key: 'ladder_' + w } : null;
  }
  // 床・天井：向いている方のかべから順にさがす
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const order = (Object.keys(WALL_DIR) as Wall[]).sort((a, b) => (WALL_DIR[b][0] * fx + WALL_DIR[b][1] * fz) - (WALL_DIR[a][0] * fx + WALL_DIR[a][1] * fz));
  for (const w of order) {
    const [dx, dz] = WALL_DIR[w];
    if (solidAt(x + dx, y, z + dz)) return { x, y, z, key: 'ladder_' + w };
  }
  return null;
}
