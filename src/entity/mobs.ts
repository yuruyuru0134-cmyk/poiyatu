// 敵（16 体力・敵仕様書 3〜5章）。ゾンビ（殴る）とボムキノコ（膨らんで爆発）。見た目はすべてオリジナル
import * as THREE from 'three';
import { B } from '../core/balance';
import { isLiquid, isSolid } from '../core/registry';
import type { Rand } from '../core/rng';
import { flowAt } from '../gameplay/fluid';
import type { World } from '../world/world';

const M = B.mobs;
export type MobKind = 'zombie' | 'bomb_mushroom';
export const MOB_NAMES: Record<MobKind, string> = { zombie: 'ゾンビ', bomb_mushroom: 'ボムキノコ' };

export interface Mob {
  kind: MobKind;
  x: number; y: number; z: number;
  px: number; py: number; pz: number; // ひとつ前のティックの位置（なめらかに描くため）
  vx: number; vy: number; vz: number;
  yaw: number;
  hp: number;
  onGround: boolean;
  invuln: number;
  cooldown: number;
  /** ボムキノコの膨らみ（0〜fuse） */
  swell: number;
  wander: { dx: number; dz: number; t: number };
  walk: number;
  attackAnim: number;
  root: THREE.Group;
  parts: { body: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D; armL?: THREE.Object3D; armR?: THREE.Object3D; cap?: THREE.Object3D };
  mats: THREE.MeshLambertMaterial[];
}

export interface MobEvents {
  /** プレイヤーを殴った */
  hitPlayer(m: Mob, damage: number): void;
  /** ボムキノコが爆発した */
  explode(m: Mob): void;
}

function box(w: number, h: number, d: number, color: number, mats: THREE.MeshLambertMaterial[]): THREE.Mesh {
  const m = new THREE.MeshLambertMaterial({ color });
  mats.push(m);
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
}

/** 部品を「上の端」でぶら下げる（腕・足を付け根で回すため） */
function hang(mesh: THREE.Mesh, h: number, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  mesh.position.y = -h / 2;
  g.add(mesh);
  g.position.set(x, y, z);
  return g;
}

function buildZombie(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const skin = 0x8a7a9c, cloth = 0x6b4a2e, pants = 0x3d3a4a;
  const body = box(0.5, 0.7, 0.28, cloth, mats);
  body.position.y = 1.15;
  const head = box(0.46, 0.46, 0.46, skin, mats);
  head.position.y = 1.75;
  // 光る黄色い目（オリジナル）
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe14a });
  for (const ex of [-0.11, 0.11]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), eyeMat); e.position.set(ex, 1.78, -0.24); root.add(e); }
  // ぼろぼろの服のすそ
  const rag = box(0.52, 0.12, 0.3, 0x4f3520, mats);
  rag.position.y = 0.78;
  const armL = hang(box(0.2, 0.68, 0.2, skin, mats), 0.68, -0.36, 1.48, 0);
  const armR = hang(box(0.2, 0.68, 0.2, skin, mats), 0.68, 0.36, 1.48, 0);
  armL.rotation.x = armR.rotation.x = 1.45; // 両腕を前に出す
  const legL = hang(box(0.22, 0.8, 0.24, pants, mats), 0.8, -0.13, 0.8, 0);
  const legR = hang(box(0.22, 0.8, 0.24, pants, mats), 0.8, 0.13, 0.8, 0);
  root.add(body, head, rag, armL, armR, legL, legR);
  return { root, parts: { body, legL, legR, armL, armR } };
}

function buildMushroom(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const body = box(0.46, 0.6, 0.46, 0xf1ead8, mats);
  body.position.y = 0.55;
  const cap = new THREE.Group();
  const capMain = box(0.9, 0.36, 0.9, 0xd8402e, mats);
  cap.add(capMain);
  const dot = new THREE.MeshLambertMaterial({ color: 0xffd23f });
  mats.push(dot);
  for (const [dx, dz] of [[-0.25, -0.2], [0.22, 0.25], [0.28, -0.28], [-0.2, 0.3]]) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.16), dot);
    d.position.set(dx, 0.19, dz);
    cap.add(d);
  }
  // 頭の導火線（黒い棒と火の粉）
  const wick = box(0.06, 0.22, 0.06, 0x1d1d1d, mats);
  wick.position.y = 0.29;
  const spark = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffa020 }));
  spark.position.y = 0.42;
  cap.add(wick, spark);
  cap.position.y = 1.0;
  // 白い点の目（かさの下）
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
  for (const ex of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.02), eyeMat); e.position.set(ex, 0.68, -0.24); root.add(e); }
  const legL = hang(box(0.16, 0.25, 0.2, 0xd9cfb8, mats), 0.25, -0.13, 0.25, 0);
  const legR = hang(box(0.16, 0.25, 0.2, 0xd9cfb8, mats), 0.25, 0.13, 0.25, 0);
  root.add(body, cap, legL, legR);
  return { root, parts: { body, legL, legR, cap } };
}

export class Mobs {
  list: Mob[] = [];
  private spawnTimer = 0;

  constructor(private scene: THREE.Scene) {}

  private size(kind: MobKind) {
    const s = M[kind];
    return { w: s.width, h: s.height };
  }

  private collides(world: World, kind: MobKind, x: number, y: number, z: number): boolean {
    const { w, h } = this.size(kind);
    const hw = w / 2;
    for (let by = Math.floor(y); by <= Math.floor(y + h - 1e-6); by++)
      for (let bz = Math.floor(z - hw); bz <= Math.floor(z + hw - 1e-6); bz++)
        for (let bx = Math.floor(x - hw); bx <= Math.floor(x + hw - 1e-6); bx++) if (isSolid(world.get(bx, by, bz))) return true;
    return false;
  }

  add(kind: MobKind, x: number, y: number, z: number): Mob {
    const mats: THREE.MeshLambertMaterial[] = [];
    const built = kind === 'zombie' ? buildZombie(mats) : buildMushroom(mats);
    built.root.position.set(x, y, z);
    this.scene.add(built.root);
    const m: Mob = {
      kind, x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0, yaw: 0, hp: M[kind].hp, onGround: false, invuln: 0, cooldown: 0, swell: 0,
      wander: { dx: 0, dz: 0, t: 0 }, walk: 0, attackAnim: 0, root: built.root, parts: built.parts, mats,
    };
    this.list.push(m);
    return m;
  }

  remove(m: Mob) {
    this.scene.remove(m.root);
    m.root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    for (const mt of m.mats) mt.dispose();
    this.list.splice(this.list.indexOf(m), 1);
  }

  /** ランダムな出現（16 の 3章）。出したら true */
  trySpawn(world: World, px: number, pz: number, rand: Rand): boolean {
    if (++this.spawnTimer < M.spawnIntervalTicks) return false;
    this.spawnTimer = 0;
    if (this.list.length >= M.maxHostile || rand() >= M.spawnChance) return false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const a = rand() * Math.PI * 2;
      const d = M.minDist + rand() * (M.maxDist - M.minDist);
      const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
      const y = world.surfaceY(x, z);
      if (y <= 0) continue; // まだ読み込んでいない所
      if (isLiquid(world.get(x, y + 1, z)) || isSolid(world.get(x, y + 1, z)) || isSolid(world.get(x, y + 2, z))) continue;
      const kind: MobKind = rand() < M.zombieShare ? 'zombie' : 'bomb_mushroom';
      this.add(kind, x + 0.5, y + 1, z + 0.5);
      return true;
    }
    return false;
  }

  /** 攻撃を受ける。倒れたら true */
  hurt(m: Mob, dmg: number, fromX: number, fromZ: number, knock: number): boolean {
    if (m.invuln > 0 || m.hp <= 0) return false;
    m.hp -= dmg;
    m.invuln = M.invulnTicks;
    const dx = m.x - fromX, dz = m.z - fromZ;
    const l = Math.hypot(dx, dz) || 1;
    m.vx += (dx / l) * knock;
    m.vz += (dz / l) * knock;
    m.vy = Math.max(m.vy, 4);
    m.onGround = false;
    if (m.kind === 'bomb_mushroom') m.swell = Math.max(0, m.swell - 10);
    return m.hp <= 0;
  }

  /** 1ティック分の動き（16 の 4章） */
  tick(world: World, px: number, py: number, pz: number, rand: Rand, ev: MobEvents) {
    const dt = 1 / B.ticksPerSecond;
    for (const m of [...this.list]) {
      m.px = m.x; m.py = m.y; m.pz = m.z;
      const S = M[m.kind];
      const dx = px - m.x, dz = pz - m.z;
      const dist = Math.hypot(dx, dz);
      const dist3 = Math.hypot(dx, py - m.y, dz);
      if (dist > M.despawnDist) { this.remove(m); continue; }
      if (m.invuln > 0) m.invuln--;
      if (m.cooldown > 0) m.cooldown--;
      if (m.attackAnim > 0) m.attackAnim--;

      let mx = 0, mz = 0;
      const chasing = dist < S.sight;
      if (chasing) { mx = dx / (dist || 1); mz = dz / (dist || 1); m.yaw = Math.atan2(-mx, -mz); }
      else {
        if (--m.wander.t <= 0) {
          const idle = rand() < 0.4;
          const a = rand() * Math.PI * 2;
          m.wander = { dx: idle ? 0 : Math.cos(a), dz: idle ? 0 : Math.sin(a), t: 40 + Math.floor(rand() * 60) };
        }
        mx = m.wander.dx * 0.5; mz = m.wander.dz * 0.5;
        if (mx || mz) m.yaw = Math.atan2(-mx, -mz);
      }

      if (m.kind === 'zombie') {
        const z = M.zombie;
        if (chasing && dist < z.reach && Math.abs(py - m.y) < 1.6) {
          mx = mz = 0;
          if (m.cooldown === 0) { m.cooldown = z.cooldown; m.attackAnim = 6; ev.hitPlayer(m, z.attack); }
        }
      } else {
        const b = M.bomb_mushroom;
        // 3マスまで近づくと膨らみ始め、7マスより離れるまで止まらない（13 の 5章）
        if (dist3 < b.swellDist || (m.swell > 0 && dist3 < b.cancelDist)) { m.swell++; mx = mz = 0; }
        else if (m.swell > 0) m.swell = Math.max(0, m.swell - 2);
        if (m.swell >= b.fuse) { ev.explode(m); this.remove(m); continue; }
      }

      // 動き：地上はすぐ向きを変え、空中は少し流れる。攻撃で飛ばされている間は動かせない
      const inWater = isLiquid(world.get(Math.floor(m.x), Math.floor(m.y + 0.4), Math.floor(m.z)));
      const sp = S.speed * (inWater ? 0.5 : 1);
      const k = m.invuln > 0 ? 0.05 : m.onGround || inWater ? 0.5 : 0.1;
      const [fx, fy, fz] = flowAt(world, Math.floor(m.x), Math.floor(m.y + 0.2), Math.floor(m.z));
      m.vx += (mx * sp + fx * B.water.currentSpeed - m.vx) * k;
      m.vz += (mz * sp + fz * B.water.currentSpeed - m.vz) * k;
      if (inWater) { m.vy = Math.min(2, m.vy + 30 * dt); if (fy < 0) m.vy = -B.water.fallingPush; }
      else m.vy = Math.max(-40, m.vy - B.player.gravity * dt);
      // 1段の段差は飛び越える
      if (m.onGround && (mx || mz)) {
        const ax = m.x + mx * 0.5, az = m.z + mz * 0.5;
        if (this.collides(world, m.kind, ax, m.y + 0.01, az) && !this.collides(world, m.kind, ax, m.y + 1.01, az)) m.vy = B.player.jumpVelocity;
      }
      const nx = m.x + m.vx * dt;
      if (!this.collides(world, m.kind, nx, m.y, m.z)) m.x = nx; else m.vx = 0;
      const nz = m.z + m.vz * dt;
      if (!this.collides(world, m.kind, m.x, m.y, nz)) m.z = nz; else m.vz = 0;
      const ny = m.y + m.vy * dt;
      if (!this.collides(world, m.kind, m.x, ny, m.z)) { m.y = ny; m.onGround = false; }
      else { if (m.vy < 0) { m.onGround = true; m.y = Math.ceil(ny - 1e-6); while (this.collides(world, m.kind, m.x, m.y, m.z)) m.y += 0.05; } m.vy = 0; }
      if (m.y < -10) { this.remove(m); continue; }
      m.walk += Math.hypot(m.x - m.px, m.z - m.pz);
    }
  }

  /** 画面上の線（目から伸ばした線）に当たる、いちばん近い敵 */
  pick(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number): { mob: Mob; dist: number } | null {
    let best: { mob: Mob; dist: number } | null = null;
    for (const m of this.list) {
      const { w, h } = this.size(m.kind);
      const hw = w / 2 + 0.25; // 指で狙いやすいように、見た目より大きめ（16 の 5章）
      const min = [m.x - hw, m.y - 0.1, m.z - hw], max = [m.x + hw, m.y + h + 0.2, m.z + hw];
      const o = [ox, oy, oz], d = [dx, dy, dz];
      let t0 = 0, t1 = maxDist;
      let ok = true;
      for (let i = 0; i < 3 && ok; i++) {
        if (Math.abs(d[i]) < 1e-9) { if (o[i] < min[i] || o[i] > max[i]) ok = false; continue; }
        let a = (min[i] - o[i]) / d[i], b = (max[i] - o[i]) / d[i];
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        if (t0 > t1) ok = false;
      }
      if (ok && (!best || t0 < best.dist)) best = { mob: m, dist: t0 };
    }
    return best;
  }

  /** 毎フレーム：位置をなめらかにつなぎ、手足を動かす */
  frame(alpha: number, time: number) {
    for (const m of this.list) {
      const x = m.px + (m.x - m.px) * alpha, y = m.py + (m.y - m.py) * alpha, z = m.pz + (m.z - m.pz) * alpha;
      m.root.position.set(x, y, z);
      m.root.rotation.y = m.yaw;
      const sw = Math.sin(m.walk * 3) * 0.6;
      m.parts.legL.rotation.x = sw;
      m.parts.legR.rotation.x = -sw;
      if (m.parts.armL && m.parts.armR) {
        const hit = m.attackAnim > 0 ? Math.sin((m.attackAnim / 6) * Math.PI) * 0.6 : 0;
        m.parts.armL.rotation.x = 1.45 + sw * 0.15 - hit;
        m.parts.armR.rotation.x = 1.45 - sw * 0.15 - hit;
      }
      // ダメージを受けたら赤く光る
      const red = m.invuln > 0;
      for (const mt of m.mats) mt.emissive.setHex(red ? 0x991111 : 0x000000);
      // ボムキノコ：膨らむほど大きく、白く点滅する
      if (m.kind === 'bomb_mushroom') {
        const s = m.swell / M.bomb_mushroom.fuse;
        m.root.scale.setScalar(1 + s * 0.3);
        if (s > 0 && Math.sin(time * (8 + s * 20)) > 0) for (const mt of m.mats) mt.emissive.setHex(0x777777);
      } else m.root.scale.setScalar(1);
    }
  }
}
