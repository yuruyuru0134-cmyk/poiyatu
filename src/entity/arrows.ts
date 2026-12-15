// 弓の矢（17 の 6章）。重力で少し落ちながら飛び、敵に当たれば消え、ブロックに当たれば刺さって少しあとで消える
import * as THREE from 'three';
import { B } from '../core/balance';
import type { World } from '../world/world';
import type { Mob, Mobs } from './mobs';

interface Arrow { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; stuck: number; mesh: THREE.Group }

export class Arrows {
  list: Arrow[] = [];
  private mat = new THREE.MeshLambertMaterial({ color: 0x8d6639 });
  private tip = new THREE.MeshLambertMaterial({ color: 0xd6d6dc });
  private feather = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 });

  constructor(private scene: THREE.Scene) {}

  shoot(x: number, y: number, z: number, dx: number, dy: number, dz: number, speed: number) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.7), this.mat);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.12), this.tip);
    tip.position.z = -0.38;
    const fe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.16), this.feather);
    fe.position.z = 0.3;
    g.add(shaft, tip, fe);
    this.scene.add(g);
    this.list.push({ x, y, z, vx: dx * speed, vy: dy * speed, vz: dz * speed, age: 0, stuck: 0, mesh: g });
  }

  private remove(a: Arrow) {
    this.scene.remove(a.mesh);
    a.mesh.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.list.splice(this.list.indexOf(a), 1);
  }

  /** 1ティック分。当たった敵を hit で知らせる */
  tick(world: World, mobs: Mobs, hit: (m: Mob, a: { vx: number; vz: number }) => void) {
    const dt = 1 / B.ticksPerSecond;
    for (const a of [...this.list]) {
      a.age++;
      if (a.stuck) { if (++a.stuck > B.arrow.stuckTicks) this.remove(a); continue; }
      if (a.age > B.arrow.maxTicks) { this.remove(a); continue; }
      a.vy -= B.arrow.gravity * dt;
      const len = Math.hypot(a.vx, a.vy, a.vz) * dt;
      const dx = (a.vx * dt) / len, dy = (a.vy * dt) / len, dz = (a.vz * dt) / len;
      const m = mobs.pick(a.x, a.y, a.z, dx, dy, dz, len);
      const b = world.raycast(a.x, a.y, a.z, dx, dy, dz, len);
      if (m && (!b || m.dist < b.dist)) { hit(m.mob, a); this.remove(a); continue; }
      if (b) {
        a.x += dx * b.dist; a.y += dy * b.dist; a.z += dz * b.dist;
        a.stuck = 1;
      } else { a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; }
      a.mesh.position.set(a.x, a.y, a.z);
      a.mesh.lookAt(a.x - a.vx, a.y - a.vy, a.z - a.vz);
    }
  }
}
