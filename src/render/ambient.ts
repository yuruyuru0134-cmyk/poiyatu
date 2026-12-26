// まわりの 小さな 動き（86 章）：夜の 草むらの ホタル、木から ひらひら 落ちる 葉っぱ。すべて オリジナル
import * as THREE from 'three';
import { B } from '../core/balance';
import { block } from '../core/registry';
import type { World } from '../world/world';

const A = B.graphics.ambient;
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; ph: number }

function dot(color: string, soft: boolean): THREE.Texture {
  const cv = document.createElement('canvas'); cv.width = cv.height = 16;
  const g = cv.getContext('2d')!;
  if (soft) { const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, color); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 16); }
  else { g.fillStyle = color; g.fillRect(4, 5, 8, 6); g.fillRect(6, 3, 4, 10); }
  const t = new THREE.CanvasTexture(cv); t.magFilter = THREE.NearestFilter; return t;
}

export class Ambient {
  private flies: P[] = [];
  private leaves: P[] = [];
  private flyPts: THREE.Points;
  private leafPts: THREE.Points;
  private flyMat: THREE.PointsMaterial;
  private leafMat: THREE.PointsMaterial;
  constructor(scene: THREE.Scene) {
    const mk = (n: number, mat: THREE.PointsMaterial) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, mat); p.frustumCulled = false; scene.add(p); return p; };
    this.flyMat = new THREE.PointsMaterial({ map: dot('#f4ff9a', true), size: 0.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.leafMat = new THREE.PointsMaterial({ map: dot('#4a9a36', false), size: 0.3, transparent: true, alphaTest: 0.5 });
    this.flyPts = mk(A.fireflies + 40, this.flyMat);
    this.leafPts = mk(A.leaves, this.leafMat);
  }

  /** 毎フレーム。night＝夜の強さ（0〜1）、on＝地上で 雨でない */
  /** 近くのホタルの茂み（ゲームが 5秒ごとに さがす） */
  bushes: [number, number, number][] = [];

  update(world: World, px: number, py: number, pz: number, dt: number, night: number, on: boolean, light: number) {
    const r = Math.random;
    // ホタル：夜、草や 花の 上に ふわふわ
    // ホタルの茂み（87 章）：夜はその まわりに必ず飛ぶ（雨でも少し）
    const bushFly = night > 0.3 ? Math.min(40, this.bushes.length * 4) : 0;
    const wantFly = (on ? Math.round(A.fireflies * night) : 0) + bushFly;
    for (let tries = 0; bushFly && this.flies.length < wantFly && tries < 3; tries++) {
      const b = this.bushes[Math.floor(r() * this.bushes.length)];
      this.flies.push({ x: b[0] + 0.5 + (r() - 0.5) * 3, y: b[1] + 0.5 + r() * 1.5, z: b[2] + 0.5 + (r() - 0.5) * 3, vx: 0, vy: 0, vz: 0, life: 4 + r() * 6, ph: r() * 10 });
    }
    for (let tries = 0; this.flies.length < wantFly && tries < 4; tries++) {
      const x = px + (r() - 0.5) * 2 * A.radius, z = pz + (r() - 0.5) * 2 * A.radius;
      const y = world.surfaceY(Math.floor(x), Math.floor(z));
      const top = block(world.get(Math.floor(x), y, Math.floor(z)));
      if (!top || (top.key !== 'grass' && !top.plant) || Math.abs(y - py) > 12) continue;
      this.flies.push({ x, y: y + 1 + r() * 2, z, vx: 0, vy: 0, vz: 0, life: 6 + r() * 10, ph: r() * 10 });
    }
    if (this.flies.length > wantFly) this.flies.length = wantFly;
    // 葉っぱ：上に 葉っぱの ブロックが ある所から
    if (on && this.leaves.length < A.leaves && r() < A.leafRate * dt) {
      const x = px + (r() - 0.5) * 2 * A.radius, z = pz + (r() - 0.5) * 2 * A.radius;
      for (let y = Math.floor(py) + 12; y > Math.floor(py) - 6; y--) {
        const d = block(world.get(Math.floor(x), y, Math.floor(z)));
        if (d?.key.endsWith('leaves')) { if (!block(world.get(Math.floor(x), y - 1, Math.floor(z)))?.solid) this.leaves.push({ x, y: y - 0.1, z, vx: 0, vy: -0.6, vz: 0, life: 8, ph: r() * 10 }); break; }
      }
    }
    if (!on) this.leaves.length = 0;
    const t = performance.now() / 1000;
    const fp = this.flyPts.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.flies = this.flies.filter((f) => (f.life -= dt) > 0 && Math.hypot(f.x - px, f.z - pz) < A.radius * 1.5);
    this.flies.forEach((f, i) => { f.x += Math.sin(t * 0.7 + f.ph) * dt * 0.5; f.z += Math.cos(t * 0.6 + f.ph * 1.3) * dt * 0.5; f.y += Math.sin(t * 1.1 + f.ph) * dt * 0.25; fp.setXYZ(i, f.x, f.y, f.z); });
    for (let i = this.flies.length; i < fp.count; i++) fp.setXYZ(i, 0, -999, 0);
    fp.needsUpdate = true;
    this.flyMat.opacity = 0.8 + Math.sin(t * 3) * 0.2;
    const lp = this.leafPts.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.leaves = this.leaves.filter((l) => (l.life -= dt) > 0 && !block(world.get(Math.floor(l.x), Math.floor(l.y), Math.floor(l.z)))?.solid);
    this.leaves.forEach((l, i) => { l.x += Math.sin(t * 2 + l.ph) * dt * 0.8; l.z += Math.cos(t * 1.7 + l.ph) * dt * 0.5; l.y += l.vy * dt; lp.setXYZ(i, l.x, l.y, l.z); });
    for (let i = this.leaves.length; i < lp.count; i++) lp.setXYZ(i, 0, -999, 0);
    lp.needsUpdate = true;
    this.leafMat.color.setScalar(Math.max(0.25, light));
  }
}
