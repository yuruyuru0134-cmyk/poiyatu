// 演出：破片・画面の揺れ・閃光・煙（13 の 7章）
import * as THREE from 'three';
import { B } from '../core/balance';
import { block } from '../core/registry';

const E = B.effects;

// ブロックごとの破片の色（絵柄のだいたいの色）
const DEBRIS_COLOR: Record<string, number> = {
  grass: 0x62ad3c, dirt: 0x7b5535, stone: 0x8c8d90, cobblestone: 0x7d7e82, log: 0x6e4b2c, planks: 0xb58852,
  leaves: 0x3e8c2f, sand: 0xe2d29b, gravel: 0x8a8580, coal_ore: 0x4a4a4e, iron_ore: 0xa08a78, glass: 0xcfe9f2,
  crafting_table: 0xa47a48, chest: 0x9a6a36, bomb_small: 0x2fb5a8, bomb: 0xf0a020, bomb_big: 0x9a4de0,
};

interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; alive: boolean }

export class Effects {
  private debris: THREE.InstancedMesh;
  private parts: Particle[] = [];
  private next = 0;
  private dummy = new THREE.Object3D();
  private smoke: { mesh: THREE.Mesh; life: number; max: number }[] = [];
  private smokeGeo = new THREE.SphereGeometry(1, 8, 6);
  shakeTime = 0;
  shakePower = 0;
  shakeEnabled = true;
  /** 端末の性能に合わせて破片の数を減らす倍率（0〜1） */
  quality = 1;

  constructor(private scene: THREE.Scene, private flashEl: HTMLElement) {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: false });
    this.debris = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.14, 0.14), mat, E.debrisPool);
    this.debris.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.debris.frustumCulled = false;
    for (let i = 0; i < E.debrisPool; i++) {
      this.parts.push({ x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, alive: false });
      this.debris.setColorAt(i, new THREE.Color(0xffffff));
      this.dummy.position.set(0, -999, 0);
      this.dummy.updateMatrix();
      this.debris.setMatrixAt(i, this.dummy.matrix);
    }
    scene.add(this.debris);
  }

  private spawn(x: number, y: number, z: number, color: number, speed: number, ox = 0, oy = 0, oz = 0) {
    const i = this.next;
    this.next = (this.next + 1) % E.debrisPool;
    const p = this.parts[i];
    const a = Math.random() * Math.PI * 2;
    const up = Math.random();
    p.x = x; p.y = y; p.z = z;
    p.vx = Math.cos(a) * speed * (0.3 + Math.random()) + ox;
    p.vy = (1 + up * 2) * speed * 0.8 + oy;
    p.vz = Math.sin(a) * speed * (0.3 + Math.random()) + oz;
    p.life = 0.8 + Math.random() * 0.8;
    p.alive = true;
    this.debris.setColorAt(i, new THREE.Color(color));
  }

  /** 敵が倒れたときの煙と破片 */
  poof(x: number, y: number, z: number, color: number) {
    const n = Math.round(24 * this.quality);
    for (let i = 0; i < n; i++) this.spawn(x + (Math.random() - 0.5) * 0.6, y + Math.random() * 1.2, z + (Math.random() - 0.5) * 0.6, color, 2.5);
  }

  blockBreak(id: number, x: number, y: number, z: number) {
    const key = block(id)?.key ?? '';
    const c = DEBRIS_COLOR[key] ?? 0x888888;
    for (let i = 0; i < 6; i++) this.spawn(x + Math.random(), y + Math.random(), z + Math.random(), c, 1.5);
    if (this.debris.instanceColor) this.debris.instanceColor.needsUpdate = true;
  }

  /** 爆発で壊れたブロックの破片（1回の爆発で最大 debrisPerExplosion 個） */
  explosionDebris(blocks: { id: number; x: number; y: number; z: number }[], cx: number, cy: number, cz: number, power: number) {
    const max = Math.floor(E.debrisPerExplosion * this.quality);
    const stepN = Math.max(1, Math.ceil(blocks.length / max));
    for (let i = 0; i < blocks.length; i += stepN) {
      const b = blocks[i];
      const key = block(b.id)?.key ?? '';
      const dx = b.x + 0.5 - cx, dy = b.y + 0.5 - cy, dz = b.z + 0.5 - cz;
      const l = Math.hypot(dx, dy, dz) || 1;
      const f = 3 + power;
      this.spawn(b.x + 0.5, b.y + 0.5, b.z + 0.5, DEBRIS_COLOR[key] ?? 0x888888, 2, (dx / l) * f, (dy / l) * f * 0.6, (dz / l) * f);
    }
    if (this.debris.instanceColor) this.debris.instanceColor.needsUpdate = true;
  }

  private boltObj: THREE.Group | null = null;
  /** 雷（87 章）：空から地面まで、ぎざぎざの光の線 */
  bolt(x: number, y: number, z: number) {
    this.clearBolt();
    const g = new THREE.Group();
    const mk = (pts: THREE.Vector3[], color: number, op: number) => g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, fog: false })));
    const main: THREE.Vector3[] = [];
    let cx = x + (Math.random() - 0.5) * 6, cz = z + (Math.random() - 0.5) * 6;
    for (let h = 60; h >= 0; h -= 3) { main.push(new THREE.Vector3(cx, y + h, cz)); cx += (x - cx) * 0.15 + (Math.random() - 0.5) * 1.6; cz += (z - cz) * 0.15 + (Math.random() - 0.5) * 1.6; }
    main.push(new THREE.Vector3(x, y, z));
    for (const [ox, oz, c, op] of [[0, 0, 0xffffff, 1], [0.08, 0, 0xd8e8ff, 0.9], [0, 0.08, 0xd8e8ff, 0.9], [0.2, 0.2, 0x9ab8ff, 0.5]] as const) mk(main.map((v) => new THREE.Vector3(v.x + ox, v.y, v.z + oz)), c, op);
    // 枝分かれ
    for (let b = 0; b < 3; b++) { const st = main[3 + Math.floor(Math.random() * (main.length - 6))]; const pts = [st.clone()]; let p = st.clone(); for (let k = 0; k < 4; k++) { p = p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, -2.5, (Math.random() - 0.5) * 3)); pts.push(p); } mk(pts, 0xc8d8ff, 0.7); }
    g.renderOrder = 10;
    this.scene.add(g);
    this.boltObj = g;
  }
  private beamObj: THREE.Line | null = null;
  /** 光線（89 章：トゲウオ） */
  beam(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
    this.clearBeam();
    this.beamObj = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)]), new THREE.LineBasicMaterial({ color: 0xff7aff, transparent: true, opacity: 0.9, fog: false }));
    this.scene.add(this.beamObj);
  }
  clearBeam() { if (!this.beamObj) return; this.scene.remove(this.beamObj); this.beamObj.geometry.dispose(); (this.beamObj.material as THREE.Material).dispose(); this.beamObj = null; }
  clearBolt() {
    if (!this.boltObj) return;
    this.scene.remove(this.boltObj);
    this.boltObj.traverse((o) => { const l = o as THREE.Line; if (l.geometry) { l.geometry.dispose(); (l.material as THREE.Material).dispose(); } });
    this.boltObj = null;
  }

  explosion(x: number, y: number, z: number, power: number, distance: number) {
    // 閃光
    const strength = Math.max(0, 1 - distance / (power * 8));
    if (strength > 0) {
      this.flashEl.style.transition = 'none';
      this.flashEl.style.opacity = String(Math.min(0.85, 0.3 + strength * 0.6));
      requestAnimationFrame(() => {
        this.flashEl.style.transition = 'opacity 0.45s ease-out';
        this.flashEl.style.opacity = '0';
      });
    }
    // 画面の揺れ：近さと威力に合わせて 0.2〜0.8秒
    if (this.shakeEnabled && strength > 0) {
      this.shakeTime = Math.max(this.shakeTime, E.shakeMin + (E.shakeMax - E.shakeMin) * strength);
      this.shakePower = Math.max(this.shakePower, 0.05 + 0.04 * power * strength);
    }
    // 煙
    const n = 3 + Math.min(6, power);
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0x9a9a9a : 0xcfcfcf, transparent: true, opacity: 0.6, depthWrite: false });
      const m = new THREE.Mesh(this.smokeGeo, mat);
      m.position.set(x + (Math.random() - 0.5) * power, y + Math.random() * power * 0.5, z + (Math.random() - 0.5) * power);
      m.scale.setScalar(0.5 + power * 0.25);
      this.scene.add(m);
      this.smoke.push({ mesh: m, life: 1.2 + Math.random() * 0.8, max: 2 });
    }
  }

  /** カメラに加える揺れの量 */
  shakeOffset(dt: number): [number, number] {
    if (this.shakeTime <= 0) return [0, 0];
    this.shakeTime -= dt;
    const p = this.shakePower * Math.max(0, this.shakeTime);
    return [(Math.random() - 0.5) * p, (Math.random() - 0.5) * p];
  }

  update(dt: number) {
    let changed = false;
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      if (!p.alive) continue;
      changed = true;
      p.life -= dt;
      p.vy -= 18 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.life <= 0) { p.alive = false; p.y = -999; }
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.life * 5, p.life * 3, 0);
      this.dummy.updateMatrix();
      this.debris.setMatrixAt(i, this.dummy.matrix);
    }
    if (changed) this.debris.instanceMatrix.needsUpdate = true;
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i];
      s.life -= dt;
      s.mesh.position.y += dt * 0.8;
      s.mesh.scale.multiplyScalar(1 + dt * 0.4);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.6 * (s.life / s.max));
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.smoke.splice(i, 1);
      }
    }
  }
}
