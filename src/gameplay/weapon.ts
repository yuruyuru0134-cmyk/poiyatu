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
