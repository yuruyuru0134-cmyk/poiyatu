// 宇宙の 衛星の 重さ（106 章）
// 衛星（浮かぶ島）の まわりでは、足が いつも 衛星の 方を 向く。横の 面や 裏がわも 歩ける。
// しくみ：キャラの「上」を 6つの 向き（±x・±y・±z）の どれかに し、その向きに 合わせて
// 世界を 回した「自分の 向きの 世界」で いつもの 歩き方の 計算を する。
import type { Rock } from '../world/space';

/** 3×3 の 回転（列0＝自分の 右、列1＝自分の 上、列2＝自分の 後ろ が 世界の どの 向きか）。中身は 0 と ±1 だけ */
export type Frame = number[]; // [m00,m01,m02, m10,m11,m12, m20,m21,m22]（行ごと）
export type Up = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';

const F: Record<Up, Frame> = {
  py: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  ny: [-1, 0, 0, 0, -1, 0, 0, 0, 1],
  px: [0, 1, 0, -1, 0, 0, 0, 0, 1],
  nx: [0, -1, 0, 1, 0, 0, 0, 0, 1],
  pz: [1, 0, 0, 0, 0, -1, 0, 1, 0],
  nz: [1, 0, 0, 0, 0, 1, 0, -1, 0],
};
export const frameOf = (u: Up): Frame => F[u];
export const IDENTITY = F.py;

/** 自分の 向きの 世界 → 世界 */
export function toWorld(m: Frame, x: number, y: number, z: number): [number, number, number] {
  return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
}
/** 世界 → 自分の 向きの 世界（回転の 逆＝行と列の 入れかえ） */
export function toLocal(m: Frame, x: number, y: number, z: number): [number, number, number] {
  return [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
}
/** マスの 番号の 変換。向きが 反対の 軸は「-番号-1」（マス b は b〜b+1 を しめる ため） */
export function cellToWorld(m: Frame, x: number, y: number, z: number): [number, number, number] {
  const l = [x, y, z];
  const out: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const s = m[i * 3 + j];
    if (s === 1) out[i] = l[j]; else if (s === -1) out[i] = -l[j] - 1;
  }
  return out;
}
/** 自分の 向きの 世界で ブロックを 読む 入れ物（歩き方の 計算に そのまま わたせる） */
export function frameWorld(get: (x: number, y: number, z: number) => number, m: Frame) {
  if (m === IDENTITY) return { get };
  return { get: (x: number, y: number, z: number) => { const [a, b, c] = cellToWorld(m, x, y, z); return get(a, b, c); } };
}

/** 向き（左右・上下の 角度）→ 見ている 向き（世界） */
export function lookDir(m: Frame, yaw: number, pitch: number): [number, number, number] {
  return toWorld(m, -Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
}
/** 見ている 向き（世界）→ その フレームでの 角度 */
export function anglesFor(m: Frame, d: [number, number, number]): { yaw: number; pitch: number } {
  const [x, y, z] = toLocal(m, d[0], d[1], d[2]);
  const pitch = Math.asin(Math.max(-1, Math.min(1, y)));
  const h = Math.hypot(x, z);
  return { yaw: h < 1e-6 ? 0 : Math.atan2(-x, -z), pitch: Math.max(-1.553, Math.min(1.553, pitch)) };
}

/** 上の 向きが a から b に かわる ときの 回転（90° の 最小の 回転）で v を 回す。かどを こえて 歩くと 前が そのまま 前に なる */
export function turnWith(a: number[], b: number[], v: [number, number, number]): [number, number, number] {
  const k = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (Math.hypot(k[0], k[1], k[2]) < 0.5) return v; // 同じ 向き か 反対（反対は まれ なので 回さない）
  const kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  return [k[1] * v[2] - k[2] * v[1] + k[0] * kv, k[2] * v[0] - k[0] * v[2] + k[1] * kv, k[0] * v[1] - k[1] * v[0] + k[2] * kv];
}

/** 衛星の 中心からの ずれ（上が 平ら・下が とがった 形に 合わせる） */
function rel(r: Rock, x: number, y: number, z: number): [number, number, number] {
  const dy = y - (r.y + 0.5);
  return [x - (r.x + 0.5), dy > 0 ? dy * 1.8 : dy * 0.7, z - (r.z + 0.5)];
}
/** 衛星の 表面までの だいたいの きょり（中なら マイナス） */
export function surfaceDist(r: Rock, x: number, y: number, z: number): number {
  const [a, b, c] = rel(r, x, y, z);
  const s = Math.hypot(a, b, c);
  if (s < 1e-6) return -r.r;
  // 形に 合わせて のばした きょりを、本当の マスの きょりに もどす
  const real = Math.hypot(x - (r.x + 0.5), y - (r.y + 0.5), z - (r.z + 0.5));
  return (s - r.r) * (real / s);
}
/** どの 面に 立つか：中心から いちばん はなれた 軸。今の 向きを 少し ひいきして、かどで ガタガタ しない */
export function upFor(r: Rock, x: number, y: number, z: number, cur: Up | null, keep = 1.15): Up {
  const d = rel(r, x, y, z);
  const names: [Up, Up][] = [['px', 'nx'], ['py', 'ny'], ['pz', 'nz']];
  let best: Up = 'py', bv = -1;
  for (let i = 0; i < 3; i++) {
    const u = d[i] >= 0 ? names[i][0] : names[i][1];
    const v = Math.abs(d[i]) * (u === cur ? keep : 1);
    if (v > bv) { bv = v; best = u; }
  }
  return best;
}
/** いちばん 近い 衛星（重さの とどく はんい field の 中だけ。except は 飛び出した 衛星） */
export function nearestRock(rocks: Rock[], x: number, y: number, z: number, field: number, except: Rock | null = null): Rock | null {
  let best: Rock | null = null, bd = field;
  for (const r of rocks) {
    if (except && r.x === except.x && r.y === except.y && r.z === except.z) continue;
    const d = surfaceDist(r, x, y, z);
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
export const sameRock = (a: Rock | null, b: Rock | null) => !!a && !!b && a.x === b.x && a.y === b.y && a.z === b.z;
