// 武器の性能（52 の 1章）。持ち替えた時に出す短い説明と、1秒あたりの強さの目安
import { t } from '../core/i18n';
import type { ItemDef } from '../core/registry';

type Weapon = NonNullable<ItemDef['weapon']>;

/** 1秒あたりの威力の目安。敵の無敵時間（10ティック）より速くは当たらない。会心は平均に入れる */
export function weaponDps(w: Weapon, invulnTicks = 10): number {
  const every = Math.max(invulnTicks, w.cooldownTicks ?? 0) / 20;
  const avg = (w.damage ?? 1) * (w.crit ? 1 + w.crit.chance * (w.crit.mul - 1) : 1);
  return avg / every;
}

/** 速さの言葉：はやい／ふつう／おそい／とてもおそい */
export function speedWord(w: Weapon): string {
  const cd = w.cooldownTicks ?? 0;
  return t(cd <= 10 ? 'weapon.fast' : cd <= 16 ? 'weapon.normal' : cd <= 26 ? 'weapon.slow' : 'weapon.veryslow');
}

export function weaponInfo(name: string, w: Weapon): string {
  const r = w.reach ?? 0;
  const base = t('weapon.info', { name, dmg: w.damage ?? 0, speed: speedWord(w), reach: r > 0 ? `+${r}` : `${r}` });
  return w.holyBonus ? base + t('weapon.holy', { n: w.holyBonus }) : base;
}

/** ブロックの落とし物を1つ決める（54 章）。else があれば、出なかった時に代わりの物 */
export function rollDrop(d: { item: string; chance?: number; else?: string }, rand: () => number): string | null {
  if (d.chance === undefined || rand() < d.chance) return d.item;
  return d.else ?? null;
}

/** 矢を1本使う（54 章）。持ち物の前の方から減らす。無ければ false */
export function takeAmmo(slots: { key: string; count: number }[], key = 'arrow'): boolean {
  for (const s of slots) {
    if (s.key === key && s.count > 0) {
      s.count--;
      if (s.count <= 0) { s.key = ''; s.count = 0; }
      return true;
    }
  }
  return false;
}

/** 盾で防げるか（54・55 章）：構えて raiseTicks たち、攻撃が前の arc 度の中から来た時（ふつうの盾は 180度）。
 *  lookX/lookZ はプレイヤーの向き、fromX/fromZ はプレイヤーから見た攻撃の元の向き */
export function shieldBlocks(raisedTicks: number, raiseTicks: number, lookX: number, lookZ: number, fromX: number, fromZ: number, arc = 180): boolean {
  if (raisedTicks < raiseTicks) return false;
  if (arc >= 360) return true;
  const ll = Math.hypot(lookX, lookZ) || 1, fl = Math.hypot(fromX, fromZ) || 1;
  const cos = (lookX * fromX + lookZ * fromZ) / (ll * fl);
  return cos > Math.cos(((arc / 2) * Math.PI) / 180) + 1e-9;
}

/** 盾が減る量（54 章）：3 以上の攻撃なら「切り捨て＋1」、それより弱ければ減らない */
export function shieldWear(dmg: number, min = 3): number {
  return dmg >= min ? Math.floor(dmg) + 1 : 0;
}

/** やさしいルール（56 章）：敵から受けるダメージを本家の「イージー」と同じにする（半分＋1、元より大きくはしない） */
export function easyDamage(dmg: number): number {
  return Math.min(dmg / 2 + 1, dmg);
}
