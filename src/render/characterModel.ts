// キャラの3Dモデル（頭が大きめの2頭身半。すべてオリジナル）と、手に持つ物（14 の 2章・6章）
import * as THREE from 'three';
import { rbox } from './surfaceTex';
import { characterLook } from './characterLook';
import type { CharacterDef } from '../entity/character';
import { block, blockId, item } from '../core/registry';
import { iconMainColor, toolIconPixels } from '../ui/icons';
import type { Renderer } from './renderer';

// 部品の大きさ（合計の高さ 約1.77。当たり判定 1.8 に収める）
export const DIM = { head: 0.62, bodyW: 0.5, bodyH: 0.6, bodyD: 0.3, arm: 0.17, armH: 0.55, leg: 0.22, legH: 0.55 };

export interface CharacterParts {
  root: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  hand: THREE.Group; // 右手の先（持ち物を付ける場所）
  /** 体（防具を重ねる。79 章） */
  body?: THREE.Mesh;
  armorParts?: THREE.Object3D[];
}

/** キャラを作る。足元が原点、正面は -z。絵は characterLook（80 章） */
export function buildCharacter(c: CharacterDef): CharacterParts {
  const root = new THREE.Group();
  const L = characterLook(c);
  const hairM = L.hairTop;

  // 脚（付け根を回転の中心にする）：ズボンと くつ（くつ底つき）
  const mkLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, DIM.legH, 0);
    const pants = new THREE.Mesh(rbox(DIM.leg, DIM.legH - 0.1, DIM.leg), L.pants);
    pants.position.y = -(DIM.legH - 0.1) / 2;
    const shoe = new THREE.Mesh(rbox(DIM.leg + 0.03, 0.12, DIM.leg + 0.07), L.shoe);
    shoe.position.set(0, -DIM.legH + 0.06, -0.03);
    g.add(pants, shoe);
    root.add(g);
    return g;
  };
  const legL = mkLeg(-0.12);
  const legR = mkLeg(0.12);

  const body = new THREE.Mesh(rbox(DIM.bodyW, DIM.bodyH, DIM.bodyD), L.shirt);
  body.position.y = DIM.legH + DIM.bodyH / 2;
  root.add(body);
  // ベルト（金の バックル）
  const belt = new THREE.Mesh(rbox(DIM.bodyW + 0.02, 0.07, DIM.bodyD + 0.02), L.belt);
  belt.position.y = DIM.legH + 0.04;
  root.add(belt);

  // 腕（肩を回転の中心にする）。袖口つきの袖と、指のすじの手
  const shoulderY = DIM.legH + DIM.bodyH - 0.05;
  const mkArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, shoulderY, 0);
    const sleeve = new THREE.Mesh(rbox(DIM.arm, DIM.armH * 0.6, DIM.arm), L.sleeve);
    sleeve.position.y = -DIM.armH * 0.3;
    const handM = new THREE.Mesh(rbox(DIM.arm * 0.95, DIM.armH * 0.4, DIM.arm * 0.95), L.hand);
    handM.position.y = -DIM.armH * 0.8;
    g.add(sleeve, handM);
    root.add(g);
    return g;
  };
  const armL = mkArm(-(DIM.bodyW / 2 + DIM.arm / 2));
  const armR = mkArm(DIM.bodyW / 2 + DIM.arm / 2);
  const hand = new THREE.Group();
  hand.position.set(0, -DIM.armH + 0.02, -0.05);
  armR.add(hand);

  // 頭：6つの面に それぞれの絵（顔・耳・後ろ髪）
  const head = new THREE.Group();
  head.position.y = DIM.legH + DIM.bodyH;
  const headMesh = new THREE.Mesh(rbox(DIM.head, DIM.head, DIM.head), L.head);
  headMesh.position.y = DIM.head / 2;
  head.add(headMesh);
  if (c.hairStyle === 'short' || c.hairStyle === 'long') {
    // 頭の上の 髪のかさと、はねた毛
    const capH = new THREE.Mesh(rbox(DIM.head + 0.05, 0.12, DIM.head + 0.05), hairM);
    capH.position.y = DIM.head - 0.03;
    capH.userData.hair = true; head.add(capH);
    for (const [tx, tz, ry, s] of [[-0.12, 0.05, 0.4, 1], [0.08, -0.1, -0.3, 0.85], [0.15, 0.12, 0.2, 0.7]]) {
      const tuft = new THREE.Mesh(rbox(0.14 * s, 0.1 * s, 0.16 * s), hairM);
      tuft.position.set(tx, DIM.head + 0.05, tz);
      tuft.rotation.set(0.25, ry, 0.15);
      tuft.userData.hair = true; head.add(tuft);
    }
    // 後ろの 髪のふくらみ
    const backH = new THREE.Mesh(rbox(DIM.head + 0.04, c.hairStyle === 'long' ? DIM.head + 0.28 : DIM.head * 0.55, 0.07), hairM);
    backH.position.set(0, c.hairStyle === 'long' ? DIM.head / 2 - 0.13 : DIM.head * 0.68, DIM.head / 2 + 0.025);
    backH.userData.hair = true; head.add(backH);
    if (c.hairStyle === 'long') {
      for (const sx of [-1, 1]) {
        const lock = new THREE.Mesh(rbox(0.07, DIM.head * 0.95, 0.16), hairM);
        lock.position.set(sx * (DIM.head / 2 + 0.025), DIM.head * 0.36, -0.12);
        lock.userData.hair = 'lock'; head.add(lock);
      }
    }
  } else if (c.hairStyle === 'cap') {
    const capMat = L.shirt[4];
    const capM = new THREE.Mesh(rbox(DIM.head + 0.05, 0.18, DIM.head + 0.05), capMat);
    capM.position.y = DIM.head - 0.04;
    const brim = new THREE.Mesh(rbox(DIM.head * 0.8, 0.04, 0.22), capMat);
    brim.position.set(0, DIM.head - 0.12, -DIM.head / 2 - 0.1);
    capM.userData.hair = true; brim.userData.hair = true;
    head.add(capM, brim);
  }
  root.add(head);
  return { root, head, armL, armR, legL, legR, hand, body };
}

/** 歩く・腕を振る動き。walk は歩いた距離、speed は 0〜1、swing は 0〜1（腕振りの進み） */
export function animateCharacter(p: CharacterParts, walk: number, speed: number, swing: number) {
  const a = Math.sin(walk * 2.2) * 0.8 * speed;
  p.legL.rotation.x = a;
  p.legR.rotation.x = -a;
  p.armL.rotation.x = -a * 0.8;
  p.armR.rotation.x = a * 0.8 - (swing > 0 ? Math.sin(swing * Math.PI) * 1.4 : 0) - 0.15;
}

// ---- 手に持つ物 ----
const heldGeoCache = new Map<string, THREE.BufferGeometry | null>();
const heldMat = new THREE.MeshBasicMaterial({ vertexColors: true });

/** ドット絵を 1マスずつ 厚みのある立体にする（79 章）。表と裏は その色、横の面は 少し暗く */
export function voxelIconGeometry(pix: (string | null)[], size = 0.5, depth = 0.04): THREE.BufferGeometry {
  const n = Math.round(Math.sqrt(pix.length)), S = size / n, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? null : pix[y * n + x]);
  const c = new THREE.Color();
  const quad = (v: number[][], k: number, hex: string) => {
    const b = pos.length / 3;
    c.set(hex).multiplyScalar(k);
    for (const p of v) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const h = depth / 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const hex = at(x, y);
    if (!hex) continue;
    const x0 = (x - n / 2) * S, x1 = x0 + S, y1 = (n / 2 - y) * S, y0 = y1 - S;
    quad([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], 1, hex);
    quad([[x1, y0, -h], [x0, y0, -h], [x0, y1, -h], [x1, y1, -h]], 0.82, hex);
    if (!at(x - 1, y)) quad([[x0, y0, -h], [x0, y0, h], [x0, y1, h], [x0, y1, -h]], 0.7, hex);
    if (!at(x + 1, y)) quad([[x1, y0, h], [x1, y0, -h], [x1, y1, -h], [x1, y1, h]], 0.62, hex);
    if (!at(x, y - 1)) quad([[x0, y1, h], [x1, y1, h], [x1, y1, -h], [x0, y1, -h]], 0.9, hex);
    if (!at(x, y + 1)) quad([[x0, y0, -h], [x1, y0, -h], [x1, y0, h], [x0, y0, h]], 0.55, hex);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.userData.shared = true;
  return g;
}

/** 持ち物の3Dモデル。ブロックは小さな立方体、道具は ドット絵を 厚みのある立体に（79 章） */
export function buildHeldItem(r: Renderer, key: string | null): THREE.Object3D | null {
  if (!key) return null;
  const def = item(key);
  if (!def) return null;
  if (def.placeBlock) {
    const b = block(blockId(def.placeBlock))!;
    return new THREE.Mesh(r.boxWithUV(0.28, r.blockFaceUVs(b.textures)), r.itemMat);
  }
  if (!heldGeoCache.has(key)) { const p = toolIconPixels(key); heldGeoCache.set(key, p ? voxelIconGeometry(p) : null); }
  const geo = heldGeoCache.get(key);
  if (!geo) return null;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, heldMat));
  return g;
}

/** 着ている防具を 体に重ねる（79 章）。armor は 頭・胴・脚・足 の4つ（無ければ null） */
export function dressArmor(p: CharacterParts, armor: (string | null)[]) {
  for (const o of p.armorParts ?? []) o.parent?.remove(o);
  // かぶとを かぶったら、上に出る 髪は かくす（80 章）
  for (const o of p.head.children) if (o.userData.hair && o.userData.hair !== 'lock') o.visible = !armor[0];
  p.armorParts = [];
  const put = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
    const mesh = new THREE.Mesh(rbox(w, h, d), m);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    p.armorParts!.push(mesh);
    return mesh;
  };
  armor.forEach((key, slot) => {
    if (!key) return;
    const hex = iconMainColor(key);
    if (!hex || key === 'elytra') return;
    const m = new THREE.MeshLambertMaterial({ color: hex });
    const trim = new THREE.MeshLambertMaterial({ color: new THREE.Color(hex).multiplyScalar(0.6) });
    const e = 0.05;
    if (slot === 0 && key === 'space_helmet') {
      // 宇宙ヘルメット（83 章）：頭を すっぽり つつむ 白いかぶとと、青い ガラスの まど
      put(p.head, DIM.head + e * 2.4, DIM.head + e * 2.4, DIM.head + e * 2.4, 0, DIM.head / 2, 0, new THREE.MeshLambertMaterial({ color: '#eef2f8' }));
      const glass = new THREE.MeshLambertMaterial({ color: '#4aa0e8', transparent: true, opacity: 0.55, emissive: new THREE.Color('#123a6a') });
      put(p.head, DIM.head * 0.78, DIM.head * 0.5, 0.02, 0, DIM.head * 0.5, -(DIM.head / 2 + e * 1.25), glass);
    } else if (slot === 0) {
      put(p.head, DIM.head + e * 2, DIM.head * 0.45, DIM.head + e * 2, 0, DIM.head * 0.78, 0, m);
      put(p.head, DIM.head + e * 2.2, 0.06, DIM.head + e * 2.2, 0, DIM.head * 0.55, 0, trim);
      for (const sx of [-1, 1]) put(p.head, 0.06, DIM.head * 0.5, DIM.head + e * 2, sx * (DIM.head / 2 + e), DIM.head * 0.32, 0.02, m);
    } else if (slot === 1 && p.body) {
      put(p.body, DIM.bodyW + e * 2, DIM.bodyH * 0.92, DIM.bodyD + e * 2, 0, 0.02, 0, m);
      put(p.body, DIM.bodyW + e * 2.4, 0.06, DIM.bodyD + e * 2.4, 0, -DIM.bodyH * 0.2, 0, trim);
      for (const arm of [p.armL, p.armR]) put(arm, DIM.arm + e * 2.2, DIM.armH * 0.3, DIM.arm + e * 2.2, 0, -DIM.armH * 0.12, 0, m);
    } else if (slot === 2) {
      for (const leg of [p.legL, p.legR]) put(leg, DIM.leg + e * 1.6, DIM.legH * 0.6, DIM.leg + e * 1.6, 0, -DIM.legH * 0.32, 0, m);
    } else if (slot === 3) {
      for (const leg of [p.legL, p.legR]) put(leg, DIM.leg + e * 1.8, DIM.legH * 0.3, DIM.leg + e * 2.2, 0, -DIM.legH + 0.15, -0.02, m);
    }
  });
}
