// 流れる溶岩（51 溶岩仕様書）。本家（地上）と同じ決まり
// ・まわりが変わったマスを 30ティック後に調べ直す（水は 5ティック）
// ・上に溶岩 → 落ちる溶岩／横の溶岩の段階＋1（3 まで。源から 3マス先まで流れる）
// ・溶岩は増えない（無限の源は作れない）
// ・水とふれると固まる：源 → 黒曜石、流れ → 丸石。溶岩が下の水へ落ちると、その水は石になる
import { AIR, blockId, block, isLiquid, isSolid } from '../core/registry';
import type { FluidWorld } from './fluid';

export const LAVA = blockId('lava');
export const LAVA_FALLING = blockId('falling_lava');
export const LAVA_FLOW: number[] = [LAVA, blockId('flowing_lava_1'), blockId('flowing_lava_2'), blockId('flowing_lava_3')];
const OBSIDIAN = blockId('obsidian');
const COBBLE = blockId('cobblestone');
const STONE = blockId('stone');

const SIDES = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as const;
const NEAR = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;

export function isLava(id: number): boolean {
  return !!block(id)?.lava;
}
/** 溶岩の段階（源・落ちる溶岩は 0、溶岩でなければ -1） */
export function lavaLevel(id: number): number {
  const l = block(id)?.lava;
  if (!l) return -1;
  return l.falling ? 0 : l.level;
}
const isFlowingLava = (id: number) => isLava(id) && id !== LAVA;

export class LavaSim {
  private due = new Map<string, number>();
  private list: { t: number; x: number; y: number; z: number }[] = [];
  now = 0;

  constructor(private world: FluidWorld, private delay: number, private max = 3) {}

  touch(x: number, y: number, z: number) {
    for (const [dx, dy, dz] of NEAR) this.schedule(x + dx, y + dy, z + dz, this.now + this.delay);
    // 水とふれたら固まるのは、すぐ（本家も流れを待たない）
    for (const [dx, dy, dz] of NEAR) this.harden(x + dx, y + dy, z + dz);
  }

  schedule(x: number, y: number, z: number, t: number) {
    const k = x + ',' + y + ',' + z;
    const cur = this.due.get(k);
    if (cur !== undefined && cur <= t) return;
    this.due.set(k, t);
    this.list.push({ t, x, y, z });
  }

  step(budget: number) {
    this.now++;
    if (!this.list.length) return;
    const keep: typeof this.list = [];
    const ready: typeof this.list = [];
    for (const e of this.list) {
      const k = e.x + ',' + e.y + ',' + e.z;
      if (this.due.get(k) !== e.t) continue;
      if (e.t <= this.now && ready.length < budget) { ready.push(e); this.due.delete(k); }
      else keep.push(e);
    }
    this.list = keep;
    for (const e of ready) this.evaluate(e.x, e.y, e.z);
  }

  pending(): number {
    return this.list.length;
  }

  /** 溶岩のマスが、横か上の水にふれていたら固める。固めたら true */
  harden(x: number, y: number, z: number): boolean {
    const w = this.world;
    const id = w.get(x, y, z);
    if (!isLava(id)) return false;
    const wet = isLiquid(w.get(x, y + 1, z)) || SIDES.some(([dx, , dz]) => isLiquid(w.get(x + dx, y, z + dz)));
    if (!wet) return false;
    w.set(x, y, z, id === LAVA ? OBSIDIAN : COBBLE, true);
    return true;
  }

  evaluate(x: number, y: number, z: number) {
    const w = this.world;
    const id = w.get(x, y, z);
    if (isLava(id) && this.harden(x, y, z)) return;
    // 落ちる溶岩の真下が水なら、その水が石になる
    if (isLava(id) && isLiquid(w.get(x, y - 1, z))) { w.set(x, y - 1, z, STONE, true); return; }
    if (id !== AIR && !isFlowingLava(id)) return;
    let target = AIR;
    if (isLava(w.get(x, y + 1, z))) {
      target = LAVA_FALLING;
    } else {
      let best = 99;
      for (const [dx, , dz] of SIDES) {
        const n = w.get(x + dx, y, z + dz);
        if (!isLava(n)) continue;
        const under = w.get(x + dx, y - 1, z + dz);
        if (!isSolid(under) && !isLava(under)) continue; // 下が空いている溶岩は先に下へ落ちる
        best = Math.min(best, lavaLevel(n) + 1);
      }
      if (best <= this.max) target = LAVA_FLOW[best];
    }
    if (target !== id) w.set(x, y, z, target, true);
  }
}
