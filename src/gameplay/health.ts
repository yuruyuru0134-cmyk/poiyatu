// 体力・酸素・ダメージの計算（16 の 2章）。数値は balance.json の health
import { B } from '../core/balance';

const H = B.health;

/** 落下ダメージ：落ちた段数 − 3（小数は切り捨て）。R-72 */
export function fallDamage(distance: number): number {
  return Math.max(0, Math.floor(distance - H.safeFall));
}

/** 爆発ダメージ（本家の式、壁で隠れる効果は省く）。威力×2 より遠ければ 0。R-74 */
export function explosionDamage(distance: number, power: number): number {
  const radius = power * 2;
  if (distance >= radius) return 0;
  const impact = 1 - distance / radius;
  return Math.floor(((impact * impact + impact) / 2) * 7 * radius + 1);
}

export class Health {
  /** 最大の体力（27 の 3章：レベルで増える） */
  maxHp = H.max;
  hp = H.max;
  air = H.airTicks;
  invuln = 0;
  private regen = 0;
  private drown = 0;
  /** 最後に受けたダメージの原因（やられた画面に出す） */
  cause = '';
  /** 満腹度（0〜20）・隠し満腹度・疲れ（21 の 1章、02 の 5章） */
  food = H.max;
  saturation = B.food.startSaturation;
  exhaustion = 0;
  /** 満腹度を使うか（クリエイティブは使わない） */
  hunger = true;
  private starve = 0;

  /** 行動で疲れがたまる。4 たまるごとに隠し満腹度（0 なら満腹度）が 1 減る */
  exhaust(n: number) {
    if (!this.hunger) return;
    this.exhaustion += n;
    while (this.exhaustion >= 4) {
      this.exhaustion -= 4;
      if (this.saturation > 0) this.saturation = Math.max(0, this.saturation - 1);
      else this.food = Math.max(0, this.food - 1);
    }
  }

  /** 食べる。満腹度と隠し満腹度が増える（隠し満腹度は満腹度を超えない） */
  eat(hunger: number, sat: number) {
    this.food = Math.min(H.max, this.food + hunger);
    this.saturation = Math.min(this.food, this.saturation + sat);
  }

  get dead(): boolean {
    return this.hp <= 0;
  }

  /** ダメージを受ける。無敵時間中は受けない。受けたら true */
  damage(n: number, cause: string): boolean {
    if (n <= 0 || this.dead || this.invuln > 0) return false;
    this.hp = Math.max(0, this.hp - n);
    this.invuln = H.invulnTicks;
    this.regen = 0;
    this.cause = cause;
    return true;
  }

  /** 1ティック分：自然回復と酸素。溺れて受けたダメージを返す */
  tick(headInWater: boolean): number {
    if (this.dead) return 0;
    if (this.invuln > 0) this.invuln--;
    // 自然回復は満腹度 18 以上のときだけ（1 回復ごとに疲れ 6）。満腹度 0 なら 4秒ごとに 1 減る（体力 1 まで）
    if (this.hp < this.maxHp && (!this.hunger || this.food >= B.food.regenMin) && ++this.regen >= H.regenTicks) { this.regen = 0; this.hp++; this.exhaust(B.food.regenCost); }
    if (this.hunger && this.food <= 0 && this.hp > B.food.starveFloor && ++this.starve >= H.regenTicks) { this.starve = 0; this.invuln = 0; this.damage(1, 'おなかがすきすぎた'); }
    if (!headInWater) { this.air = Math.min(H.airTicks, this.air + H.airRefillPerTick); this.drown = 0; return 0; }
    if (this.air > 0) { this.air--; return 0; }
    if (++this.drown >= H.drownInterval) {
      this.drown = 0;
      this.invuln = 0; // 溺れは無敵時間に関係なく入る
      if (this.damage(H.drownDamage, '溺れた')) return H.drownDamage;
    }
    return 0;
  }

  reset() {
    this.hp = this.maxHp; this.air = H.airTicks; this.invuln = 0; this.regen = 0; this.drown = 0; this.cause = '';
    this.food = H.max; this.saturation = B.food.startSaturation; this.exhaustion = 0; this.starve = 0;
  }
}
