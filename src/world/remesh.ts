// 世界を 移った あとの 描き直し（108 章）
import type { World } from './world';

/** 読みこみ済みの チャンクを ぜんぶ「描き直す」に する。世界を 移ると 前の 形（メッシュ）は 消すので */
export function markAllDirty(world: World): number {
  let n = 0;
  for (const c of world.chunks.values()) { c.dirty = true; n++; }
  return n;
}
