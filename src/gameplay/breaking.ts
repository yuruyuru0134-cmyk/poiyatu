// ブロックが壊れるまでの時間（13 破壊・爆発仕様書 2.1）
// 1ティックごとに「道具の速さ ÷ 硬さ ÷ 割る数」だけ進み、合計が 1 になったら壊れる
import { B } from '../core/balance';
import { block, item, TIER_RANK, type BlockDef, type ItemDef } from '../core/registry';

export interface BreakContext {
  onGround: boolean;
  inWater: boolean;
}

/** その道具で壊したときにアイテムが出るか */
export function canHarvest(b: BlockDef, tool: ItemDef | undefined): boolean {
  if (b.minTier === 'none') return true;
  const t = tool?.tool;
  if (!t) return false;
  const typeOk = t.type === b.tool || (t.type === 'hammer' && (b.tool === 'pickaxe' || b.tool === 'shovel' || b.tool === 'axe'));
  return typeOk && TIER_RANK[t.tier] >= TIER_RANK[b.minTier];
}

/** 道具の速さ（種類が合わない道具は 1） */
export function toolSpeed(b: BlockDef, tool: ItemDef | undefined): number {
  const t = tool?.tool;
  if (!t || t.type === 'none') return 1;
  if (t.type === b.tool) return t.speed;
  if (t.type === 'hammer' && (b.tool === 'pickaxe' || b.tool === 'shovel' || b.tool === 'axe')) return t.speed;
  return 1;
}

/** 1ティックで進む量（0〜1） */
/** おちび（98 章の 5）：4倍の速さ。どんなに かたくても 0.5秒（10ティック）で こわれる。こわせない物は こわせない まま */
export function babyDigStep(base: number): number {
  if (base <= 0) return 0;
  return Math.min(1, Math.max(base * B.baby.digMul, 1 / B.baby.digMaxTicks));
}

export function progressPerTick(blockId: number, toolKey: string | null, ctx: BreakContext): number {
  const b = block(blockId);
  if (!b || b.hardness < 0) return 0; // 壊せない（岩盤・水）
  if (b.hardness === 0) return 1; // 一瞬で壊れる（爆弾など）
  const tool = toolKey ? item(toolKey) : undefined;
  // 古代の岩盤：掘削ドリルでしか掘れない（31 の 3章）
  if (b.minTier === 'ancient' && !canHarvest(b, tool)) return 0;
  let speed = toolSpeed(b, tool);
  if (!ctx.onGround) speed *= B.breaking.airMultiplier;
  if (ctx.inWater) speed *= B.breaking.waterMultiplier;
  const divisor = canHarvest(b, tool) ? B.breaking.divisorHarvest : B.breaking.divisorNoHarvest;
  // 試作版の調整：全体の速さの倍率（長すぎるという意見を受けて 2倍。13 の 2.1）
  return (speed * B.breaking.speedMultiplier) / b.hardness / divisor;
}

/** 壊れるまでのティック数（最短 1） */
export function breakTicks(blockId: number, toolKey: string | null, ctx: BreakContext = { onGround: true, inWater: false }): number {
  const p = progressPerTick(blockId, toolKey, ctx);
  if (p <= 0) return Infinity;
  return Math.max(1, Math.ceil(1 / p));
}
