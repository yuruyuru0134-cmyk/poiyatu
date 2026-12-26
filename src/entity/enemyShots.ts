// 敵が撃つ・投げる物（69 章）：ホネユミの矢、クスリマジョの薬、シズミゾンビのトライデント。プレイヤーに当たるかブロックに当たると消える
import * as THREE from 'three';
import { B } from '../core/balance';
import type { World } from '../world/world';
import { isSolid } from '../core/registry';
import type { Mob } from './mobs';

export type ShotKind = 'arrow' | 'potion' | 'trident' | 'fireball' | 'fireball_small' | 'bullet' | 'skull';
export type PotionKind = 'harm' | 'poison' | 'slow';
export interface Shot { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; kind: ShotKind; potion?: PotionKind; damage: number; from: Mob; mesh: THREE.Object3D; gravity: number }

/** 本家の重さ：矢と トライデント 20、薬 16（マス/秒²）くらい */
const GRAV: Record<ShotKind, number> = { arrow: 20, potion: 16, trident: 20, fireball: 0, fireball_small: 0, bullet: 0, skull: 0 };

/** 山なりの撃ち方：目当てまでの時間を見て、重力のぶん上に向ける。error＝むずかしさのぶれ（本家：やさしい10・ふつう6・むずかしい2） */
export function aimShot(fx: number, fy: number, fz: number, tx: number, ty: number, tz: number, speed: number, gravity: number, error: number, rand: () => number) {
  const dx = tx - fx, dy = ty - fy, dz = tz - fz;
  const flat = Math.hypot(dx, dz) || 1;
  const t = flat / speed;
  let vx = (dx / flat) * speed, vz = (dz / flat) * speed;
  let vy = dy / t + 0.5 * gravity * t;
  const e = error * 0.0075 * speed;
  vx += (rand() - 0.5) * 2 * e; vy += (rand() - 0.5) * 2 * e; vz += (rand() - 0.5) * 2 * e;
  return { vx, vy, vz };
}

/** クスリマジョが投げる薬を選ぶ（本家と同じ順）：8マス以上はなれていて のろくない → のろさ、体力8以上で毒でない → 毒、ほかは ダメージ */
export function pickPotion(dist: number, hp: number, slowed: boolean, poisoned: boolean): PotionKind {
  if (dist >= 8 && !slowed) return 'slow';
  if (hp >= 8 && !poisoned) return 'poison';
  return 'harm';
}

export class EnemyShots {
  list: Shot[] = [];
  private mats = {
    arrow: new THREE.MeshLambertMaterial({ color: 0x8d6639 }),
    harm: new THREE.MeshLambertMaterial({ color: 0x6a1a3a }),
    poison: new THREE.MeshLambertMaterial({ color: 0x4e8a2a }),
    slow: new THREE.MeshLambertMaterial({ color: 0x5a6a8a }),
    trident: new THREE.MeshLambertMaterial({ color: 0x4fb8a8 }),
    fire: new THREE.MeshBasicMaterial({ color: 0xff8a20 }),
    bullet: new THREE.MeshBasicMaterial({ color: 0xf4ecff }),
  };
  constructor(private scene: THREE.Scene) {}

  fire(from: Mob, kind: ShotKind, damage: number, speed: number, tx: number, ty: number, tz: number, error: number, potion?: PotionKind) {
    const fx = from.x, fy = from.y + 1.5, fz = from.z;
    const g = GRAV[kind];
    const { vx, vy, vz } = aimShot(fx, fy, fz, tx, ty, tz, speed, g, error, Math.random);
    let mesh: THREE.Object3D;
    if (kind === 'potion') mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), this.mats[potion ?? 'harm']);
    else if (kind === 'bullet') mesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), this.mats.bullet);
    else if (kind === 'skull') mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0x2a2a2e }));
    else if (kind === 'fireball' || kind === 'fireball_small') mesh = new THREE.Mesh(new THREE.BoxGeometry(kind === 'fireball' ? 0.9 : 0.35, kind === 'fireball' ? 0.9 : 0.35, kind === 'fireball' ? 0.9 : 0.35), this.mats.fire);
    else mesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, kind === 'trident' ? 1.1 : 0.7), kind === 'trident' ? this.mats.trident : this.mats.arrow);
    mesh.position.set(fx, fy, fz);
    this.scene.add(mesh);
    this.list.push({ x: fx, y: fy, z: fz, vx, vy, vz, age: 0, kind, potion, damage, from, mesh, gravity: g });
  }

  private remove(s: Shot) {
    this.scene.remove(s.mesh);
    (s.mesh as THREE.Mesh).geometry?.dispose();
    this.list.splice(this.list.indexOf(s), 1);
  }

  clear() { for (const s of [...this.list]) this.remove(s); }

  /** 1ティック。プレイヤー（足もと px,py,pz・高さ 1.8・はば 0.6）に当たったら hit。薬はブロックに当たっても まわり 2マスに かかる */
  tick(world: World, px: number, py: number, pz: number, hit: (s: Shot) => void) {
    const dt = 1 / B.ticksPerSecond;
    for (const s of [...this.list]) {
      if (++s.age > (s.kind === 'bullet' ? 200 : 100)) { this.remove(s); continue; }
      // カラガイの弾（77 章）：プレイヤーを ゆっくり 追いかける（本家と同じ）
      if (s.kind === 'bullet') { const dx = px - s.x, dy = py + 1 - s.y, dz = pz - s.z, l = Math.hypot(dx, dy, dz) || 1, sp = Math.hypot(s.vx, s.vy, s.vz) || 6; s.vx += (dx / l * sp - s.vx) * 0.08; s.vy += (dy / l * sp - s.vy) * 0.08; s.vz += (dz / l * sp - s.vz) * 0.08; }
      s.vy -= s.gravity * dt;
      const steps = 4;
      let done = false;
      for (let i = 0; i < steps && !done; i++) {
        s.x += (s.vx * dt) / steps; s.y += (s.vy * dt) / steps; s.z += (s.vz * dt) / steps;
        const inPlayer = Math.abs(s.x - px) < 0.45 && Math.abs(s.z - pz) < 0.45 && s.y > py - 0.1 && s.y < py + 1.9;
        if (inPlayer) { hit(s); done = true; break; }
        if (isSolid(world.get(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z)))) {
          if ((s.kind === 'potion' && Math.hypot(s.x - px, s.y - (py + 0.9), s.z - pz) < B.potionFx.splashRadius) || s.kind === 'fireball') hit(s);
          done = true;
        }
      }
      if (done) { this.remove(s); continue; }
      s.mesh.position.set(s.x, s.y, s.z);
      if (s.kind === 'potion' || s.kind === 'fireball' || s.kind === 'fireball_small' || s.kind === 'bullet') s.mesh.rotation.x += 0.3;
      else s.mesh.lookAt(s.x - s.vx, s.y - s.vy, s.z - s.vz);
    }
  }
}
