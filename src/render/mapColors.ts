// 地図の色（38 の 1章）：ブロックの上の面の絵の、平均の色
import { allBlocks } from '../core/registry';
import { COLS, TILE, tileIndex } from './atlas';

export type RGB = [number, number, number];

export function buildMapPalette(atlas: HTMLCanvasElement): Map<number, RGB> {
  const k = atlas.width / (COLS * TILE);
  const ctx = atlas.getContext('2d', { willReadFrequently: true })!;
  const pal = new Map<number, RGB>();
  for (const b of allBlocks()) {
    const tex = b.textures as Record<string, string | undefined>;
    const name = tex.top ?? tex.all ?? tex.side;
    if (!name) continue;
    const i = tileIndex(name);
    if (i < 0) continue;
    const d = ctx.getImageData((i % COLS) * TILE * k, Math.floor(i / COLS) * TILE * k, TILE * k, TILE * k).data;
    let r = 0, g = 0, bl = 0, n = 0;
    for (let p = 0; p < d.length; p += 4) if (d[p + 3] > 40) { r += d[p]; g += d[p + 1]; bl += d[p + 2]; n++; }
    if (n) pal.set(b.id, [Math.round(r / n), Math.round(g / n), Math.round(bl / n)]);
  }
  return pal;
}
