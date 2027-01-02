// 宇宙を 飛んでいる ときの 向きの かえ方（110 章）
// 画面の「左右」「上下」を そのまま 回す（飛行機の 操縦と 同じ）。
// 上や下を 向きすぎたら 体の「上」を 近い 向きへ 切りかえて、ぐるぐる 回っても 操作が くるわない。
import { B } from '../core/balance';
import { frameOf, lookDir, toWorld, type Frame, type Up } from './spaceGravity';

type V = [number, number, number];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** v を 軸 k（長さ 1）の まわりに th だけ 回す（ロドリゲスの 式） */
export function rotate(v: V, k: V, th: number): V {
  const c = Math.cos(th), s = Math.sin(th), kv = dot(k, v), x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * kv * (1 - c), v[1] * c + x[1] * s + k[1] * kv * (1 - c), v[2] * c + x[2] * s + k[2] * kv * (1 - c)];
}

/** 画面の 上（カメラの 頭の 向き） */
export function camUp(m: Frame, yaw: number, pitch: number): V { return lookDir(m, yaw, pitch + Math.PI / 2); }

/** 画面の 左右に dYaw（左が プラス）、上下に dPitch（上が プラス）だけ 回した あとの 見る向きと 頭の 向き */
export function steer(m: Frame, yaw: number, pitch: number, dYaw: number, dPitch: number): { look: V; up: V } {
  let look = lookDir(m, yaw, pitch), up = camUp(m, yaw, pitch);
  if (dYaw) look = rotate(look, up, dYaw);
  if (dPitch) { const r = norm(cross(look, up)); look = rotate(look, r, dPitch); up = rotate(up, r, dPitch); }
  return { look: norm(look), up: norm(up) };
}

const UPS: Up[] = ['py', 'ny', 'px', 'nx', 'pz', 'nz'];
/** 頭の 向きに いちばん 近い「上」。今の 上から あまり ずれて いなければ かえない */
export function upForHead(head: V, cur: Up, keepCos = B.space.steer.keepCos): Up {
  if (dot(toWorld(frameOf(cur), 0, 1, 0), head) >= keepCos) return cur;
  let best = cur, bd = -2;
  for (const u of UPS) { const d = dot(toWorld(frameOf(u), 0, 1, 0), head); if (d > bd) { bd = d; best = u; } }
  return best;
}

/** 押しつづけた 時間に 合わせて 回る 速さ（はじめは ゆっくり、ねらいやすく） */
export function turnSpeed(heldSec: number): number {
  const S = B.space.steer;
  return S.min + (S.max - S.min) * Math.min(1, Math.max(0, heldSec) / S.rampSec);
}
