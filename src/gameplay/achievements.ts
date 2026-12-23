// 実績と記録（71 章）。本家の「進捗」と「統計」のかわり。名前と中身はこのゲームのもの
import DEFS from '../data/achievements.json';

export interface AchDef { key: string; name: string; desc: string; on?: string; match?: string; prefix?: string; stat?: string; count?: number }
export const ACHIEVEMENTS = DEFS as AchDef[];
export const STAT_KEYS = ['mined', 'placed', 'killed', 'crafted', 'eaten', 'fished', 'deaths', 'walked', 'playTicks'] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export class Achievements {
  done = new Set<string>();
  stats: Record<string, number> = {};

  load(done?: string[], stats?: Record<string, number>) {
    this.done = new Set(done ?? []);
    this.stats = { ...(stats ?? {}) };
  }

  /** 記録を足す。数の実績が そろったら返す */
  add(k: StatKey, n = 1): AchDef[] {
    this.stats[k] = (this.stats[k] ?? 0) + n;
    return this.check((a) => a.stat === k && this.stats[k] >= (a.count ?? 1));
  }

  /** できごと（掘った・作った…）。key は物や敵の名前、level は数 */
  event(on: string, key = '', n = 0): AchDef[] {
    return this.check((a) => a.on === on && (!a.match || a.match === key) && (!a.prefix || key.startsWith(a.prefix)) && (a.count === undefined || n >= a.count));
  }

  private check(f: (a: AchDef) => boolean): AchDef[] {
    const got: AchDef[] = [];
    for (const a of ACHIEVEMENTS) if (!this.done.has(a.key) && f(a)) { this.done.add(a.key); got.push(a); }
    return got;
  }
}
