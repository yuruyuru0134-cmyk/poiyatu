// キャラの見た目の絵（80 章）。顔・髪・服・靴を 32×32 のドット絵で描く。すべてオリジナル
import * as THREE from 'three';
import { PALETTE, type CharacterDef } from '../entity/character';

const N = 32;
type G = CanvasRenderingContext2D;

const rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** 色を k 倍（1 より大きいと明るく） */
export const tone = (c: string, k: number) => '#' + rgb(c).map((v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
/** 場所で決まる ちいさな ゆらぎ（毎回同じ） */
const hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };

function canvasTex(draw: (g: G) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d')!;
  draw(g);
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const px = (g: G, x: number, y: number, c: string, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

/** 布：もとの色に 細かい 織り目と ゆらぎ。上は 少し明るく */
function cloth(g: G, base: string, seed: number, x0 = 0, y0 = 0, w = N, h = N) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const weave = (x + y) % 2 ? 0.98 : 1.02;
    const k = weave * (1 + (hash(x, y, seed) - 0.5) * 0.07) * (1.05 - (y / N) * 0.1);
    px(g, x, y, tone(base, k));
  }
}
/** 肌：なめらか。上が明るく 下が少し暗い */
function skinFill(g: G, base: string, x0 = 0, y0 = 0, w = N, h = N) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) px(g, x, y, tone(base, 1.04 - (y / N) * 0.1 + (hash(x, y, 7) - 0.5) * 0.02));
}
/** 髪：たての すじ（明るい すじと こい すじ） */
function hairFill(g: G, base: string, x0 = 0, y0 = 0, w = N, h = N) {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const strand = (x * 7 + Math.floor(y / 6)) % 5;
    px(g, x, y, tone(base, strand === 0 ? 1.25 : strand === 3 ? 0.8 : 1 + (hash(x, y, 3) - 0.5) * 0.06));
  }
}
const lit = (m: THREE.Texture) => new THREE.MeshLambertMaterial({ map: m });

/** 前髪の下のはし（はばごとに ぎざぎざ） */
const BANGS = [10, 12, 11, 13, 10, 9, 12, 11];

export interface Look {
  head: THREE.Material[]; // +x, -x, +y, -y, +z, -z（-z が顔）
  hairTop: THREE.Material;
  shirt: THREE.Material[];
  sleeve: THREE.Material;
  hand: THREE.Material;
  pants: THREE.Material[];
  shoe: THREE.Material[];
  belt: THREE.Material[];
}

const cache = new Map<string, Look>();

/** キャラの絵を まとめて作る（同じ見た目は 使い回す） */
export function characterLook(c: CharacterDef): Look {
  const key = [c.skin, c.hairStyle, c.hairColor, c.eyeColor, c.top, c.bottom, c.shoes].join('|');
  const hit = cache.get(key);
  if (hit) return hit;
  const S = PALETTE.skin[c.skin], H = PALETTE.hair[c.hairColor], E = PALETTE.eye[c.eyeColor], T = PALETTE.top[c.top], P = PALETTE.bottom[c.bottom], F = PALETTE.shoes[c.shoes];
  const hasHair = c.hairStyle === 'short' || c.hairStyle === 'long';
  const cap = c.hairStyle === 'cap';

  // ---- 顔 ----
  const face = canvasTex((g) => {
    skinFill(g, S);
    if (hasHair) {
      hairFill(g, H, 0, 0, N, 9);
      for (let i = 0; i < 8; i++) for (let y = 9; y < BANGS[i]; y++) for (let x = i * 4; x < i * 4 + 4; x++) px(g, x, y, tone(H, y === BANGS[i] - 1 ? 0.78 : 1 + (hash(x, y, 4) - 0.5) * 0.08));
      const side = c.hairStyle === 'long' ? 30 : 18;
      hairFill(g, H, 0, 9, 3, side - 9); hairFill(g, H, 29, 9, 3, side - 9);
      for (let x = 0; x < N; x++) px(g, x, Math.max(9, BANGS[Math.floor(x / 4)]), tone(S, 0.86)); // 前髪の かげ
    } else if (cap) {
      cloth(g, T, 11, 0, 0, N, 9);
      px(g, 0, 8, tone(T, 0.6), N, 1);
      px(g, 0, 9, tone(S, 0.8), N, 1);
    }
    // まゆ
    const brow = tone(hasHair ? H : '#4a3020', 0.85);
    px(g, 6, 13, brow, 6, 1); px(g, 20, 13, brow, 6, 1); px(g, 5, 14, brow); px(g, 26, 14, brow);
    // 目：まつげの線・白目・ひとみ・光
    for (const ex of [6, 20]) {
      px(g, ex - 1, 15, '#2a1a14', 8, 1);
      px(g, ex, 16, '#ffffff', 6, 5);
      px(g, ex + 1, 16, E, 4, 5);
      px(g, ex + 2, 17, tone(E, 0.45), 2, 3);
      px(g, ex + 1, 16, '#ffffff', 1, 2);
      px(g, ex + 4, 19, tone(E, 1.5));
      px(g, ex, 21, tone(S, 0.85), 6, 1);
    }
    // 鼻・ほっぺ・口
    px(g, 15, 22, tone(S, 0.84), 2, 1); px(g, 16, 21, tone(S, 0.9));
    g.globalAlpha = 0.45; px(g, 3, 23, '#e86a6a', 4, 2); px(g, 25, 23, '#e86a6a', 4, 2); g.globalAlpha = 1;
    px(g, 13, 26, '#8a3b2e', 6, 1); px(g, 12, 25, '#8a3b2e'); px(g, 19, 25, '#8a3b2e'); px(g, 14, 27, '#c86a5a', 4, 1);
    // あごの かげ
    px(g, 0, 31, tone(S, 0.82), N, 1);
  });
  // ---- 横の顔（耳と もみあげ）。front＝顔のある はし ----
  const sideTex = (frontRight: boolean) => canvasTex((g) => {
    skinFill(g, S);
    const fx = (x: number) => (frontRight ? x : N - 1 - x);
    if (hasHair) {
      const long = c.hairStyle === 'long';
      hairFill(g, H, 0, 0, N, 10);
      for (let x = 0; x < N; x++) {
        const near = frontRight ? N - 1 - x : x; // 顔から どれだけ はなれたか
        const bottom = long ? (near < 4 ? 20 : 31) : near < 5 ? 17 : near < 20 ? 12 : 22;
        for (let y = 10; y <= bottom; y++) px(g, x, y, tone(H, 1 + (hash(x, y, 5) - 0.5) * 0.1 + ((x * 7) % 5 === 0 ? 0.2 : 0)));
        px(g, x, bottom + 1, tone(S, 0.85));
      }
    } else if (cap) { cloth(g, T, 12, 0, 0, N, 9); px(g, 0, 8, tone(T, 0.6), N, 1); }
    if (c.hairStyle !== 'long') {
      // 耳
      const ex = fx(13) - (frontRight ? 0 : 5);
      px(g, ex, 14, tone(S, 0.92), 6, 8); px(g, ex + 1, 15, tone(S, 0.78), 4, 6); px(g, ex + 2, 16, tone(S, 0.92), 2, 4);
    }
    px(g, 0, 31, tone(S, 0.82), N, 1);
  });
  const backTex = canvasTex((g) => {
    skinFill(g, S);
    if (hasHair) { hairFill(g, H, 0, 0, N, c.hairStyle === 'long' ? N : 24); for (let x = 0; x < N; x++) px(g, x, c.hairStyle === 'long' ? 31 : 23 + (x % 3 === 0 ? 1 : 0), tone(H, 0.75)); }
    else if (cap) { cloth(g, T, 13, 0, 0, N, 9); px(g, 0, 8, tone(T, 0.6), N, 1); }
  });
  const topTex = canvasTex((g) => { if (hasHair) { hairFill(g, H); px(g, 15, 0, tone(H, 0.7), 2, 20); } else if (cap) { cloth(g, T, 14); px(g, 14, 14, tone(T, 0.7), 4, 4); } else skinFill(g, S); });
  const chinTex = canvasTex((g) => skinFill(g, tone(S, 0.92)));
  const hairTopTex = canvasTex((g) => { hairFill(g, H); for (let x = 0; x < N; x += 3) px(g, x, N - 2, tone(H, 0.72), 2, 2); });

  // ---- 服 ----
  const shirtFront = canvasTex((g) => {
    cloth(g, T, 21);
    // えり（首の V）
    for (let y = 0; y < 7; y++) { px(g, 16 - (7 - y), y, tone(T, 0.7)); px(g, 15 + (7 - y), y, tone(T, 0.7)); for (let x = 17 - (7 - y); x < 15 + (7 - y); x++) px(g, x, y, tone(S, 0.92 - y * 0.01)); }
    // ボタンの すじ と ボタン
    px(g, 15, 7, tone(T, 0.78), 2, 21);
    for (const y of [10, 16, 22]) { px(g, 15, y, tone(T, 1.35), 2, 2); px(g, 16, y + 1, tone(T, 0.55)); }
    // ポケット
    px(g, 4, 11, tone(T, 0.75), 7, 1); px(g, 4, 11, tone(T, 0.75), 1, 6); px(g, 10, 11, tone(T, 0.75), 1, 6); px(g, 4, 16, tone(T, 0.75), 7, 1);
    // すその かげ
    px(g, 0, 29, tone(T, 0.7), N, 3);
  });
  const shirtSide = canvasTex((g) => { cloth(g, T, 22); px(g, 15, 0, tone(T, 0.82), 1, N); px(g, 0, 29, tone(T, 0.7), N, 3); });
  const shirtBack = canvasTex((g) => { cloth(g, T, 23); px(g, 6, 2, tone(T, 0.85), 20, 1); px(g, 0, 29, tone(T, 0.7), N, 3); });
  const shirtTop = canvasTex((g) => { cloth(g, T, 24); px(g, 10, 8, tone(S, 0.9), 12, 16); });
  const sleeveTex = canvasTex((g) => { cloth(g, T, 25); px(g, 0, 0, tone(T, 1.12), N, 2); px(g, 0, 24, tone(T, 0.72), N, 2); px(g, 0, 26, tone(T, 1.08), N, 6); px(g, 0, 31, tone(T, 0.7), N, 1); });
  const handTex = canvasTex((g) => { skinFill(g, S); px(g, 0, 0, tone(S, 0.85), N, 2); for (const x of [8, 16, 24]) px(g, x, 20, tone(S, 0.86), 1, 12); px(g, 0, 31, tone(S, 0.8), N, 1); });
  const beltFront = canvasTex((g) => { cloth(g, '#4a3020', 31); px(g, 0, 0, '#6a4a30', N, 2); px(g, 12, 4, '#e8c04a', 8, 24); px(g, 14, 8, '#4a3020', 4, 16); px(g, 12, 4, '#fff0a0', 8, 2); });
  const beltSide = canvasTex((g) => { cloth(g, '#4a3020', 32); px(g, 0, 0, '#6a4a30', N, 2); for (let x = 4; x < N; x += 10) px(g, x, 12, '#2a1a10', 2, 8); });
  const pantsFront = canvasTex((g) => { cloth(g, P, 41); px(g, 0, 0, tone(P, 0.75), N, 2); px(g, 14, 2, tone(P, 0.82), 1, 30); g.globalAlpha = 0.35; px(g, 6, 16, tone(P, 0.6), 20, 3); g.globalAlpha = 1; px(g, 0, 29, tone(P, 0.7), N, 3); });
  const pantsSide = canvasTex((g) => { cloth(g, P, 42); px(g, 15, 0, tone(P, 0.75), 2, N); px(g, 4, 4, tone(P, 0.8), 8, 1); px(g, 0, 29, tone(P, 0.7), N, 3); });
  const shoeFront = canvasTex((g) => {
    cloth(g, F, 51);
    px(g, 0, 0, tone(F, 1.2), N, 3);
    for (const y of [6, 12]) for (let i = 0; i < 6; i++) { px(g, 9 + i * 2, y + (i % 2 ? 1 : 0), '#f2f2ea'); }
    px(g, 0, 20, '#d8d4c8', N, 6); px(g, 0, 26, '#6a6660', N, 6);
  });
  const shoeSide = canvasTex((g) => { cloth(g, F, 52); px(g, 0, 0, tone(F, 1.2), N, 3); px(g, 0, 20, '#d8d4c8', N, 6); px(g, 0, 26, '#6a6660', N, 6); px(g, 22, 8, tone(F, 0.7), 6, 6); });
  const shoeBottom = canvasTex((g) => { px(g, 0, 0, '#4a4640', N, N); for (let y = 2; y < N; y += 5) px(g, 2, y, '#3a3630', 28, 2); });

  const look: Look = {
    head: [lit(sideTex(true)), lit(sideTex(false)), lit(topTex), lit(chinTex), lit(backTex), lit(face)],
    hairTop: lit(hairTopTex),
    shirt: [lit(shirtSide), lit(shirtSide), lit(shirtTop), lit(shirtSide), lit(shirtBack), lit(shirtFront)],
    sleeve: lit(sleeveTex),
    hand: lit(handTex),
    pants: [lit(pantsSide), lit(pantsSide), lit(pantsSide), lit(pantsSide), lit(pantsSide), lit(pantsFront)],
    shoe: [lit(shoeSide), lit(shoeSide), lit(shoeSide), lit(shoeBottom), lit(shoeSide), lit(shoeFront)],
    belt: [lit(beltSide), lit(beltSide), lit(beltSide), lit(beltSide), lit(beltSide), lit(beltFront)],
  };
  cache.set(key, look);
  return look;
}
