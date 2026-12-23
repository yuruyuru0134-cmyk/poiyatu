// 看板の文字（61 章）。板の前に、文字を書いた絵（canvas）をはる
import * as THREE from 'three';
import { block } from '../core/registry';

/** 1行の文字数と行数。スマホの小さな画面でも読める大きさ */
export const SIGN_LINES = 4;
export const SIGN_COLS = 12;

/** 入力された文字を、看板に入る形にそろえる（行数・1行の文字数）。文字は Array.from で1つずつ数える（絵文字も1つ） */
export function fitSignText(text: string): string {
  const lines = text.replace(/\r/g, '').split('\n').slice(0, SIGN_LINES);
  return lines.map((l) => Array.from(l).slice(0, SIGN_COLS).join('')).join('\n').replace(/\s+$/, '');
}

/** 看板の向き（文字が向く側）から、文字の板の置き方 */
export function signFacing(key: string): 'n' | 's' | 'e' | 'w' {
  const m = /_([nsew])$/.exec(key);
  return (m?.[1] as 'n' | 's' | 'e' | 'w') ?? 'n';
}

export class SignTexts {
  private meshes = new Map<string, THREE.Mesh>();
  constructor(private scene: THREE.Scene) {}

  /** 看板の文字を置く・書きかえる */
  set(x: number, y: number, z: number, id: number, text: string) {
    const k = `${x},${y},${z}`;
    this.remove(k);
    const d = block(id);
    if (!d?.sign || !text) return;
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const ctx = cv.getContext('2d')!;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#140a02';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((l, i) => ctx.fillText(l, 256, 128 + (i - (lines.length - 1) / 2) * 58, 490));
    const tex = new THREE.CanvasTexture(cv);
    tex.anisotropy = 4;
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.47), mat);
    const f = signFacing(d.key);
    const cx = x + 0.5, cz = z + 0.5, cy = y + 0.75, off = 1 / 16 + 0.012;
    if (f === 's') { mesh.position.set(cx, cy, cz + off); mesh.rotation.y = 0; }
    else if (f === 'n') { mesh.position.set(cx, cy, cz - off); mesh.rotation.y = Math.PI; }
    else if (f === 'e') { mesh.position.set(cx + off, cy, cz); mesh.rotation.y = Math.PI / 2; }
    else { mesh.position.set(cx - off, cy, cz); mesh.rotation.y = -Math.PI / 2; }
    this.scene.add(mesh);
    this.meshes.set(k, mesh);
  }

  setVisible(on: boolean) { for (const m of this.meshes.values()) m.visible = on; }

  has(k: string): boolean {
    return this.meshes.has(k);
  }

  remove(k: string) {
    const m = this.meshes.get(k);
    if (!m) return;
    this.scene.remove(m);
    m.geometry.dispose();
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.map?.dispose();
    mat.dispose();
    this.meshes.delete(k);
  }
}
