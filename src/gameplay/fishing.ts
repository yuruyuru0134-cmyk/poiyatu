// 釣り（66 章）。何が釣れるかと、待つ時間を決める
import { B } from '../core/balance';

type Group = { kind: string; w: number; items: [string, number][] };

/** 重みつきで1つえらぶ */
function pick<T>(list: [T, number][], r: number): T {
  const total = list.reduce((n, [, w]) => n + w, 0);
  let x = r * total;
  for (const [v, w] of list) { if ((x -= w) < 0) return v; }
  return list[list.length - 1][0];
}

/** 釣れる物：まず 魚・がらくた・お宝 をえらび、その中から1つ（本家と同じ2だん階） */
export function rollCatch(rand: () => number): { item: string; kind: string } {
  const groups = B.fishing.groups as Group[];
  const g = pick(groups.map((x) => [x, x.w] as [Group, number]), rand());
  return { item: pick(g.items, rand()), kind: g.kind };
}

/** うきを投げてから かかるまでのティック（5〜30秒） */
export function waitTicks(rand: () => number): number {
  const F = B.fishing;
  return F.waitMin + Math.floor(rand() * (F.waitMax - F.waitMin + 1));
}
