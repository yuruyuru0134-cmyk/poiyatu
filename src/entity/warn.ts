/** 背後の敵の注意（仕様書30 の 1章） */
import balance from '../data/balance.json';

const W = balance.warn;

export interface WarnTarget { kind: string; x: number; y: number; z: number; hostile: boolean }

/** 背中側にいる一番近い敵を返す。side は -1=左うしろ、1=右うしろ、0=真うしろ */
export function behindThreat(px: number, py: number, pz: number, yaw: number, list: WarnTarget[]): { kind: string; side: number } | null {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw); // 前の向き
  const rx = -fz, rz = fx; // 右の向き
  const limit = Math.cos((W.angleDeg * Math.PI) / 180);
  let best: { kind: string; side: number } | null = null, bestD = Infinity;
  for (const m of list) {
    if (!m.hostile) continue;
    const dx = m.x - px, dz = m.z - pz, d = Math.hypot(dx, dz);
    if (d > W.range || d < 0.01 || Math.abs(m.y - py) > W.height) continue;
    if ((dx * fx + dz * fz) / d > limit) continue; // 背中側ではない
    if (d < bestD) {
      bestD = d;
      const r = (dx * rx + dz * rz) / d;
      best = { kind: m.kind, side: Math.abs(r) < 0.2 ? 0 : Math.sign(r) };
    }
  }
  return best;
}
