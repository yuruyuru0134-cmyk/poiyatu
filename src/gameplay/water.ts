// 水の流れ込み（13 の 2.3、2026-12-14 改訂）
// ルールは1つ：「横4方向か上に水があるマスが空いたら、必ず水になる」
// ・壊す／爆発／砂が落ちる／爆弾に火を付ける、どの理由で空いても同じ（世界の変化をすべて見張る）
// ・水になったマスから、つながった海面以下の空間へ、1ティックに上限ぶんずつ広がる（上限で止めない）
import { SEA } from '../core/balance';
import { AIR, isLiquid } from '../core/registry';

export interface WaterWorld {
  get(x: number, y: number, z: number): number;
  set(x: number, y: number, z: number, id: number): void;
}

const TRIGGER = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]; // 横と上（水は下から上へは流れない）
const FLOW = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]; // 横と下へ広がる

export class WaterFlow {
  private checks: [number, number, number][] = [];
  private queue: [number, number, number][] = [];
  private queued = new Set<string>();

  constructor(private world: WaterWorld, private water: number) {}

  /** マスが空気になったら呼ぶ */
  opened(x: number, y: number, z: number) {
    this.checks.push([x, y, z]);
  }

  private push(x: number, y: number, z: number) {
    const k = x + ',' + y + ',' + z;
    if (this.queued.has(k)) return;
    this.queued.add(k);
    this.queue.push([x, y, z]);
  }

  /** 空気か、流れる水（水源で上書きしてよいマス） */
  private open(id: number): boolean {
    return id === AIR || (id !== this.water && isLiquid(id));
  }

  /** 1ティック分。最大 budget マスを水にする。残りは次のティックへ */
  step(budget: number): number {
    const w = this.world;
    for (const [x, y, z] of this.checks) {
      if (!this.open(w.get(x, y, z))) continue;
      if (TRIGGER.some(([dx, dy, dz]) => w.get(x + dx, y + dy, z + dz) === this.water)) this.push(x, y, z);
    }
    this.checks.length = 0;
    let n = 0;
    while (this.queue.length && n < budget) {
      const [x, y, z] = this.queue.shift()!;
      if (!this.open(w.get(x, y, z))) continue;
      w.set(x, y, z, this.water);
      n++;
      for (const [dx, dy, dz] of FLOW) {
        const nx = x + dx, ny = y + dy, nz = z + dz;
        if (ny < 1 || ny > SEA) continue;
        if (this.open(w.get(nx, ny, nz))) this.push(nx, ny, nz);
      }
    }
    if (!this.queue.length) this.queued.clear();
    return n;
  }

  pending(): number {
    return this.queue.length + this.checks.length;
  }
}
