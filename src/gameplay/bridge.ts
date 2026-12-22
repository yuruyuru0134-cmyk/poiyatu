// 足場を横にのばす（47 章）：立っているブロックの横が空中のとき、その横にブロックを置く場所を決める
export interface BridgeSpot { x: number; y: number; z: number }

/**
 * o・d：カメラの位置とタップした方向。feet：立っているブロック（足の下）。
 * 1. タップした方向が下向きなら、足の下のブロックと同じ高さの面に当たる場所のマス
 * 2. だめなら、向いている方向（東西南北で近い方）のとなりのマス
 * どちらも「空いている」「同じ高さの横に固いブロックがある」「足の下から reach マス以内」のときだけ
 */
export function bridgeSpot(
  solidAt: (x: number, y: number, z: number) => boolean,
  freeAt: (x: number, y: number, z: number) => boolean,
  o: [number, number, number], d: [number, number, number],
  feet: [number, number, number], reach: number,
): BridgeSpot | null {
  const [fx, fy, fz] = feet;
  const ok = (x: number, y: number, z: number) => {
    if (y !== fy || !freeAt(x, y, z)) return false;
    if (Math.max(Math.abs(x - fx), Math.abs(z - fz)) > reach) return false;
    return solidAt(x + 1, y, z) || solidAt(x - 1, y, z) || solidAt(x, y, z + 1) || solidAt(x, y, z - 1);
  };
  if (d[1] < -0.05) {
    const t = (fy + 0.5 - o[1]) / d[1];
    if (t > 0) {
      const x = Math.floor(o[0] + d[0] * t), z = Math.floor(o[2] + d[2] * t);
      if (ok(x, fy, z)) return { x, y: fy, z };
    }
  }
  const h = Math.hypot(d[0], d[2]);
  if (h < 1e-6) return null;
  const sx = Math.abs(d[0]) >= Math.abs(d[2]) ? Math.sign(d[0]) : 0;
  const sz = sx === 0 ? Math.sign(d[2]) : 0;
  return ok(fx + sx, fy, fz + sz) ? { x: fx + sx, y: fy, z: fz + sz } : null;
}
