// 経験値のつぶ（67 章）。倒した敵や掘った鉱石から出て、近くのプレイヤーへ吸いよせられる。本家と同じ決まり（R-160）
import * as THREE from 'three';
import { B } from '../core/balance';

const X = B.xpOrb;
/** 本家のつぶの大きさの区切り（大きい順） */
const SIZES = [2477, 1237, 617, 307, 149, 73, 37, 17, 7, 3, 1];

/** 経験値を、本家と同じ大きさのつぶに分ける */
export function splitXp(total: number): number[] {
  const out: number[] = [];
  let left = Math.floor(total);
  while (left > 0) {
    const v = SIZES.find((s) => s <= left)!;
    out.push(v);
    left -= v;
  }
  return out;
}

/** つぶが1ティックで動く速さ（本家：近いほど速い。距離 0 で最大） */
export function pullSpeed(dist: number): number {
  if (dist >= X.attractRange) return 0;
  const f = 1 - dist / X.attractRange;
  return f * f * X.pullMax;
}

export interface XpOrb { x: number; y: number; z: number; vx: number; vy: number; vz: number; value: number; age: number; mesh: THREE.Mesh }

export class XpOrbs {
  list: XpOrb[] = [];
  private cool = 0;
  private geo = new THREE.BoxGeometry(1, 1, 1);
  private mat = new THREE.MeshBasicMaterial({ color: 0xb8ff3a });
  constructor(private scene: THREE.Scene) {}

  spawn(x: number, y: number, z: number, total: number) {
    for (const v of splitXp(total)) {
      const s = 0.12 + Math.min(0.18, Math.log2(v + 1) * 0.03);
      const mesh = new THREE.Mesh(this.geo, this.mat);
      mesh.scale.setScalar(s);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      this.list.push({ x, y, z, vx: Math.cos(a) * 1.2, vy: 3, vz: Math.sin(a) * 1.2, value: v, age: 0, mesh });
    }
  }

  private remove(o: XpOrb) {
    this.scene.remove(o.mesh);
    this.list.splice(this.list.indexOf(o), 1);
  }

  clear() { for (const o of [...this.list]) this.remove(o); }

  /** 1ティック。つぶを集めたら give(値)。地面は solid(x,y,z) で判定 */
  tick(px: number, py: number, pz: number, solid: (x: number, y: number, z: number) => boolean, give: (v: number) => void) {
    const dt = 1 / B.ticksPerSecond;
    if (this.cool > 0) this.cool--;
    for (const o of [...this.list]) {
      if (++o.age >= X.despawnTicks) { this.remove(o); continue; }
      const dx = px - o.x, dy = py + 0.6 - o.y, dz = pz - o.z;
      const d = Math.hypot(dx, dy, dz);
      if (d < X.pickupRange && o.age >= X.pickupDelay && this.cool === 0) {
        this.cool = X.pickupEvery; give(o.value); this.remove(o); continue;
      }
      const sp = pullSpeed(d);
      if (sp > 0 && d > 0.01) { o.vx += (dx / d) * sp; o.vy += (dy / d) * sp; o.vz += (dz / d) * sp; }
      o.vy -= X.gravity * dt;
      o.vx *= 0.9; o.vz *= 0.9; o.vy *= 0.98;
      const ny = o.y + o.vy * dt;
      if (solid(Math.floor(o.x), Math.floor(ny - 0.1), Math.floor(o.z)) && o.vy < 0) { o.vy = 0; o.y = Math.floor(ny - 0.1) + 1.1; } else o.y = ny;
      const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt;
      if (!solid(Math.floor(nx), Math.floor(o.y), Math.floor(o.z))) o.x = nx; else o.vx = 0;
      if (!solid(Math.floor(o.x), Math.floor(o.y), Math.floor(nz))) o.z = nz; else o.vz = 0;
    }
  }

  /** 描く：ふわふわ上下し、緑と黄色の間で色が変わる */
  frame(time: number) {
    const c = 0.5 + 0.5 * Math.sin(time * 4);
    this.mat.color.setRGB(0.55 + 0.4 * c, 1, 0.2);
    for (const o of this.list) {
      o.mesh.position.set(o.x, o.y + Math.sin(time * 3 + o.age * 0.1) * 0.06, o.z);
      o.mesh.rotation.y = time * 2;
    }
  }
}
