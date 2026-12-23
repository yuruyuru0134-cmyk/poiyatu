// 防具（23 の 3章）：守りの点数でダメージを減らす。式は本家と同じ（R-95）
import B from '../data/balance.json';

/** ダメージ × (1 − min(20, max(守り/5, 守り − 4×ダメージ/(かたさ+8))) / 25) */
export function armorReduce(dmg: number, points: number, toughness = 0): number {
  if (points <= 0 || dmg <= 0) return dmg;
  const k = Math.min(20, Math.max(points / 5, points - (4 * dmg) / (toughness + 8))) / 25;
  return dmg * (1 - k);
}

/** 体力は整数なので四捨五入。0 より大きいダメージは最低 B.armor.minDamage */
export function armoredDamage(dmg: number, points: number, toughness = 0): number {
  if (dmg <= 0) return 0;
  return Math.max(B.armor.minDamage, Math.round(armorReduce(dmg, points, toughness)));
}

export const ARMOR_SLOTS = ['head', 'chest', 'legs', 'feet'] as const;
