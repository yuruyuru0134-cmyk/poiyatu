// 天気（23 の 4章）：晴れ と 雨 をくり返す。長さは balance.json の weather
import B from '../data/balance.json';

export type Rand = () => number;
const W = B.weather;

export class Weather {
  raining = false;
  /** 雷雨か（87 章）。雨のときだけ */
  thunder = false;
  /** 今の天気が終わるまでのティック */
  left: number;
  /** 雨の強さ 0〜1（降りはじめ・やみぎわに、なめらかに変える） */
  level = 0;

  constructor(rand: Rand, raining = false, left?: number, thunder = false) {
    this.raining = raining;
    this.thunder = raining && thunder;
    this.left = left ?? this.span(rand);
    this.level = raining ? 1 : 0;
  }

  private span(rand: Rand): number {
    const [lo, hi] = this.raining ? W.rainTicks : W.clearTicks;
    return Math.floor(lo + rand() * (hi - lo));
  }

  tick(rand: Rand) {
    if (--this.left <= 0) {
      this.raining = !this.raining;
      this.thunder = this.raining && rand() < B.thunder.chance;
      this.left = this.span(rand);
    }
    const target = this.raining ? 1 : 0;
    this.level += Math.sign(target - this.level) * Math.min(Math.abs(target - this.level), W.fadePerTick);
  }

  /** 眠ると晴れる（本家と同じ） */
  clear(rand: Rand) {
    this.raining = false;
    this.thunder = false;
    this.left = this.span(rand);
  }

  /** 雷が落ちるか（雷雨のとき、1ティックごとに少しの確率） */
  strike(rand: Rand): boolean {
    return this.thunder && this.level > 0.8 && rand() < B.thunder.strikeChance;
  }
}
