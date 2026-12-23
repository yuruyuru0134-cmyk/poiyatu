// となりとつながるブロック（59 章）：フェンス・塀・ガラス板・柵の門・トラップドア
// 形は「となりの4マス」で決まる。見た目の箱とぶつかる箱を、1/16 マス単位で返す
import { block, collisionBoxes } from '../core/registry';

export type ConnectKind = 'fence' | 'wall' | 'pane' | 'gate' | 'trapdoor';
type Get = (x: number, y: number, z: number) => number;
const DIRS = [['n', 0, -1], ['s', 0, 1], ['e', 1, 0], ['w', -1, 0]] as const;

/** このブロックの方へ、となりがつながるか */
function joins(kind: ConnectKind, nid: number, dir: 'n' | 's' | 'e' | 'w'): boolean {
  const d = block(nid);
  if (!d) return false;
  const c = d.connect;
  if (kind === 'fence' && (c === 'fence' || c === 'gate')) return c !== 'gate' || gateAxisOk(d.gateAxis, dir);
  if (kind === 'wall' && c === 'wall') return true;
  if (kind === 'pane' && c === 'pane') return true;
  // 中身のつまった ふつうのブロックには、どれもつながる（本家と同じ）
  return d.solid && !d.transparent && !d.shape && !c;
}
const gateAxisOk = (axis: 'x' | 'z' | undefined, dir: string) => (axis === 'x' ? dir === 'e' || dir === 'w' : dir === 'n' || dir === 's');

/** つながっている向き */
export function connections(get: Get, x: number, y: number, z: number, kind: ConnectKind): Set<string> {
  const out = new Set<string>();
  for (const [d, dx, dz] of DIRS) if (joins(kind, get(x + dx, y, z + dz), d)) out.add(d);
  return out;
}

// 腕の箱：向きごとに、真ん中の柱から外へ（1/16 マス）
function arm(d: string, w0: number, w1: number, y0: number, y1: number, inner: number): number[] {
  if (d === 'n') return [w0, y0, 0, w1, y1, inner];
  if (d === 's') return [w0, y0, 16 - inner, w1, y1, 16];
  if (d === 'e') return [16 - inner, y0, w0, 16, y1, w1];
  return [0, y0, w0, inner, y1, w1];
}

/** 見た目の箱 */
export function visualBoxes(get: Get, x: number, y: number, z: number, id: number): number[][] {
  const d = block(id);
  if (!d?.connect) return [];
  switch (d.connect) {
    case 'fence': {
      const c = connections(get, x, y, z, 'fence');
      const out = [[6, 0, 6, 10, 16, 10]];
      for (const k of c) out.push(arm(k, 7, 9, 12, 15, 6), arm(k, 7, 9, 6, 9, 6));
      return out;
    }
    case 'wall': {
      const c = connections(get, x, y, z, 'wall');
      const out = [[4, 0, 4, 12, 16, 12]];
      for (const k of c) out.push(arm(k, 5, 11, 0, 14, 4));
      return out;
    }
    case 'pane': {
      const c = connections(get, x, y, z, 'pane');
      const out = [[7, 0, 7, 9, 16, 9]];
      for (const k of c) out.push(arm(k, 7, 9, 0, 16, 7));
      // どこともつながっていなければ、十字にのばす（本家と同じ）
      if (!c.size) for (const k of ['n', 's', 'e', 'w']) out.push(arm(k, 7, 9, 0, 16, 7));
      return out;
    }
    case 'gate': {
      const open = !!d.door?.open;
      const ax = d.gateAxis === 'x';
      const posts = ax ? [[0, 5, 7, 2, 16, 9], [14, 5, 7, 16, 16, 9]] : [[7, 5, 0, 9, 16, 2], [7, 5, 14, 9, 16, 16]];
      if (open) return [...posts, ...(ax ? [[0, 6, 9, 2, 15, 16], [14, 6, 9, 16, 15, 16]] : [[9, 6, 0, 16, 15, 2], [9, 6, 14, 16, 15, 16]])];
      return [...posts, ...(ax ? [[2, 6, 7, 14, 9, 9], [2, 12, 7, 14, 15, 9]] : [[7, 6, 2, 9, 9, 14], [7, 12, 2, 9, 15, 14]])];
    }
    case 'trapdoor': {
      if (!d.door?.open) return [[0, 0, 0, 16, 3, 16]];
      const side = d.trapSide ?? 'n';
      return [side === 'n' ? [0, 0, 0, 16, 16, 3] : side === 's' ? [0, 0, 13, 16, 16, 16] : side === 'e' ? [13, 0, 0, 16, 16, 16] : [0, 0, 0, 3, 16, 16]];
    }
  }
  return [];
}

/** ぶつかる箱（マス内 0〜1。上へはみ出してよい）。フェンス・塀・閉じた門は 1.5マスの高さ（本家と同じ） */
export function collisionBoxesAt(get: Get, x: number, y: number, z: number, id: number): number[][] | null {
  const d = block(id);
  if (!d?.connect) return collisionBoxes(id);
  let boxes: number[][];
  switch (d.connect) {
    case 'fence': {
      const c = connections(get, x, y, z, 'fence');
      boxes = [[6, 0, 6, 10, 24, 10], ...[...c].map((k) => arm(k, 6, 10, 0, 24, 6))];
      break;
    }
    case 'wall': {
      const c = connections(get, x, y, z, 'wall');
      boxes = [[4, 0, 4, 12, 24, 12], ...[...c].map((k) => arm(k, 5, 11, 0, 24, 4))];
      break;
    }
    case 'gate':
      if (d.door?.open) return null;
      boxes = [d.gateAxis === 'x' ? [0, 0, 6, 16, 24, 10] : [6, 0, 0, 10, 24, 16]];
      break;
    default:
      boxes = visualBoxes(get, x, y, z, id);
  }
  return boxes.map((b) => b.map((n) => n / 16));
}
