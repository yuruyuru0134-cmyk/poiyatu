// ボートとトロッコ（73 章）。プレイヤーが乗って動かす。数値は本家に合わせた（R-170）
import * as THREE from 'three';
import { B } from '../core/balance';
import { block, isLiquid, isSolid } from '../core/registry';
import { DIRV, OPP, exits, slopeY, type Dir, type RailShape } from '../gameplay/rails';
import type { World } from '../world/world';

export interface Vehicle { kind: 'boat' | 'minecart' | 'flying_carpet'; x: number; y: number; z: number; yaw: number; vx: number; vy: number; vz: number; mesh: THREE.Group; ridden: boolean;
  /** トロッコ：今の向きと速さ（向きに沿って +） */ dir?: Dir; speed?: number; hits?: number }

const V = B.vehicles;

/** レールの形（ブロックの名前 rail_xx から） */
export function railShape(world: World, x: number, y: number, z: number): { sh: RailShape; powered: boolean } | null {
  const d = block(world.get(x, y, z));
  if (!d?.rail) return null;
  return { sh: d.rail as RailShape, powered: !!d.powered };
}

function boatMesh(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x9a6a38 }), dark = new THREE.MeshLambertMaterial({ color: 0x6a4626 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); };
  box(1.2, 0.1, 1.9, 0, 0.05, 0, dark);
  box(0.1, 0.4, 1.9, -0.6, 0.25, 0, wood); box(0.1, 0.4, 1.9, 0.6, 0.25, 0, wood);
  box(1.3, 0.4, 0.1, 0, 0.25, -0.95, wood); box(1.3, 0.4, 0.1, 0, 0.25, 0.95, wood);
  box(1.1, 0.06, 0.25, 0, 0.3, 0.2, wood);
  return g;
}
/** 空とぶじゅうたん（82 章）：赤い布に 金のふちと 青いもよう、四すみに ふさ */
function carpetMesh(): THREE.Group {
  const g = new THREE.Group();
  const red = new THREE.MeshLambertMaterial({ color: 0xc8303a }), gold = new THREE.MeshLambertMaterial({ color: 0xf2d040 }), blue = new THREE.MeshLambertMaterial({ color: 0x3a6ad0 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.6), red); base.position.y = 0.05; g.add(base);
  for (const z of [-0.78, 0.78]) { const e = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.06, 0.06), gold); e.position.set(0, 0.06, z); g.add(e); }
  for (const x of [-0.53, 0.53]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.6), gold); e.position.set(x, 0.06, 0); g.add(e); }
  const mid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.055, 0.8), blue); mid.position.y = 0.06; g.add(mid);
  for (const x of [-0.55, 0.55]) for (const z of [-0.8, 0.8]) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.06), gold); t.position.set(x, 0.0, z); g.add(t); }
  return g;
}

function cartMesh(): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshLambertMaterial({ color: 0x8a8c94 }), dark = new THREE.MeshLambertMaterial({ color: 0x3a3c44 });
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); };
  box(0.9, 0.08, 1.1, 0, 0.18, 0, dark);
  box(0.08, 0.45, 1.1, -0.45, 0.42, 0, iron); box(0.08, 0.45, 1.1, 0.45, 0.42, 0, iron);
  box(0.98, 0.45, 0.08, 0, 0.42, -0.55, iron); box(0.98, 0.45, 0.08, 0, 0.42, 0.55, iron);
  for (const x of [-0.4, 0.4]) for (const z of [-0.35, 0.35]) box(0.06, 0.2, 0.2, x, 0.1, z, dark);
  return g;
}

export class Vehicles {
  list: Vehicle[] = [];
  constructor(private scene: THREE.Scene) {}

  add(kind: 'boat' | 'minecart' | 'flying_carpet', x: number, y: number, z: number, yaw = 0): Vehicle {
    const mesh = kind === 'boat' ? boatMesh() : kind === 'flying_carpet' ? carpetMesh() : cartMesh();
    this.scene.add(mesh);
    const v: Vehicle = { kind, x, y, z, yaw, vx: 0, vy: 0, vz: 0, mesh, ridden: false, speed: 0, hits: 0 };
    if (kind === 'minecart') v.dir = Math.abs(Math.sin(yaw)) > Math.abs(Math.cos(yaw)) ? (Math.sin(yaw) > 0 ? 'w' : 'e') : Math.cos(yaw) > 0 ? 'n' : 's';
    this.list.push(v);
    return v;
  }

  remove(v: Vehicle) {
    this.scene.remove(v.mesh);
    v.mesh.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.list.splice(this.list.indexOf(v), 1);
  }

  /** 画面の線の先のボート・トロッコ */
  pick(o: THREE.Vector3, d: THREE.Vector3, max: number): Vehicle | null {
    let best: Vehicle | null = null, bd = max;
    for (const v of this.list) {
      const bb = new THREE.Box3(new THREE.Vector3(v.x - 0.7, v.y, v.z - 0.7), new THREE.Vector3(v.x + 0.7, v.y + 0.7, v.z + 0.7));
      const hit = new THREE.Ray(o, d).intersectBox(bb, new THREE.Vector3());
      if (hit) { const dist = hit.distanceTo(o); if (dist < bd) { bd = dist; best = v; } }
    }
    return best;
  }

  /** 1こま分。乗っている時は forward（前に進む -1〜1）と yaw（向き）を使う */
  update(world: World, dt: number, input: { forward: number; yaw: number; up?: boolean }) {
    for (const v of this.list) {
      if (v.kind === 'flying_carpet') this.carpet(world, v, dt, input);
      else if (v.kind === 'boat') this.boat(world, v, dt, input);
      else this.cart(world, v, dt, input);
      v.mesh.position.set(v.x, v.y, v.z);
      v.mesh.rotation.y = v.yaw;
    }
  }

  /** 空とぶじゅうたん：乗っている間は 前へ 進み、ジャンプで 上がる。何もしないと ゆっくり 下がる。だれも 乗っていなければ その場に うかぶ */
  private carpet(world: World, v: Vehicle, dt: number, input: { forward: number; yaw: number; up?: boolean }) {
    const C = B.carpet;
    const below = isSolid(world.get(Math.floor(v.x), Math.floor(v.y - 0.05), Math.floor(v.z)));
    if (v.ridden) {
      v.yaw = input.yaw;
      const f = Math.max(0, input.forward);
      const k = Math.min(1, dt * 3);
      v.vx += (-Math.sin(v.yaw) * C.speed * f - v.vx) * k; v.vz += (-Math.cos(v.yaw) * C.speed * f - v.vz) * k;
      v.vy = input.up ? C.climb : below ? 0 : -C.sink;
    } else { v.vx *= 0.9; v.vz *= 0.9; v.vy = 0; }
    const free = (x: number, y: number, z: number) => !isSolid(world.get(Math.floor(x), Math.floor(y + 0.1), Math.floor(z))) && !isSolid(world.get(Math.floor(x), Math.floor(y + 1.6), Math.floor(z)));
    const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, ny = Math.min(125, v.y + v.vy * dt);
    if (free(nx, v.y, v.z)) v.x = nx; else v.vx = 0;
    if (free(v.x, v.y, nz)) v.z = nz; else v.vz = 0;
    if (free(v.x, ny, v.z)) v.y = ny; else v.vy = 0;
    v.mesh.rotation.z = Math.sin(performance.now() / 300) * 0.04;
  }

  /** ボート：水の上に浮かぶ。水の上は速さ8、氷の上は40、地面の上はほとんど進まない（本家と同じ） */
  private boat(world: World, v: Vehicle, dt: number, input: { forward: number; yaw: number }) {
    const bx = Math.floor(v.x), bz = Math.floor(v.z);
    const below = world.get(bx, Math.floor(v.y - 0.05), bz), at = world.get(bx, Math.floor(v.y + 0.3), bz);
    const onWater = isLiquid(at) || isLiquid(below);
    const onIce = !!block(below)?.ice;
    if (isLiquid(at)) { v.vy = 2; } // 沈んでいれば浮く
    else if (onWater) { v.vy = 0; v.y = Math.floor(v.y - 0.05) + 0.9; } // 水面にのる
    else if (!isSolid(below)) v.vy = Math.max(-20, v.vy - 20 * dt);
    else { v.vy = 0; }
    const max = onWater ? V.boatWater : onIce ? V.boatIce : V.boatLand;
    if (v.ridden) {
      v.yaw = input.yaw;
      const f = Math.max(0, input.forward);
      const tx = -Math.sin(v.yaw) * max * f, tz = -Math.cos(v.yaw) * max * f;
      const k = Math.min(1, dt * (onIce ? 0.6 : 2));
      v.vx += (tx - v.vx) * k; v.vz += (tz - v.vz) * k;
    } else { const k = Math.min(1, dt * (onIce ? 0.2 : 2)); v.vx -= v.vx * k; v.vz -= v.vz * k; }
    const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, ny = v.y + v.vy * dt;
    const solidAt = (x: number, z: number) => isSolid(world.get(Math.floor(x), Math.floor(v.y + 0.3), Math.floor(z)));
    if (!solidAt(nx + Math.sign(v.vx) * 0.6, v.z)) v.x = nx; else v.vx = 0;
    if (!solidAt(v.x, nz + Math.sign(v.vz) * 0.6)) v.z = nz; else v.vz = 0;
    if (!isSolid(world.get(bx, Math.floor(ny), bz))) v.y = ny; else { v.y = Math.floor(ny) + 1; v.vy = 0; }
  }

  /** トロッコ：レールにそって走る。金のレールで速くなる（いつも動いている。本家はレッドストーンで動く） */
  private cart(world: World, v: Vehicle, dt: number, input: { forward: number; yaw: number }) {
    let cx = Math.floor(v.x), cy = Math.floor(v.y + 0.1), cz = Math.floor(v.z);
    let r = railShape(world, cx, cy, cz);
    if (!r) { const r2 = railShape(world, cx, cy - 1, cz); if (r2) { cy--; r = r2; } }
    if (!r) {
      // レールの外：ふつうに落ちて止まる
      v.speed = 0;
      v.vy = isSolid(world.get(cx, Math.floor(v.y - 0.05), cz)) ? 0 : Math.max(-20, v.vy - 20 * dt);
      v.y += v.vy * dt;
      if (v.vy === 0) v.y = Math.max(v.y, Math.floor(v.y - 0.05) + 1);
      return;
    }
    let sp = v.speed ?? 0;
    const [e1, e2] = exits(r.sh);
    let dir = v.dir ?? e1;
    if (dir !== e1 && dir !== e2 && OPP[dir] !== e1 && OPP[dir] !== e2) dir = e1; // 曲がりに入った
    // 押す：乗っている人が前を押すと 少し進む
    if (v.ridden && input.forward > 0.1 && Math.abs(sp) < V.cartPush) {
      const fx = -Math.sin(input.yaw), fz = -Math.cos(input.yaw);
      const best = [e1, e2].sort((a, b) => (DIRV[b][0] * fx + DIRV[b][1] * fz) - (DIRV[a][0] * fx + DIRV[a][1] * fz))[0];
      dir = best; sp = Math.max(sp, V.cartPush);
    }
    if (r.powered) sp = Math.min(V.cartMax, sp + V.cartBoost * dt + (sp === 0 ? 1 : 0));
    // 坂：下りで速く、上りで遅く
    if (r.sh[0] === 'a') sp += (dir === r.sh[1] ? -1 : 1) * V.cartSlope * dt;
    sp = sp * Math.pow(V.cartFriction, dt * 20);
    if (sp < 0) { dir = OPP[dir] as Dir; sp = -sp; }
    if (sp < 0.05 && !r.powered) sp = 0;
    sp = Math.min(sp, V.cartMax);
    // 進む：まず今のマスの中心線にそろえる
    let dist = sp * dt;
    for (let k = 0; k < 4 && dist > 1e-4; k++) {
      const [ex1, ex2] = exits(r!.sh);
      // 曲がり：入ってきた向きと反対の出口へ
      if (dir !== ex1 && dir !== ex2) { const from = OPP[dir]; dir = (from === ex1 ? ex2 : ex1); }
      const [dx, dz] = DIRV[dir];
      // 曲がりでは、まず中心へ。中心から出口へ
      const centerX = cx + 0.5, centerZ = cz + 0.5;
      if (dx !== 0) v.z += (centerZ - v.z) * Math.min(1, dist * 2);
      if (dz !== 0) v.x += (centerX - v.x) * Math.min(1, dist * 2);
      const edge = dx > 0 ? cx + 1 : dx < 0 ? cx : dz > 0 ? cz + 1 : cz;
      const pos = dx !== 0 ? v.x : v.z;
      const left = Math.abs(edge - pos);
      const step = Math.min(dist, left + 0.001);
      if (dx !== 0) v.x += dx * step; else v.z += dz * step;
      dist -= step;
      const t = dx !== 0 ? (dx > 0 ? v.x - cx : cx + 1 - v.x) : (dz > 0 ? v.z - cz : cz + 1 - v.z);
      v.y = cy + slopeY(r!.sh, OPP[dir] as Dir, Math.min(1, Math.max(0, t))) + 0.0625;
      if (step >= left) {
        // 次のマスへ
        const ny = r!.sh === 'a' + dir ? cy + 1 : cy;
        const nx = cx + dx, nz = cz + dz;
        let nr = railShape(world, nx, ny, nz), nyy = ny;
        if (!nr) { nr = railShape(world, nx, ny - 1, nz); nyy = ny - 1; }
        if (!nr || !exits(nr.sh).includes(OPP[dir] as Dir)) { // 行き止まり：止まる
          if (dx !== 0) v.x = edge - dx * 0.01; else v.z = edge - dz * 0.01;
          sp = 0; break;
        }
        cx = nx; cy = nyy; cz = nz; r = nr;
      }
    }
    v.dir = dir; v.speed = sp;
    v.yaw = dir === 'n' || dir === 's' ? 0 : Math.PI / 2;
  }
}
