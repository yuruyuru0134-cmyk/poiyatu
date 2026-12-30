// キャラ目線（一人称）のときに画面右下に見える「腕と持ち物」（14 の 6章）
// 壁にめり込まないよう、別の場面として最後に手前へ描く
import * as THREE from 'three';
import { PALETTE, armScale, type CharacterDef } from '../entity/character';
import { buildHeldItem, DIM } from './characterModel';
import { characterLook } from './characterLook';
import type { Renderer } from './renderer';

export class ViewModel {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(70, 1, 0.01, 10);
  private pivot = new THREE.Group(); // 腕全体（振る・上げ下げの中心）
  private holder = new THREE.Group(); // 持ち物を付ける場所
  private held: THREE.Object3D | null = null;
  private heldKey: string | null = null;
  private pendingKey: string | null = null;
  /** 持ち替えの進み：0＝下げ始め、0.5＝一番下（ここで持ち替え）、1＝持ち上げ終わり */
  private equip = 1;

  constructor(private r: Renderer, c: CharacterDef) {
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x666666, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(1, 2, 1);
    this.scene.add(sun);
    // 腕：袖（上着の色）と手（肌の色）
    const arm = new THREE.Group();
    const look = characterLook(c);
    this.shirtMat = look.sleeve;
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(DIM.arm, DIM.armH * 0.6, DIM.arm), this.shirtMat);
    this.sleeve = sleeve;
    sleeve.position.y = -DIM.armH * 0.3;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(DIM.arm * 0.95, DIM.armH * 0.4, DIM.arm * 0.95), look.hand);
    hand.position.y = -DIM.armH * 0.8;
    this.handMesh = hand;
    this.armW(c);
    arm.add(sleeve, hand);
    arm.rotation.x = 1.25; // 腕を前へ向ける
    arm.position.set(0, 0, 0);
    this.holder.position.set(0, -0.12, -0.55); // 腕の先
    this.pivot.add(arm, this.holder);
    this.pivot.position.set(0.42, -0.32, -0.45);
    this.pivot.rotation.set(0.1, -0.35, 0.05);
    this.scene.add(this.pivot);
  }

  private shirtMat!: THREE.Material;
  private sleeve!: THREE.Mesh;
  private readonly armorSleeve = new THREE.MeshLambertMaterial();
  private handMesh!: THREE.Mesh;
  /** 見た目を かえた（102 章） */
  setLook(c: CharacterDef) { const look = characterLook(c); this.armW(c); this.shirtMat = look.sleeve; this.handMesh.material = look.hand; if (this.sleeve.material !== this.armorSleeve) this.sleeve.material = this.shirtMat; }
  private armW(c: CharacterDef) { const k = armScale(c.bodyType); this.sleeve.scale.x = k; this.handMesh.scale.x = k; }
  /** 胴の防具を着ていたら 袖を その色に（79 章） */
  setSleeve(hex: string | null) { if (hex) { this.armorSleeve.color.set(hex); this.sleeve.material = this.armorSleeve; } else this.sleeve.material = this.shirtMat; }

  resize(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** 持つ物を変える（一度手を下げてから持ち上げる） */
  setItem(key: string | null) {
    if (key === this.heldKey && this.equip >= 1) return;
    this.pendingKey = key;
    if (this.equip >= 1) this.equip = 0;
  }

  private attach(key: string | null) {
    if (this.held) this.holder.remove(this.held);
    this.held = buildHeldItem(this.r, key);
    this.heldKey = key;
    if (this.held) {
      if (this.held instanceof THREE.Group) {
        this.held.rotation.set(0, -0.6, 0.6); // 道具は斜めに持つ
        this.held.position.set(0, 0.08, 0);
      } else this.held.rotation.set(0.3, 0.7, 0);
      this.holder.add(this.held);
    }
  }

  /** swing：腕振りの進み 0〜1（0 は振っていない）、bob：歩きの揺れ */
  update(dt: number, swing: number, walk: number, speed: number) {
    if (this.equip < 1) {
      const before = this.equip;
      this.equip = Math.min(1, this.equip + dt / 0.2);
      if (before < 0.5 && this.equip >= 0.5) this.attach(this.pendingKey);
    }
    const down = this.equip < 1 ? Math.sin(this.equip * Math.PI) * 0.35 : 0;
    const s = swing > 0 ? Math.sin(swing * Math.PI) : 0;
    this.pivot.position.set(0.42 - s * 0.12 + Math.cos(walk * 2.2) * 0.02 * speed, -0.32 - down - s * 0.08 + Math.abs(Math.sin(walk * 2.2)) * 0.03 * speed, -0.45 - s * 0.1);
    this.pivot.rotation.set(0.1 - s * 0.9, -0.35 - s * 0.2, 0.05);
  }

  render() {
    const gl = this.r.renderer;
    gl.autoClear = false;
    gl.clearDepth();
    gl.render(this.scene, this.camera);
    gl.autoClear = true;
  }
}
