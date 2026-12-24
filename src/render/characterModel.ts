// キャラの3Dモデル（頭が大きめの2頭身半。すべてオリジナル）と、手に持つ物（14 の 2章・6章）
import * as THREE from 'three';
import { rbox, surfaceTexture } from './surfaceTex';
import { PALETTE, type CharacterDef } from '../entity/character';
import { block, blockId, item } from '../core/registry';
import { iconMainColor, toolIconPixels } from '../ui/icons';
import type { Renderer } from './renderer';

// 部品の大きさ（合計の高さ 約1.77。当たり判定 1.8 に収める）
export const DIM = { head: 0.62, bodyW: 0.5, bodyH: 0.6, bodyD: 0.3, arm: 0.17, armH: 0.55, leg: 0.22, legH: 0.55 };

function mat(color: string): THREE.MeshLambertMaterial {
  return new THREE.MeshLambertMaterial({ color, map: surfaceTexture() });
}

/** 顔（目・口・前髪）を 16×16 のドット絵で描く */
function faceTexture(c: CharacterDef): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const g = cv.getContext('2d')!;
  g.fillStyle = PALETTE.skin[c.skin];
  g.fillRect(0, 0, 16, 16);
  const hair = PALETTE.hair[c.hairColor];
  if (c.hairStyle === 'short' || c.hairStyle === 'long') {
    g.fillStyle = hair;
    g.fillRect(0, 0, 16, 4);
    g.fillRect(0, 4, 2, c.hairStyle === 'long' ? 10 : 3);
    g.fillRect(14, 4, 2, c.hairStyle === 'long' ? 10 : 3);
    g.fillRect(3, 4, 3, 1);
    g.fillRect(9, 4, 4, 1);
  } else if (c.hairStyle === 'cap') {
    g.fillStyle = PALETTE.top[c.top];
    g.fillRect(0, 0, 16, 4);
  }
  // 目（白目＋黒目）
  g.fillStyle = '#ffffff';
  g.fillRect(3, 7, 3, 3);
  g.fillRect(10, 7, 3, 3);
  g.fillStyle = PALETTE.eye[c.eyeColor];
  g.fillRect(4, 7, 2, 3);
  g.fillRect(10, 7, 2, 3);
  // ほっぺと口
  g.fillStyle = 'rgba(230,110,110,0.45)';
  g.fillRect(2, 11, 2, 1);
  g.fillRect(12, 11, 2, 1);
  g.fillStyle = '#8a3b2e';
  g.fillRect(6, 12, 4, 1);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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

/** キャラを作る。足元が原点、正面は -z */
export function buildCharacter(c: CharacterDef): CharacterParts {
  const root = new THREE.Group();
  const skin = mat(PALETTE.skin[c.skin]);
  const top = mat(PALETTE.top[c.top]);
  const bottom = mat(PALETTE.bottom[c.bottom]);
  const shoes = mat(PALETTE.shoes[c.shoes]);
  const hairM = mat(PALETTE.hair[c.hairColor]);

  // 脚（付け根を回転の中心にする）
  const mkLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, DIM.legH, 0);
    const pants = new THREE.Mesh(rbox(DIM.leg, DIM.legH - 0.1, DIM.leg), bottom);
    pants.position.y = -(DIM.legH - 0.1) / 2;
    const shoe = new THREE.Mesh(rbox(DIM.leg + 0.02, 0.1, DIM.leg + 0.04), shoes);
    shoe.position.set(0, -DIM.legH + 0.05, -0.02);
    g.add(pants, shoe);
    root.add(g);
    return g;
  };
  const legL = mkLeg(-0.12);
  const legR = mkLeg(0.12);

  const body = new THREE.Mesh(rbox(DIM.bodyW, DIM.bodyH, DIM.bodyD), top);
  body.position.y = DIM.legH + DIM.bodyH / 2;
  root.add(body);

  // 腕（肩を回転の中心にする）。袖は上着の色、手は肌の色
  const shoulderY = DIM.legH + DIM.bodyH - 0.05;
  const mkArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, shoulderY, 0);
    const sleeve = new THREE.Mesh(rbox(DIM.arm, DIM.armH * 0.6, DIM.arm), top);
    sleeve.position.y = -DIM.armH * 0.3;
    const handM = new THREE.Mesh(rbox(DIM.arm * 0.95, DIM.armH * 0.4, DIM.arm * 0.95), skin);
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

  // 頭：顔は正面（-z）だけ絵を貼る
  const head = new THREE.Group();
  head.position.y = DIM.legH + DIM.bodyH;
  const faceM = new THREE.MeshLambertMaterial({ map: faceTexture(c) });
  const hairSide = c.hairStyle === 'bald' ? skin : c.hairStyle === 'cap' ? top : hairM;
  // BoxGeometry の面の順：+x, -x, +y, -y, +z, -z
  const headMesh = new THREE.Mesh(rbox(DIM.head, DIM.head, DIM.head), [c.hairStyle === 'long' ? hairM : skin, c.hairStyle === 'long' ? hairM : skin, hairSide, skin, hairSide, faceM]);
  headMesh.position.y = DIM.head / 2;
  head.add(headMesh);
  if (c.hairStyle === 'short' || c.hairStyle === 'long') {
    // 頭の上と後ろを覆う髪
    const cap = new THREE.Mesh(rbox(DIM.head + 0.04, 0.14, DIM.head + 0.04), hairM);
    cap.position.y = DIM.head - 0.05;
    head.add(cap);
    if (c.hairStyle === 'long') {
      const back = new THREE.Mesh(rbox(DIM.head + 0.04, DIM.head + 0.25, 0.08), hairM);
      back.position.set(0, DIM.head / 2 - 0.12, DIM.head / 2 + 0.03);
      head.add(back);
    }
  } else if (c.hairStyle === 'cap') {
    const capM = new THREE.Mesh(rbox(DIM.head + 0.05, 0.18, DIM.head + 0.05), top);
    capM.position.y = DIM.head - 0.04;
    const brim = new THREE.Mesh(rbox(DIM.head * 0.8, 0.04, 0.22), top);
    brim.position.set(0, DIM.head - 0.12, -DIM.head / 2 - 0.1);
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
  const S = size / 16, pos: number[] = [], col: number[] = [], idx: number[] = [];
  const at = (x: number, y: number) => (x < 0 || y < 0 || x > 15 || y > 15 ? null : pix[y * 16 + x]);
  const c = new THREE.Color();
  const quad = (v: number[][], k: number, hex: string) => {
    const b = pos.length / 3;
    c.set(hex).multiplyScalar(k);
    for (const p of v) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const h = depth / 2;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const hex = at(x, y);
    if (!hex) continue;
    const x0 = (x - 8) * S, x1 = x0 + S, y1 = (8 - y) * S, y0 = y1 - S;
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
    if (slot === 0) {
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
