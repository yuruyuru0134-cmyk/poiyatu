// 弓の矢（17 の 6章）と、投げた骨（25 の 1章）。重力で落ちながら飛び、敵に当たれば消える。
// 矢はブロックに刺さって少しあとで消え、骨は地面に落ちて拾える物になる
import * as THREE from 'three';
import { B } from '../core/balance';
import { block } from '../core/registry';
import type { World } from '../world/world';
import type { Mob, Mobs } from './mobs';

export interface Arrow { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; stuck: number; mesh: THREE.Group; kind: 'arrow' | 'bone' | 'trident' | 'snowball' | 'warp' | 'splash' | 'crystal' | 'wind'; damage: number; gravity: number; /** 投げたトライデントの丈夫さなど（54 章） */ extra?: import('../gameplay/inventory').ItemExtra; /** 拾える矢か（54 章） */ pickup?: boolean; /** 忠誠の段階と、もどっている途中か（55 の 2章） */ loyal?: number; returning?: boolean; /** 投げたトライデントの強化（召雷・串刺し） */ channel?: boolean; impale?: number; /** 投げるくすりの中身（76 章） */ potion?: string }

export class Arrows {
  list: Arrow[] = [];
  private mat = new THREE.MeshLambertMaterial({ color: 0x8d6639 });
  private tip = new THREE.MeshLambertMaterial({ color: 0xd6d6dc });
  private feather = new THREE.MeshLambertMaterial({ color: 0xf2f2f2 });
  private boneMat = new THREE.MeshLambertMaterial({ color: 0xeee6d2 });
  private prong = new THREE.MeshLambertMaterial({ color: 0x4fb8a8 });
  private snowMat = new THREE.MeshLambertMaterial({ color: 0xf4f8ff });
  private warpMat = new THREE.MeshLambertMaterial({ color: 0x3aa890, emissive: 0x103a30 });

  /** 忠誠のトライデントがもどる先（プレイヤーの胸。毎ティック ゲーム側で合わせる） */
  home = { x: 0, y: 0, z: 0 };
  constructor(private scene: THREE.Scene) {}

  /** 骨を投げる（25 の 1章）：くるくる回りながら山なりに飛ぶ */
  throwBone(x: number, y: number, z: number, dx: number, dy: number, dz: number, speed: number, damage: number) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.42), this.boneMat);
    g.add(shaft);
    for (const z0 of [-0.22, 0.22]) for (const x0 of [-0.05, 0.05]) {
      const knob = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), this.boneMat);
      knob.position.set(x0, 0, z0);
      g.add(knob);
    }
    this.scene.add(g);
    this.list.push({ x, y, z, vx: dx * speed, vy: dy * speed + B.bone.lift, vz: dz * speed, age: 0, stuck: 0, mesh: g, kind: 'bone', damage, gravity: B.bone.gravity });
  }

  shoot(x: number, y: number, z: number, dx: number, dy: number, dz: number, speed: number, damage = 6, pickup = false) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.7), this.mat);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.12), this.tip);
    tip.position.z = -0.38;
    const fe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.16), this.feather);
    fe.position.z = 0.3;
    g.add(shaft, tip, fe);
    this.scene.add(g);
    this.list.push({ x, y, z, vx: dx * speed, vy: dy * speed, vz: dz * speed, age: 0, stuck: 0, mesh: g, kind: 'arrow', damage, gravity: B.arrow.gravity, pickup });
  }

  /** トライデントを投げる（54 章）。刺さった所・当たった所に落ちて、拾えばもどる */
  throwTrident(x: number, y: number, z: number, dx: number, dy: number, dz: number, speed: number, damage: number, extra?: Arrow['extra'], opt: { loyal?: number; channel?: boolean; impale?: number } = {}) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.1), this.prong);
    g.add(shaft);
    for (const x0 of [-0.1, 0, 0.1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, x0 === 0 ? 0.3 : 0.22), this.prong);
      p.position.set(x0, 0, -0.62);
      g.add(p);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.04), this.prong);
    bar.position.z = -0.5;
    g.add(bar);
    this.scene.add(g);
    this.list.push({ x, y, z, vx: dx * speed, vy: dy * speed, vz: dz * speed, age: 0, stuck: 0, mesh: g, kind: 'trident', damage, gravity: B.arrow.gravity, extra, ...opt });
  }

  /** 雪玉を投げる（63 章）。当たるか ぶつかると くだける */
  /** 投げるくすり（76 章） */
  throwSplash(x: number, y: number, z: number, dx: number, dy: number, dz: number, speed: number, potion: string, color: number) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), new THREE.MeshLambertMaterial({ color })));
    this.scene.add(m);
    this.list.push({ x, y, z, vx: dx * speed, vy: dy * speed + 2, vz: dz * speed, age: 0, stuck: 0, mesh: m, kind: 'splash', damage: 0, gravity: B.arrow.gravity, potion });
  }

  /** 風の玉（90 章）：当たった所で 風がはじける */
  throwWind(x: number, y: number, z: number, dx: number, dy: number, dz: number, speed: number) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.8 })));
    this.scene.add(m);
    this.list.push({ x, y, z, vx: dx * speed, vy: dy * speed, vz: dz * speed, age: 0, stuck: 0, mesh: m, kind: 'wind', damage: 1, gravity: 0 });
  }

  throwSnowball(x: number, y: number, z: number, dx: number, dy: number, dz: number, speed: number, warp = false) {
    const m = new THREE.Group();
    m.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), warp ? this.warpMat : this.snowMat));
    this.scene.add(m);
    this.list.push({ x, y, z, vx: dx * speed, vy: dy * speed, vz: dz * speed, age: 0, stuck: 0, mesh: m, kind: warp ? 'warp' : 'snowball', damage: 0, gravity: warp ? B.warpDama.gravity : B.arrow.gravity });
  }

  private remove(a: Arrow) {
    this.scene.remove(a.mesh);
    a.mesh.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.list.splice(this.list.indexOf(a), 1);
  }

  /** 1ティック分。当たった敵を hit で知らせる */
  /** 忠誠：当たった・刺さったトライデントを、もどる動きに切りかえる */
  startReturn(a: Arrow) {
    a.returning = true; a.stuck = 0; a.age = 0;
  }

  tick(world: World, mobs: Mobs, hit: (m: Mob, a: Arrow) => void, land: (a: Arrow) => void = () => {}, back: (a: Arrow) => void = () => {}) {
    const dt = 1 / B.ticksPerSecond;
    for (const a of [...this.list]) {
      a.age++;
      // 忠誠（55 の 2章）：壁も通りぬけて、プレイヤーへまっすぐもどる。段階が高いほど速い
      if (a.returning) {
        const dx = this.home.x - a.x, dy = this.home.y - a.y, dz = this.home.z - a.z, d = Math.hypot(dx, dy, dz) || 1;
        const sp = B.trident.loyaltySpeed[a.loyal ?? 1] * dt;
        if (d <= Math.max(B.trident.returnPickupDist, sp)) { back(a); this.remove(a); continue; }
        a.x += (dx / d) * sp; a.y += (dy / d) * sp; a.z += (dz / d) * sp;
        a.vx = dx; a.vy = dy; a.vz = dz;
        a.mesh.position.set(a.x, a.y, a.z);
        a.mesh.lookAt(a.x - a.vx, a.y - a.vy, a.z - a.vz);
        continue;
      }
      if (a.stuck) { if (++a.stuck > B.arrow.stuckTicks) this.remove(a); continue; }
      if (a.age > B.arrow.maxTicks) { if (a.kind === 'trident' && a.loyal) { this.startReturn(a); continue; } if (a.kind === 'trident') land(a); this.remove(a); continue; }
      a.vy -= a.gravity * dt;
      const len = Math.hypot(a.vx, a.vy, a.vz) * dt;
      const dx = (a.vx * dt) / len, dy = (a.vy * dt) / len, dz = (a.vz * dt) / len;
      const m = mobs.pick(a.x, a.y, a.z, dx, dy, dz, len);
      const b = world.raycast(a.x, a.y, a.z, dx, dy, dz, len);
      // エンドクリスタルに当たると こわれる（77 章）。クリスタルは さわれないブロックなので 道すじを しらべる
      let cr: [number, number, number] | null = null;
      for (let t = 0; t <= len && !cr; t += 0.25) {
        const cx = Math.floor(a.x + dx * t), cy = Math.floor(a.y + dy * t), cz = Math.floor(a.z + dz * t);
        if (block(world.get(cx, cy, cz))?.crystal) cr = [cx, cy, cz];
      }
      if (cr) { land({ ...a, kind: 'crystal', x: cr[0], y: cr[1], z: cr[2] }); this.remove(a); continue; }
      if (m && (!b || m.dist < b.dist)) { hit(m.mob, a); if (a.kind === 'trident' && a.loyal) { this.startReturn(a); a.vx = -a.vx; } else this.remove(a); continue; }
      if (b) {
        a.x += dx * b.dist; a.y += dy * b.dist; a.z += dz * b.dist;
        // 骨は刺さらずに落ちて、拾える物になる
        // 拾える矢（54 章）とトライデントも、刺さった所で拾える物になる
        if (a.kind === 'trident' && a.loyal) { this.startReturn(a); continue; }
        if (a.kind === 'snowball' || a.kind === 'warp' || a.kind === 'splash') { land({ ...a, x: a.x - dx * 0.3, y: a.y - dy * 0.3, z: a.z - dz * 0.3 }); this.remove(a); continue; } // 雪玉は ぶつかると くだける
        if (a.kind === 'bone' || a.kind === 'trident' || a.pickup) { land({ ...a, x: a.x - dx * 0.3, y: a.y - dy * 0.3 + 0.2, z: a.z - dz * 0.3 }); this.remove(a); continue; }
        a.stuck = 1;
      } else { a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; }
      a.mesh.position.set(a.x, a.y, a.z);
      if (a.kind === 'bone') { a.mesh.rotation.y = Math.atan2(a.vx, a.vz); a.mesh.rotation.x = a.age * 0.9; }
      else a.mesh.lookAt(a.x - a.vx, a.y - a.vy, a.z - a.vz);
    }
  }
}
