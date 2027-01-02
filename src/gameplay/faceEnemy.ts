// 敵の ほうを むく ボタン（111 章）
// 見えない 所（うしろ・横・かべの 向こう）に いる 敵でも、ボタン 1つで その ほうへ 体を 回す。
import { B } from '../core/balance';

export interface FaceTarget { x: number; y: number; z: number; h: number; hostile: boolean }

/** 見ている 向き（yaw・pitch は いつもの 決まり：yaw 0 で -z、上が プラス）と 敵への 向きの 角度（ラジアン） */
export function offAngle(px: number, py: number, pz: number, dir: [number, number, number], t: FaceTarget): number {
  const dx = t.x - px, dy = t.y + t.h / 2 - py, dz = t.z - pz, d = Math.hypot(dx, dy, dz) || 1;
  return Math.acos(Math.max(-1, Math.min(1, (dx * dir[0] + dy * dir[1] + dz * dir[2]) / d)));
}

/**
 * どの 敵を むくか：近くの 敵の うち、いま 正面に いない 中で いちばん 近い 敵。
 * 全部 正面に いる ときは いちばん 近い 敵。もう一度 押すと 次の 敵へ 向く（正面の 敵は 外れる から）。
 */
export function pickEnemy<T extends FaceTarget>(px: number, py: number, pz: number, dir: [number, number, number], list: T[]): T | null {
  const F = B.faceEnemy, front = (F.frontDeg * Math.PI) / 180;
  let best: T | null = null, bd = Infinity, near: T | null = null, nd = Infinity;
  for (const t of list) {
    if (!t.hostile) continue;
    const d = Math.hypot(t.x - px, t.y - py, t.z - pz);
    if (d > F.range || d < 0.3) continue;
    if (d < nd) { nd = d; near = t; }
    if (offAngle(px, py, pz, dir, t) > front && d < bd) { bd = d; best = t; }
  }
  return best ?? near;
}

/** 敵の 体の まん中への 向き（長さ 1） */
export function aimDir(px: number, py: number, pz: number, t: FaceTarget): [number, number, number] {
  const dx = t.x - px, dy = t.y + t.h / 2 - py, dz = t.z - pz, d = Math.hypot(dx, dy, dz) || 1;
  return [dx / d, dy / d, dz / d];
}

/** 角度の ちがいを -π〜π に（近い 回り方で 回るため） */
export const angleDiff = (from: number, to: number) => { let d = (to - from) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
