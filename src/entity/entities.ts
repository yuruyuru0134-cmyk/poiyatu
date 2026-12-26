import { toolIconPixels } from '../ui/icons';
import { voxelIconGeometry } from '../render/characterModel';
// 落とし物・着火した爆弾（13 の 2.3、4.2、4.5）
import * as THREE from 'three';
import { B } from '../core/balance';
import { block, blockId, isLiquid, isSolid, item } from '../core/registry';
import { flowAt } from '../gameplay/fluid';
import { isLava } from '../gameplay/lava';
import type { ItemExtra } from '../gameplay/inventory';
import type { Renderer } from '../render/renderer';
import type { World } from '../world/world';

const D = B.drops;

/** 拾える範囲（40 の 1章。本家と同じ）：体の当たり判定（幅0.6・高さ1.8）を横に1マス、上下に0.5マス広げた箱に、
 *  落とし物（大きさ0.25）が少しでも入れば拾う。前の「体の中心から 1.5マスの球」だと、2段の上の物が取れなかった */
export function inPickupBox(ix: number, iy: number, iz: number, px: number, py: number, pz: number): boolean {
  const P = D.pickupBox;
  return Math.abs(ix - px) < P.h && Math.abs(iz - pz) < P.h && iy > py - P.down && iy < py + P.up;
}

/** 落とし物が乗れるブロック（本家と同じく、葉の上にも乗る） */
const landable = (id: number) => isSolid(id);

export interface ItemEntity {
  key: string;
  count: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  age: number;
  /** 持ち物がいっぱいだったとき・投げたとき、次に拾おうとする時 */
  retry?: number;
  /** 道具の丈夫さ・強化（38 の 3章） */
  extra?: ItemExtra;
  mesh: THREE.Mesh;
}

export interface PrimedBomb {
  blockId: number;
  power: number;
  fuse: number;
  total: number;
  x: number; y: number; z: number;
  vy: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

const NON_BLOCK_COLORS: Record<string, number> = { coal: 0x2a2a2e, raw_iron: 0xc8986a };

export class Entities {
  items: ItemEntity[] = [];
  bombs: PrimedBomb[] = [];
  private geoCache = new Map<string, THREE.BufferGeometry>();
  private plainMats = new Map<string, THREE.MeshBasicMaterial>();

  private voxCache = new Map<string, THREE.BufferGeometry | null>();
  private voxMat: THREE.MeshBasicMaterial | null = null;
  constructor(private r: Renderer) {}

  private itemMesh(key: string): THREE.Mesh {
    const def = item(key);
    if (def?.placeBlock) {
      let g = this.geoCache.get(key);
      if (!g) {
        g = this.r.boxWithUV(0.25, this.r.blockFaceUVs(block(blockId(def.placeBlock))!.textures));
        this.geoCache.set(key, g);
      }
      return new THREE.Mesh(g, this.r.itemMat);
    }
    // 道具・食べ物などは ドット絵の 立体（86 章）
    let vg = this.voxCache.get(key);
    if (vg === undefined) { const px = toolIconPixels(key); vg = px ? voxelIconGeometry(px, 0.42, 0.05) : null; this.voxCache.set(key, vg); }
    if (vg) { if (!this.voxMat) { this.voxMat = new THREE.MeshBasicMaterial({ vertexColors: true }); this.voxMat.color = this.r.itemMat.color; } return new THREE.Mesh(vg, this.voxMat); }
    let m = this.plainMats.get(key);
    if (!m) {
      m = new THREE.MeshBasicMaterial({ color: NON_BLOCK_COLORS[key] ?? 0xffffff });
      this.plainMats.set(key, m);
    }
    return new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), m);
  }

  /** 落とし物を出す。近くに同じ物があれば1つの山にまとめる（13 の 4.5） */
  /** 落とし物を全部消す（別の世界へ行く時。75 章） */
  clearItems() { for (const it of this.items) this.r.scene.remove(it.mesh); this.items.length = 0; }

  /** ホッパー（74 章）：そのマスにある落とし物を吸いこむ。give は入りきらなかった数を返す */
  suckInto(x: number, y: number, z: number, give: (key: string, n: number, extra?: ItemExtra) => number) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (Math.floor(it.x) !== x || Math.floor(it.z) !== z || Math.floor(it.y) !== y) continue;
      const left = give(it.key, it.count, it.extra);
      if (left > 0) { it.count = left; continue; }
      this.r.scene.remove(it.mesh);
      this.items.splice(i, 1);
      return;
    }
  }

  dropItem(key: string, count: number, x: number, y: number, z: number, burst = 1, opt?: { extra?: ItemExtra; vel?: [number, number, number]; delay?: number }) {
    const plain = !opt?.extra || Object.values(opt.extra).every((v) => v === undefined);
    if (plain && !opt?.delay) for (const it of this.items) {
      if (it.key === key && !it.extra && Math.abs(it.x - x) < D.mergeRadius && Math.abs(it.y - y) < D.mergeRadius && Math.abs(it.z - z) < D.mergeRadius) {
        it.count += count;
        it.age = Math.min(it.age, 20);
        return;
      }
    }
    if (this.items.length >= D.maxEntities) {
      // 上限を超えたら、いちばん古いものを近くの同じアイテムに合体させる（無ければ消す）
      const old = this.items.shift()!;
      this.r.scene.remove(old.mesh);
      const near = this.items.find((o) => o.key === old.key && Math.hypot(o.x - old.x, o.z - old.z) < 6);
      if (near) near.count += old.count;
    }
    const mesh = this.itemMesh(key);
    const a = Math.random() * Math.PI * 2;
    const sp = (0.5 + Math.random() * 1.5) * burst;
    const it: ItemEntity = { key, count, x, y, z, vx: Math.cos(a) * sp, vy: 2 + Math.random() * 2 * burst, vz: Math.sin(a) * sp, age: 0, mesh };
    if (opt?.vel) [it.vx, it.vy, it.vz] = opt.vel;
    if (opt?.delay) it.retry = opt.delay;
    if (!plain) it.extra = { ...opt!.extra };
    mesh.position.set(x, y, z);
    this.r.scene.add(mesh);
    this.items.push(it);
  }

  ignite(id: number, x: number, y: number, z: number, fuseTicks: number) {
    const def = block(id)!;
    const mat = new THREE.MeshBasicMaterial({ map: this.r.atlas, color: 0xffffff });
    const mesh = new THREE.Mesh(this.r.boxWithUV(0.98, this.r.blockFaceUVs(def.textures)), mat);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    this.r.scene.add(mesh);
    this.bombs.push({ blockId: id, power: def.explosive!.power, fuse: fuseTicks, total: fuseTicks, x: x + 0.5, y, z: z + 0.5, vy: 3, mesh, mat });
  }

  /** 1ティック分の処理。爆発する爆弾を返す */
  tick(world: World, px: number, py: number, pz: number, onPickup: (key: string, count: number, extra?: ItemExtra) => number | void): PrimedBomb[] {
    const dt = 1 / B.ticksPerSecond;
    const boom: PrimedBomb[] = [];
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.fuse--;
      // 重力で落ちる
      b.vy -= 20 * dt;
      const ny = b.y + b.vy * dt;
      if (isSolid(world.get(Math.floor(b.x), Math.floor(ny), Math.floor(b.z)))) { b.vy = 0; b.y = Math.floor(ny) + 1; } else b.y = ny;
      if (b.fuse <= 0) {
        this.r.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.bombs.splice(i, 1);
        boom.push(b);
      }
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.age++;
      it.vy -= 20 * dt;
      it.vx *= 0.9; it.vz *= 0.9;
      // 水の中では浮いて、流れに乗って運ばれる（15 の 4章）
      const bx = Math.floor(it.x), by = Math.floor(it.y), bz = Math.floor(it.z);
      if (isLiquid(world.get(bx, by, bz))) {
        it.vy = Math.min(1.2, it.vy + 26 * dt);
        const [fx, fy, fz] = flowAt(world, bx, by, bz);
        it.vx += (fx * B.water.currentSpeed - it.vx) * 0.3;
        it.vz += (fz * B.water.currentSpeed - it.vz) * 0.3;
        if (fy < 0) it.vy = -B.water.fallingPush;
      }
      const nx = it.x + it.vx * dt, ny = it.y + it.vy * dt, nz = it.z + it.vz * dt;
      if (!isSolid(world.get(Math.floor(nx), Math.floor(it.y), Math.floor(it.z)))) it.x = nx; else it.vx = 0;
      if (!isSolid(world.get(Math.floor(it.x), Math.floor(it.y), Math.floor(nz)))) it.z = nz; else it.vz = 0;
      if (!landable(world.get(Math.floor(it.x), Math.floor(ny - 0.12), Math.floor(it.z)))) it.y = ny; else { it.vy = 0; it.y = Math.floor(ny - 0.12) + 1.12; }
      // 拾う：体のまわりの箱の中（拾える状態になるまで少し待つ）
      if (it.age > 10 && inPickupBox(it.x, it.y, it.z, px, py, pz) && it.age >= (it.retry ?? 0)) {
        // 持ち物がいっぱいなら、入りきらなかった分は地面に残る（19 の 1章）
        const left = onPickup(it.key, it.count, it.extra) ?? 0;
        if (left > 0) { it.count = left; it.retry = it.age + 40; continue; }
        this.r.scene.remove(it.mesh);
        this.items.splice(i, 1);
        continue;
      }
      // 溶岩に落ちた物は燃えてなくなる（51 の 4章。本家と同じ）
      if (it.age > D.despawnTicks || isLava(world.get(Math.floor(it.x), Math.floor(it.y + 0.1), Math.floor(it.z)))) {
        this.r.scene.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }
    return boom;
  }

  /** 毎フレーム：見た目だけ動かす（回転・点滅） */
  frame(time: number) {
    for (const it of this.items) {
      it.mesh.position.set(it.x, it.y + Math.sin(time * 3 + it.x) * 0.05, it.z);
      it.mesh.rotation.y = time * 1.5 + it.z;
    }
    for (const b of this.bombs) {
      b.mesh.position.set(b.x, b.y + 0.5, b.z);
      // 残り時間が少ないほど速く点滅する
      const rate = 2 + (1 - b.fuse / b.total) * 10;
      const on = Math.sin(time * rate * Math.PI) > 0;
      b.mat.color.setScalar(on ? 2.2 : 1);
      const s = 1 + (b.fuse < 10 ? (10 - b.fuse) * 0.015 : 0);
      b.mesh.scale.setScalar(s);
    }
  }
}
