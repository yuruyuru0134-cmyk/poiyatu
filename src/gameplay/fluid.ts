// 流れる水（15 水・川・滝仕様書 3章）
// ・まわりが変わったマスを「5ティック後」に調べ直す。水源は変えない
// ・海面以下で横か上に水源があれば、海のルール（water.ts、埋め尽くす）にまかせる
// ・上に水 → 落ちる水／横に水源2つ＋下が固い → 水源／それ以外は横の水の段階＋1（7 まで）
import { AIR, blockId, isLiquid, isSolid, block } from '../core/registry';

export const SOURCE = blockId('water');
export const FALLING = blockId('falling_water');
/** FLOW[L] = 段階 L の流れる水（1〜7） */
export const FLOW: number[] = [0, 1, 2, 3, 4, 5, 6, 7].map((l) => (l === 0 ? SOURCE : blockId(`flowing_water_${l}`)));
const MAX = 7;

export interface FluidWorld {
  get(x: number, y: number, z: number): number;
  set(x: number, y: number, z: number, id: number, natural?: boolean): void;
}

const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const;
const NEAR = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;

/** 流れる水の段階（水源・落ちる水は 0、水でなければ -1） */
export function levelOf(id: number): number {
  const l = block(id)?.liquid;
  if (!l) return -1;
  return l.falling ? 0 : l.level;
}
const isFlowing = (id: number) => isLiquid(id) && id !== SOURCE;

export class FluidSim {
  /** 調べる予定：key → 調べるティック */
  private due = new Map<string, number>();
  private list: { t: number; x: number; y: number; z: number }[] = [];
  now = 0;

  constructor(
    private world: FluidWorld,
    private sea: number,
    private delay: number,
    private seaFill: (x: number, y: number, z: number) => void,
  ) {}

  /** (x,y,z) が変わった：そのマスと隣を、少し後に調べ直す */
  touch(x: number, y: number, z: number) {
    for (const [dx, dy, dz] of NEAR) this.schedule(x + dx, y + dy, z + dz, this.now + this.delay);
  }

  schedule(x: number, y: number, z: number, t: number) {
    const k = x + ',' + y + ',' + z;
    const cur = this.due.get(k);
    if (cur !== undefined && cur <= t) return;
    this.due.set(k, t);
    this.list.push({ t, x, y, z });
  }

  /** 1ティック分。調べるマスは最大 budget 個（あふれたら次のティックへ） */
  step(budget: number) {
    this.now++;
    if (!this.list.length) return;
    const keep: typeof this.list = [];
    const ready: typeof this.list = [];
    for (const e of this.list) {
      const k = e.x + ',' + e.y + ',' + e.z;
      if (this.due.get(k) !== e.t) continue; // もっと早い予定に置きかわった
      if (e.t <= this.now && ready.length < budget) { ready.push(e); this.due.delete(k); }
      else keep.push(e);
    }
    this.list = keep;
    for (const e of ready) this.evaluate(e.x, e.y, e.z);
  }

  pending(): number {
    return this.list.length;
  }

  /** そのマスが次にどうなるか決める */
  evaluate(x: number, y: number, z: number) {
    const w = this.world;
    const id = w.get(x, y, z);
    if (id !== AIR && !isFlowing(id)) return;
    // 1. 海のルールが先
    if (y <= this.sea && (w.get(x, y + 1, z) === SOURCE || SIDES.some(([dx, , dz]) => w.get(x + dx, y, z + dz) === SOURCE))) {
      this.seaFill(x, y, z);
      return;
    }
    let target = AIR;
    if (isLiquid(w.get(x, y + 1, z))) {
      target = FALLING; // 2. 上に水
    } else {
      let sources = 0;
      let best = 99;
      for (const [dx, , dz] of SIDES) {
        const n = w.get(x + dx, y, z + dz);
        if (!isLiquid(n)) continue;
        if (n === SOURCE) sources++;
        const under = w.get(x + dx, y - 1, z + dz);
        // 下が空いている水は、先に下へ落ちるので横へは広がらない
        if (!isSolid(under) && under !== SOURCE) continue;
        best = Math.min(best, levelOf(n) + 1);
      }
      const below = w.get(x, y - 1, z);
      if (sources >= 2 && (isSolid(below) || below === SOURCE)) target = SOURCE; // 3. 無限水源
      else if (best <= MAX) target = FLOW[best]; // 4.
    }
    if (target !== id) w.set(x, y, z, target, true);
  }
}

/** そのマスの水流の向き（15 の 4章）。[横x, 下向き(-1), 横z] */
export function flowAt(world: { get(x: number, y: number, z: number): number }, x: number, y: number, z: number): [number, number, number] {
  const id = world.get(x, y, z);
  if (!isFlowing(id)) return [0, 0, 0];
  if (id === FALLING) return [0, -1, 0];
  const L = levelOf(id);
  let fx = 0, fz = 0;
  for (const [dx, , dz] of SIDES) {
    const n = world.get(x + dx, y, z + dz);
    if (isLiquid(n)) {
      const nl = n === FALLING ? -1 : levelOf(n);
      if (n === FALLING || nl > L) { fx += dx; fz += dz; } else if (nl < L) { fx -= dx; fz -= dz; }
    } else if (n === AIR && !isSolid(world.get(x + dx, y - 1, z + dz))) { fx += dx * 2; fz += dz * 2; }
  }
  const len = Math.hypot(fx, fz);
  return len ? [fx / len, 0, fz / len] : [0, 0, 0];
}
