// 額縁と絵画（71 章）。かべに うすい板を置き、その前に 中の物の絵・オリジナルの絵をはる
import * as THREE from 'three';
import { block } from '../core/registry';

/** 絵画のオリジナルの絵（6つ）。場所で決まる */
export const ART_COUNT = 6;
export function artIndex(x: number, y: number, z: number): number {
  let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) % ART_COUNT;
}

function paintArt(ctx: CanvasRenderingContext2D, i: number) {
  const W = 64;
  const g = (a: string, b: string) => { const gr = ctx.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, a); gr.addColorStop(1, b); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, W); };
  const rect = (c: string, x: number, y: number, w: number, h: number) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  if (i === 0) { g('#ffb46a', '#ff6a5a'); rect('#ffe680', 24, 30, 16, 16); rect('#3a2a5a', 0, 44, W, 20); rect('#2a1a40', 0, 54, W, 10); } // 夕やけの海
  else if (i === 1) { g('#9ad8ff', '#d8f4ff'); ctx.fillStyle = '#6a7a8a'; ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(22, 18); ctx.lineTo(40, 40); ctx.lineTo(52, 26); ctx.lineTo(64, 56); ctx.fill(); rect('#ffffff', 19, 18, 6, 6); rect('#5aa04a', 0, 52, W, 12); } // 山
  else if (i === 2) { g('#f4ecd8', '#e8dcc0'); for (const [x, c] of [[14, '#e8404a'], [32, '#f2c83a'], [50, '#7a5ae0']] as const) { rect('#3a8a3a', x - 1, 30, 3, 26); rect(c, x - 7, 20, 14, 12); rect('#ffffff', x - 2, 24, 4, 4); } } // 花
  else if (i === 3) { g('#2a6ab0', '#123a70'); for (const [x, y, c] of [[16, 20, '#ff8a2a'], [40, 34, '#f2e04a'], [24, 46, '#ff5aa0']] as const) { rect(c, x, y, 14, 7); rect(c, x + 14, y - 2, 4, 11); rect('#111111', x + 2, y + 2, 2, 2); } } // 魚
  else if (i === 4) { g('#101a3a', '#2a2a5a'); for (let k = 0; k < 26; k++) rect('#fff8c0', (k * 37) % 60 + 2, (k * 53) % 40 + 2, 2, 2); ctx.fillStyle = '#fff4b0'; ctx.beginPath(); ctx.arc(46, 16, 8, 0, Math.PI * 2); ctx.fill(); rect('#1a2a1a', 0, 50, W, 14); } // 星空
  else { g('#d8f0d0', '#a8d898'); rect('#8a5a30', 28, 26, 8, 30); ctx.fillStyle = '#3a9a3a'; ctx.beginPath(); ctx.arc(32, 22, 18, 0, Math.PI * 2); ctx.fill(); rect('#e83a3a', 22, 18, 4, 4); rect('#e83a3a', 38, 24, 4, 4); } // リンゴの木
}

export class Decor {
  private meshes = new Map<string, THREE.Mesh>();
  constructor(private scene: THREE.Scene, private icon: (key: string) => string | null) {}

  /** 額縁（中の物）か絵画の絵を置く・置きかえる。中身が無い額縁は何もはらない */
  set(x: number, y: number, z: number, id: number, content: string | null) {
    const k = `${x},${y},${z}`;
    this.remove(k);
    const d = block(id);
    if (!d?.deco) return;
    const w = d.key.slice(-1) as 'n' | 's' | 'e' | 'w';
    let tex: THREE.Texture | null = null;
    if (d.deco === 'painting') {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const ctx = cv.getContext('2d')!;
      paintArt(ctx, artIndex(x, y, z));
      ctx.strokeStyle = '#6a4626'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 60, 60);
      tex = new THREE.CanvasTexture(cv);
    } else if (content) {
      const url = this.icon(content);
      if (!url) return;
      tex = new THREE.TextureLoader().load(url);
    }
    if (!tex) return;
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1 });
    const size = d.deco === 'painting' ? 0.98 : 0.6;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    const off = 1 / 16 + 0.012, cx = x + 0.5, cy = y + 0.5, cz = z + 0.5;
    // w＝はりついているかべの向き。絵は反対側を向く
    if (w === 'n') { mesh.position.set(cx, cy, z + off); mesh.rotation.y = 0; }
    else if (w === 's') { mesh.position.set(cx, cy, z + 1 - off); mesh.rotation.y = Math.PI; }
    else if (w === 'e') { mesh.position.set(x + 1 - off, cy, cz); mesh.rotation.y = -Math.PI / 2; }
    else { mesh.position.set(x + off, cy, cz); mesh.rotation.y = Math.PI / 2; }
    this.scene.add(mesh);
    this.meshes.set(k, mesh);
  }

  setVisible(on: boolean) { for (const m of this.meshes.values()) m.visible = on; }

  remove(k: string) {
    const m = this.meshes.get(k);
    if (!m) return;
    this.scene.remove(m);
    m.geometry.dispose();
    const mat = m.material as THREE.MeshBasicMaterial;
    mat.map?.dispose(); mat.dispose();
    this.meshes.delete(k);
  }
}
