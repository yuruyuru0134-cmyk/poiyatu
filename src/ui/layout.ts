// 画面の大きさに合わせた ボタンと表示の配置（91 章）
// 画面の 縦・横・向き から「ボタンの大きさ（u）」「ホットバーの1マスの大きさ（slot）」を決め、
// 左の十字キー・まん中のホットバー・右のボタンのかたまりが 重ならないようにする。
import { B } from '../core/balance';

export interface Layout { u: number; slot: number; portrait: boolean; ctrlB: number; vitalW: number; hotbarUp: boolean; /** 高さがせまい：地図ボタンを 時計の左へ */ short: boolean }

const L = B.layout;

/** ボタンの右のかたまりの はば（ジャンプ・盾・90度・目線。十字線方式は 置く・壊す も） */
export const rightWidth = (u: number, crosshair: boolean) => (crosshair ? 4.0 * u + 30 : 2.5 * u + 48);
/** 左の十字キーの はば */
export const leftWidth = (u: number) => 3 * u + 14;
/** ホットバーの はば（10マス＋すきま） */
export const hotbarWidth = (slot: number) => 10 * slot + 14;
/** 右のかたまりの 高さ（下から 目線のボタンの上まで） */
export const rightHeight = (u: number, crosshair: boolean) => (crosshair ? 4.52 * u + 46 : 3.02 * u + 36);

export function computeLayout(W: number, H: number, crosshair = false, safe = { l: 0, r: 0, t: 0, b: 0 }): Layout {
  const portrait = H > W;
  const short = Math.min(W, H);
  let u = clamp(L.uMin, short * (portrait ? L.uPortrait : L.uLandscape), L.uMax);
  // 高さに入るように：右のかたまり＋上のボタン（u＋余白）
  while (u > L.uMin && rightHeight(u, crosshair) + u + 30 + safe.t + safe.b + (portrait ? u : 0) > H) u -= 1;
  let slot = Math.min(L.slotMax, u * 0.92);
  let ctrlB = 0, hotbarUp = false;
  if (portrait) {
    // たて：ホットバーは いちばん下に 横いっぱい、操作ボタンは その上
    slot = clamp(L.slotMin, Math.min(slot, (W - 24 - safe.l - safe.r - 14) / 10), L.slotMax);
    ctrlB = slot + 18;
    // 十字キーと右のかたまりが 横に入るように
    while (u > L.uMin && leftWidth(u) + rightWidth(u, crosshair) + 12 + safe.l + safe.r > W) u -= 1;
  } else {
    // よこ：ホットバーは まん中。左右のかたまりに かからない はばまで 小さくする
    const fit = () => 2 * (W / 2 - Math.max(leftWidth(u) + safe.l, rightWidth(u, crosshair) + safe.r) - 8);
    while (hotbarWidth(slot) > fit() && slot > L.slotMin) slot -= 1;
    while (hotbarWidth(slot) > fit() && u > L.uMin) { u -= 1; slot = Math.min(slot, u * 0.92); }
    // それでも入らない（とても横がせまい）時は ホットバーを 十字キーの上へ
    if (hotbarWidth(slot) > fit()) hotbarUp = true;
  }
  const vitalW = portrait ? Math.min(260, W - 24 - safe.l - safe.r) : clamp(150, W * 0.29, 260);
  return { u: Math.round(u), slot: Math.round(slot), portrait, ctrlB: Math.round(ctrlB), vitalW: Math.round(vitalW), hotbarUp, short: rightHeight(u, crosshair) + ctrlB + 44 + u + 12 > H };
}

/** ホットバーが 十字キー・右のかたまりに 重ならないか（横向き） */
export function hotbarFits(W: number, l: Layout, crosshair: boolean): boolean {
  if (l.portrait) return hotbarWidth(l.slot) <= W - 16;
  if (l.hotbarUp) return hotbarWidth(l.slot) + 14 <= W - rightWidth(l.u, crosshair) - 4;
  return hotbarWidth(l.slot) / 2 <= W / 2 - Math.max(leftWidth(l.u), rightWidth(l.u, crosshair)) - 4;
}

/** 画面に あてはめる（CSS の変数と クラス） */
export function applyLayout() {
  const W = window.innerWidth, H = window.innerHeight;
  const cross = document.body.classList.contains('crosshair');
  const l = computeLayout(W, H, cross, safeInsets());
  const st = document.documentElement.style;
  st.setProperty('--u', `${l.u}px`);
  st.setProperty('--slot', `${l.slot}px`);
  st.setProperty('--ctrl-b', `${l.ctrlB}px`);
  st.setProperty('--vital-w', `${l.vitalW}px`);
  document.body.classList.toggle('portrait', l.portrait);
  document.body.classList.toggle('hotbar-up', l.hotbarUp);
  document.body.classList.toggle('short', l.short);
  const ck = document.getElementById('clock');
  st.setProperty('--clock-w', `${Math.ceil(ck?.getBoundingClientRect().width || 170)}px`);
  return l;
}

function safeInsets() {
  const cs = getComputedStyle(document.documentElement);
  const n = (k: string) => parseFloat(cs.getPropertyValue(k)) || 0;
  return { l: n('--safe-l'), r: n('--safe-r'), t: 0, b: n('--safe-b') };
}

const clamp = (a: number, v: number, b: number) => Math.max(a, Math.min(b, v));
