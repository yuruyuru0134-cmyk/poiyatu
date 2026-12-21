// 生き物・人の体の「面の絵」（42 の 4章）。色はそのまま、面に細かいゆらぎと、ふちの影をつける。
// 1枚の白黒の絵を全員で使い回す（色は材質の color でかける）。すべてオリジナル
import * as THREE from 'three';
import { makeRng } from '../core/rng';
import { B } from '../core/balance';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

let tex: THREE.CanvasTexture | null = null;

export function surfaceTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (tex) return tex;
  const N = 16;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(N, N);
  const r = makeRng('surface');
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0.93 + (r() * 2 - 1) * 0.06;
    // 2ドットのかたまりのゆらぎ（毛・布の感じ）
    if (((x >> 1) + (y >> 1)) % 3 === 0) v -= 0.03;
    // ふち：上と左は明るく、下と右は暗く（角が立って見える）
    if (y === 0 || x === 0) v = Math.min(1, v + 0.07);
    if (y === N - 1 || x === N - 1) v -= 0.16;
    const c = Math.max(0, Math.min(255, Math.round(v * 255)));
    const i = (y * N + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = c;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 角を丸めた箱（43 の 4章）。人・動物・敵の部品に使う。とても薄い部品（目など）はふつうの箱のまま。
 *  同じ大きさの箱は形を使い回す */
const boxCache = new Map<string, THREE.BufferGeometry>();
export function rbox(w: number, h: number, d: number): THREE.BufferGeometry {
  const key = `${w},${h},${d}`;
  let g = boxCache.get(key);
  if (g) return g;
  const G = B.graphics;
  const m = Math.min(w, h, d);
  g = m < G.roundMin ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(G.roundMax, m * G.roundRatio));
  g.userData.shared = true;
  boxCache.set(key, g);
  return g;
}
