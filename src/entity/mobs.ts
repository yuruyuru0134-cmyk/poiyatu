// 敵（16 体力・敵仕様書 3〜5章）。ゾンビ（殴る）とボムキノコ（膨らんで爆発）。見た目はすべてオリジナル
import * as THREE from 'three';
import { B } from '../core/balance';
import { block, blockId, isLiquid, isSolid } from '../core/registry';
const GRASS_ID = blockId('grass');
import type { Rand } from '../core/rng';
import { flowAt } from '../gameplay/fluid';
import type { World } from '../world/world';

const M = B.mobs;
export type MobKind = 'zombie' | 'bomb_mushroom' | 'shadow' | 'giant' | 'pig' | 'chicken';
export const MOB_NAMES: Record<MobKind, string> = { zombie: 'ゾンビ', bomb_mushroom: 'ボムキノコ', shadow: 'カゲノコ', giant: 'イワオオヌシ', pig: 'モコブタ', chicken: 'コケドリ' };
/** おとなしい動物（21 の 2章）：襲ってこない。叩くと逃げる */
export const isAnimal = (k: MobKind) => k === 'pig' || k === 'chicken';
const A = B.animals;
/** 種類ごとの数値（敵は B.mobs、動物は B.animals） */
const stat = (k: MobKind) => (isAnimal(k) ? (A as unknown as Record<string, { hp: number; speed: number; width: number; height: number }>)[k] : (M as unknown as Record<string, { hp: number; speed: number; width: number; height: number; sight?: number }>)[k]);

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
  /** イワオオヌシの振り下ろしの予告（残りティック） */
  slam: number;
  /** イワオオヌシが壁を壊すまでの待ち */
  smash: number;
  /** 動物が逃げる残りティック */
  flee: number;
  root: THREE.Group;
  parts: { body: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D; armL?: THREE.Object3D; armR?: THREE.Object3D; cap?: THREE.Object3D; armRest?: number };
  mats: THREE.MeshLambertMaterial[];
}

export interface MobEvents {
  /** プレイヤーを殴った */
  hitPlayer(m: Mob, damage: number): void;
  /** ボムキノコが爆発した */
  explode(m: Mob): void;
  /** イワオオヌシの振り下ろし（17 の 4章） */
  slam(m: Mob): void;
  /** イワオオヌシが前の壁を壊す */
  smash(m: Mob, cells: [number, number, number][]): void;
  /** 夜明けでカゲノコが消える */
  vanish(m: Mob): void;
  /** マグマなどで倒れた */
  killed(m: Mob): void;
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

// 夜の敵「カゲノコ」（17 の 3章）：紫黒の小さな影の小鬼。赤く光る目と小さな角
function buildShadow(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const dark = 0x2a1838;
  const body = box(0.42, 0.45, 0.3, dark, mats);
  body.position.y = 0.6;
  const head = box(0.4, 0.36, 0.36, 0x35204a, mats);
  head.position.y = 0.98;
  const eye = new THREE.MeshBasicMaterial({ color: 0xff3030 });
  for (const ex of [-0.09, 0.09]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.02), eye); e.position.set(ex, 1.0, -0.19); root.add(e); }
  for (const hx of [-0.13, 0.13]) { const h = box(0.06, 0.14, 0.06, 0x120a1a, mats); h.position.set(hx, 1.22, 0); root.add(h); }
  const armL = hang(box(0.12, 0.42, 0.12, dark, mats), 0.42, -0.27, 0.8, 0);
  const armR = hang(box(0.12, 0.42, 0.12, dark, mats), 0.42, 0.27, 0.8, 0);
  const legL = hang(box(0.15, 0.38, 0.16, 0x1d1028, mats), 0.38, -0.1, 0.38, 0);
  const legR = hang(box(0.15, 0.38, 0.16, 0x1d1028, mats), 0.38, 0.1, 0.38, 0);
  for (const m of mats) { m.transparent = true; m.opacity = 0.82; }
  root.add(body, head, armL, armR, legL, legR);
  return { root, parts: { body, legL, legR, armL, armR, armRest: 0.9 } };
}

// ものすごく大きい敵「イワオオヌシ」（17 の 4章）：苔むした岩の巨人。胸に光る核
function buildGiant(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const rock = 0x75777a, rockD = 0x56585b, moss = 0x4f7a34;
  const legL = hang(box(0.8, 1.4, 0.8, rockD, mats), 1.4, -0.55, 1.4, 0);
  const legR = hang(box(0.8, 1.4, 0.8, rockD, mats), 1.4, 0.55, 1.4, 0);
  const body = box(2.2, 1.9, 1.2, rock, mats);
  body.position.y = 2.35;
  const mossTop = box(2.24, 0.25, 1.24, moss, mats);
  mossTop.position.y = 3.2;
  const head = box(1.0, 0.9, 0.9, rock, mats);
  head.position.set(0, 3.7, -0.1);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0xb6ff4a }));
  core.position.set(0, 2.5, -0.62);
  const eye = new THREE.MeshBasicMaterial({ color: 0xb6ff4a });
  for (const ex of [-0.22, 0.22]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.02), eye); e.position.set(ex, 3.75, -0.56); root.add(e); }
  const armL = hang(box(0.7, 2.1, 0.7, rock, mats), 2.1, -1.5, 3.1, 0);
  const armR = hang(box(0.7, 2.1, 0.7, rock, mats), 2.1, 1.5, 3.1, 0);
  for (const a of [armL, armR]) { const fist = box(0.85, 0.6, 0.85, rockD, mats); fist.position.y = -2.2; a.add(fist); }
  root.add(legL, legR, body, mossTop, head, core, armL, armR);
  return { root, parts: { body, legL, legR, armL, armR, armRest: 0.1 } };
}

// 動物「モコブタ」（21 の 2章・オリジナル）：クリーム色のもこもこの体、茶色の小さな頭と丸い耳
function buildPig(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const body = box(0.85, 0.6, 1.0, 0xf3e6c8, mats);
  body.position.y = 0.6;
  const fluff = box(0.95, 0.2, 0.9, 0xfff6e0, mats);
  fluff.position.y = 0.95;
  const head = box(0.45, 0.42, 0.4, 0x8a5a3a, mats);
  head.position.set(0, 0.78, -0.62);
  for (const ex of [-0.17, 0.17]) { const e = box(0.14, 0.12, 0.08, 0x6a4028, mats); e.position.set(ex, 1.02, -0.6); root.add(e); }
  const eye = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const ex of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.02), eye); e.position.set(ex, 0.84, -0.83); root.add(e); }
  const legL = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, -0.25, 0.32, -0.25);
  const legR = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, 0.25, 0.32, -0.25);
  const legL2 = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, -0.25, 0.32, 0.3);
  const legR2 = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, 0.25, 0.32, 0.3);
  root.add(body, fluff, head, legL, legR, legL2, legR2);
  return { root, parts: { body, legL, legR } };
}

// 動物「コケドリ」（21 の 2章・オリジナル）：苔みたいな緑の羽、オレンジのくちばし、葉っぱの尾
function buildChicken(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const body = box(0.42, 0.38, 0.55, 0x6f9e48, mats);
  body.position.y = 0.42;
  const head = box(0.3, 0.3, 0.3, 0x86b85a, mats);
  head.position.set(0, 0.72, -0.28);
  const beak = box(0.12, 0.08, 0.14, 0xf29a2e, mats);
  beak.position.set(0, 0.7, -0.48);
  const tail = box(0.3, 0.3, 0.08, 0x3f7a2a, mats);
  tail.position.set(0, 0.62, 0.3);
  tail.rotation.x = -0.5;
  const eye = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const ex of [-0.1, 0.1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), eye); e.position.set(ex, 0.78, -0.44); root.add(e); }
  const legL = hang(box(0.06, 0.24, 0.06, 0xf29a2e, mats), 0.24, -0.1, 0.24, 0);
  const legR = hang(box(0.06, 0.24, 0.06, 0xf29a2e, mats), 0.24, 0.1, 0.24, 0);
  root.add(body, head, beak, tail, legL, legR);
  return { root, parts: { body, legL, legR } };
}

export class Mobs {
  list: Mob[] = [];
  private spawnTimer = 0;

  constructor(private scene: THREE.Scene) {}

  private size(kind: MobKind) {
    const s = stat(kind);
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
    const built = kind === 'zombie' ? buildZombie(mats) : kind === 'shadow' ? buildShadow(mats) : kind === 'giant' ? buildGiant(mats) : kind === 'pig' ? buildPig(mats) : kind === 'chicken' ? buildChicken(mats) : buildMushroom(mats);
    built.root.position.set(x, y, z);
    this.scene.add(built.root);
    const m: Mob = {
      kind, x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0, yaw: 0, hp: stat(kind).hp, onGround: false, invuln: 0, cooldown: 0, swell: 0,
      wander: { dx: 0, dz: 0, t: 0 }, walk: 0, attackAnim: 0, slam: 0, smash: 0, flee: 0, root: built.root, parts: built.parts, mats,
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

  /** ランダムな出現（16 の 3章、夜は 17 の 2章）。出したら true */
  trySpawn(world: World, px: number, pz: number, rand: Rand, night = false, lightAt: (x: number, y: number, z: number) => number = () => 0): boolean {
    if (++this.spawnTimer < M.spawnIntervalTicks) return false;
    this.spawnTimer = 0;
    const cap = night ? M.nightMaxHostile : M.maxHostile;
    const count = this.list.filter((m) => m.kind !== 'giant' && !isAnimal(m.kind)).length;
    if (count >= cap || rand() >= (night ? M.nightSpawnChance : M.spawnChance)) return false;
    let kind: MobKind;
    if (night && !this.list.some((m) => m.kind === 'giant') && rand() < M.giantChance) kind = 'giant';
    else if (night && rand() < M.shadowShare) kind = 'shadow';
    else kind = rand() < M.zombieShare ? 'zombie' : 'bomb_mushroom';
    const minD = kind === 'giant' ? M.giant.minDist : M.minDist;
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = rand() * Math.PI * 2;
      const d = minD + rand() * (M.maxDist - minD);
      const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
      let y = world.surfaceY(x, z);
      if (y <= 0) continue; // まだ読み込んでいない所
      // 半分は地下（洞窟）の暗い空き地を探す（22 の 3章）。巨人とカゲノコは地上だけ
      if (kind !== 'giant' && kind !== 'shadow' && rand() < M.caveShare) {
        let yy = 5 + Math.floor(rand() * Math.max(1, y - 8)), found = -1;
        for (let k = 0; k < 24 && yy > 1; k++, yy--) if (isSolid(world.get(x, yy, z)) && world.get(x, yy + 1, z) === 0 && world.get(x, yy + 2, z) === 0) { found = yy; break; }
        if (found < 0) continue;
        y = found;
      }
      if (isLiquid(world.get(x, y + 1, z)) || isSolid(world.get(x, y + 1, z)) || isSolid(world.get(x, y + 2, z))) continue;
      // 明るい所には出ない（たいまつのそば・昼の地上）
      if (lightAt(x, y + 1, z) > M.maxSpawnLight) continue;
      if (kind === 'giant' && this.collides(world, kind, x + 0.5, y + 1, z + 0.5)) continue; // 巨人が入る広さが要る
      if (kind === 'shadow') {
        // 2〜3体の群れ
        const [lo, hi] = M.shadow.pack;
        const n = Math.min(cap - count, lo + Math.floor(rand() * (hi - lo + 1))); // 上限を超えない
        for (let i = 0; i < n; i++) {
          const ox = x + 0.5 + (rand() - 0.5) * 3, oz = z + 0.5 + (rand() - 0.5) * 3;
          const oy = world.surfaceY(Math.floor(ox), Math.floor(oz)) + 1;
          if (!this.collides(world, kind, ox, oy, oz)) this.add(kind, ox, oy, oz);
        }
        return true;
      }
      this.add(kind, x + 0.5, y + 1, z + 0.5);
      return true;
    }
    return false;
  }

  private animalTimer = 0;
  /** 動物の出現（21 の 2章）：昼、草の上、プレイヤーから 24〜44マス */
  trySpawnAnimal(world: World, px: number, pz: number, rand: Rand, night: boolean): boolean {
    if (++this.animalTimer < A.spawnIntervalTicks) return false;
    this.animalTimer = 0;
    if (night || this.list.filter((m) => isAnimal(m.kind)).length >= A.max || rand() >= A.spawnChance) return false;
    const kind: MobKind = rand() < A.pigShare ? 'pig' : 'chicken';
    for (let attempt = 0; attempt < 6; attempt++) {
      const a = rand() * Math.PI * 2, d = M.minDist + rand() * (M.maxDist - M.minDist);
      const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
      const y = world.surfaceY(x, z);
      if (y <= 0 || world.get(x, y, z) !== GRASS_ID || isSolid(world.get(x, y + 1, z))) continue;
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
    if (m.kind === 'giant') knock *= M.giant.knockbackTaken; // 巨人は吹き飛ばされにくい
    if (knock > 0) {
      const dx = m.x - fromX, dz = m.z - fromZ;
      const l = Math.hypot(dx, dz) || 1;
      m.vx += (dx / l) * knock;
      m.vz += (dz / l) * knock;
      m.vy = Math.max(m.vy, m.kind === 'giant' ? 0 : 4);
      m.onGround = false;
    }
    if (m.kind === 'bomb_mushroom') m.swell = Math.max(0, m.swell - 10);
    if (isAnimal(m.kind)) m.flee = A.fleeTicks;
    return m.hp <= 0;
  }

  /** 1ティック分の動き（16 の 4章） */
  tick(world: World, px: number, py: number, pz: number, rand: Rand, ev: MobEvents, night = false) {
    const dt = 1 / B.ticksPerSecond;
    for (const m of [...this.list]) {
      m.px = m.x; m.py = m.y; m.pz = m.z;
      const S = stat(m.kind) as { speed: number; sight?: number };
      const dx = px - m.x, dz = pz - m.z;
      const dist = Math.hypot(dx, dz);
      const dist3 = Math.hypot(dx, py - m.y, dz);
      if (dist > M.despawnDist) { this.remove(m); continue; }
      // 夜明け：カゲノコは煙になって消える（17 の 2章）
      if (m.kind === 'shadow' && !night) { ev.vanish(m); this.remove(m); continue; }
      if (m.invuln > 0) m.invuln--;
      if (m.cooldown > 0) m.cooldown--;
      if (m.attackAnim > 0) m.attackAnim--;

      let mx = 0, mz = 0;
      const animal = isAnimal(m.kind);
      if (m.flee > 0) m.flee--;
      const chasing = !animal && dist < (S.sight ?? 0);
      if (chasing) { mx = dx / (dist || 1); mz = dz / (dist || 1); m.yaw = Math.atan2(-mx, -mz); }
      else {
        if (--m.wander.t <= 0) {
          const idle = rand() < 0.4;
          const a = rand() * Math.PI * 2;
          m.wander = { dx: idle ? 0 : Math.cos(a), dz: idle ? 0 : Math.sin(a), t: 40 + Math.floor(rand() * 60) };
        }
        mx = m.wander.dx * 0.5; mz = m.wander.dz * 0.5;
        // 叩かれた動物は、プレイヤーから離れる向きに走って逃げる
        if (animal && m.flee > 0) { mx = -dx / (dist || 1) * 1.6; mz = -dz / (dist || 1) * 1.6; }
        if (mx || mz) m.yaw = Math.atan2(-mx, -mz);
      }

      if (m.kind === 'zombie' || m.kind === 'shadow') {
        const z = M[m.kind];
        if (chasing && dist < z.reach && Math.abs(py - m.y) < 1.6) {
          mx = mz = 0;
          if (m.cooldown === 0) { m.cooldown = z.cooldown; m.attackAnim = 6; ev.hitPlayer(m, z.attack); }
        }
      } else if (m.kind === 'giant') {
        // 振り下ろし：4マス以内で1秒の予告 → まわりをまとめて攻撃（17 の 4章）
        const G = M.giant;
        if (m.slam > 0) {
          mx = mz = 0;
          if (--m.slam === 0) { ev.slam(m); m.cooldown = G.slamCooldown; m.attackAnim = 8; }
        } else if (chasing && dist3 < G.slamRange && m.cooldown === 0) {
          m.slam = G.slamWindup;
          mx = mz = 0;
        }
      } else if (animal) {
        // 動物は何もしない（うろうろ歩くだけ）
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
      const nz0 = m.z + m.vz * dt;
      const blocked = this.collides(world, m.kind, nx, m.y, m.z) || this.collides(world, m.kind, m.x, m.y, nz0);
      // 巨人：前に壁があれば壊して進む（17 の 4章）
      if (m.kind === 'giant' && blocked && chasing && (mx || mz) && --m.smash <= 0) {
        m.smash = M.giant.smashTicks;
        const cells = this.frontCells(world, m, mx, mz);
        if (cells.length) ev.smash(m, cells);
      }
      if (!this.collides(world, m.kind, nx, m.y, m.z)) m.x = nx; else m.vx = 0;
      const nz = m.z + m.vz * dt;
      if (!this.collides(world, m.kind, m.x, m.y, nz)) m.z = nz; else m.vz = 0;
      const ny = m.y + m.vy * dt;
      if (!this.collides(world, m.kind, m.x, ny, m.z)) { m.y = ny; m.onGround = false; }
      else { if (m.vy < 0) { m.onGround = true; m.y = Math.ceil(ny - 1e-6); while (this.collides(world, m.kind, m.x, m.y, m.z)) m.y += 0.05; } m.vy = 0; }
      if (m.y < -10) { this.remove(m); continue; }
      // マグマブロックの上ではやけど（17 の 5章）。岩の巨人は平気
      if (m.onGround && m.kind !== 'giant' && m.invuln === 0) {
        const hot = block(world.get(Math.floor(m.x), Math.floor(m.y - 0.05), Math.floor(m.z)))?.hot;
        if (hot && this.hurt(m, hot, m.x, m.z, 0)) { ev.killed(m); continue; }
      }
      m.walk += Math.hypot(m.x - m.px, m.z - m.pz);
    }
  }

  /** 巨人の体の少し前にある、壊せるブロック（石より柔らかい物） */
  private frontCells(world: World, m: Mob, mx: number, mz: number): [number, number, number][] {
    const { w, h } = this.size(m.kind);
    const hw = w / 2;
    const fx = m.x + Math.sign(mx) * 0.6, fz = m.z + Math.sign(mz) * 0.6;
    const out: [number, number, number][] = [];
    for (let by = Math.floor(m.y + 0.5); by <= Math.floor(m.y + h - 0.01); by++)
      for (let bz = Math.floor(fz - hw); bz <= Math.floor(fz + hw - 0.01); bz++)
        for (let bx = Math.floor(fx - hw); bx <= Math.floor(fx + hw - 0.01); bx++) {
          const d = block(world.get(bx, by, bz));
          if (!d || !d.solid || d.hardness < 0 || d.hardness > M.giant.smashMaxHardness) continue;
          out.push([bx, by, bz]);
        }
    return out;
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
        const rest = m.parts.armRest ?? 1.45;
        const hit = m.attackAnim > 0 ? Math.sin((m.attackAnim / 6) * Math.PI) * 0.6 : 0;
        // 巨人：予告の間は腕を高く振り上げる
        const raise = m.kind === 'giant' && m.slam > 0 ? Math.PI * 0.9 * (1 - m.slam / M.giant.slamWindup) : 0;
        m.parts.armL.rotation.x = rest + sw * 0.15 - hit + raise;
        m.parts.armR.rotation.x = rest - sw * 0.15 - hit + raise;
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
