// 天気（23 の 4章）：晴れ と 雨 をくり返す。長さは balance.json の weather
import B from '../data/balance.json';

export type Rand = () => number;
const W = B.weather;

export class Weather {
  raining = false;
  /** 今の天気が終わるまでのティック */
  left: number;
  /** 雨の強さ 0〜1（降りはじめ・やみぎわに、なめらかに変える） */
  level = 0;

  constructor(rand: Rand, raining = false, left?: number) {
    this.raining = raining;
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
      this.left = this.span(rand);
    }
    const target = this.raining ? 1 : 0;
    this.level += Math.sign(target - this.level) * Math.min(Math.abs(target - this.level), W.fadePerTick);
  }

  /** 眠ると晴れる（本家と同じ） */
  clear(rand: Rand) {
    this.raining = false;
    this.left = this.span(rand);
  }
}
