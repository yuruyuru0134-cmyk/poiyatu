// 地図の 全体表示（99 章）。歩いた所 ぜんぶが 画面に 入る 大きさと 真ん中を 決める
const T = 16;

export interface FitView { s: number; cx: number; cz: number }

/** タイルの名前（"tx:tz"）の 一覧から、ぜんぶ 入る 倍率と 真ん中。自分の場所も 入れる */
export function fitView(keys: Iterable<string>, W: number, H: number, me: { x: number; z: number }, pad = 24, maxS = 8): FitView {
  let x0 = me.x, x1 = me.x, z0 = me.z, z1 = me.z;
  for (const k of keys) {
    const i = k.indexOf(':');
    const tx = +k.slice(0, i), tz = +k.slice(i + 1);
    if (!Number.isFinite(tx) || !Number.isFinite(tz)) continue;
    x0 = Math.min(x0, tx * T); x1 = Math.max(x1, tx * T + T);
    z0 = Math.min(z0, tz * T); z1 = Math.max(z1, tz * T + T);
  }
  const w = Math.max(T, x1 - x0), h = Math.max(T, z1 - z0);
  const s = Math.min(maxS, Math.max(0.01, (W - pad * 2) / w), Math.max(0.01, (H - pad * 2) / h));
  return { s, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
}

/** 全体表示（倍率 f）から ＋（d>0）／−（d<0）を 押した ときの 次の 倍率の 番号 */
export function nextZoom(zooms: number[], f: number, d: number): number {
  if (d > 0) { const i = zooms.findIndex((z) => z > f + 1e-9); return i < 0 ? zooms.length - 1 : i; }
  for (let i = zooms.length - 1; i >= 0; i--) if (zooms[i] < f - 1e-9) return i;
  return 0;
}
