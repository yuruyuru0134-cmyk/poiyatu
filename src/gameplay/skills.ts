// レベルの種類（36 章）：攻撃・穴掘り・料理・工作・暮らし。総合は今までの経験値
import { B } from '../core/balance';
import { levelOf } from './level';

export type SkillKey = 'attack' | 'dig' | 'cook' | 'craft' | 'life';
export const SKILLS: SkillKey[] = ['attack', 'dig', 'cook', 'craft', 'life'];
export type SkillXp = Record<SkillKey, number>;
const S = B.skills;

export const newSkills = (): SkillXp => ({ attack: 0, dig: 0, cook: 0, craft: 0, life: 0 });
export const skillLevel = (xp: number) => levelOf(xp).level;

/** 攻撃：5レベルごとに ＋1（最大 ＋5） */
export const attackBonus = (lv: number) => Math.min(S.attack.max, Math.floor(lv / S.attack.everyLevels) * S.attack.bonus);
/** 穴掘り：掘る速さの倍率（1.0〜1.5） */
export const digMul = (lv: number) => 1 + Math.min(S.dig.max, lv * S.dig.perLevel);
/** 料理：焼いた物・料理の満腹度の上乗せ（最大 ＋3） */
export const cookBonus = (lv: number) => Math.min(S.cook.max, Math.floor(lv / S.cook.everyLevels) * S.cook.bonus);
/** 工作：道具が傷まない確率（最大 30%） */
/** 料理レベルで、かまどで食べ物を焼く速さが上がる（46 章）。Lv1 ごとに 5% 速く、最大 3倍 */
export const cookSpeed = (lv: number) => 1 + Math.min(S.cook.speedMax, lv * S.cook.speedPerLevel);

export const craftSave = (lv: number) => Math.min(S.craft.max, lv * S.craft.perLevel);
/** 暮らし：作物の育ちの速さの倍率・なつく確率の上乗せ */
export const growMul = (lv: number) => 1 + Math.min(S.life.growMax, lv * S.life.growPerLevel);
export const tameBonus = (lv: number) => Math.min(S.life.tameMax, lv * S.life.tamePerLevel);

/** 古い保存（レベルの種類が無い）の引き継ぎ：今までの経験値を工作へ */
export function migrateSkills(saved: Partial<SkillXp> | undefined, oldXp: number): SkillXp {
  if (saved) return { ...newSkills(), ...saved };
  return { ...newSkills(), craft: oldXp };
}

/** 焼いた肉・魚・料理か（料理レベルの満腹度ボーナスの対象） */
export const isCooked = (key: string) => key.startsWith('cooked_') || key.endsWith('_pan') || key === 'bread';
