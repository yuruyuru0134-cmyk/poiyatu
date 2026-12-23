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
  /** おなかがすきすぎた時に体力が減る下限（難しさで変わる。67 章） */
  starveFloor = B.food.starveFloor;
  /** ピース（67 章）：満腹度が減らず、自分で増え、体力も早く治る */
  peaceful = false;
  private peaceT = 0;
  /** 効き目（43 の 2章）：再生（ゆっくり治る）と衝撃吸収（黄色の体力。先に減る） */
  regenLevel = 0;
  regenLeft = 0;
  private regenEff = 0;
  absorb = 0;
  /** 毒（69 章）：残りティック。1.25秒ごとに 1 減る。体力 1 では止まる（本家と同じ） */
  poisonLeft = 0;
  private poisonT = 0;
  /** しおれ（75 章）：2秒ごとに1へる。毒とちがって倒れることもある */
  witherLeft = 0;
  private witherT = 0;
  absorbLeft = 0;

  /** 再生の効き目をつける（強い方・長い方を残す） */
  addRegen(level: number, ticks: number) {
    if (level > this.regenLevel || (level === this.regenLevel && ticks > this.regenLeft)) { this.regenLevel = level; this.regenLeft = ticks; this.regenEff = 0; }
  }

  /** 衝撃吸収（本家と同じく重ならない。多い方にする） */
  addAbsorb(amount: number, ticks: number) {
    this.absorb = Math.max(this.absorb, amount);
    this.absorbLeft = ticks;
  }

  /** すぐ治す（回復薬） */
  heal(n: number) { this.hp = Math.min(this.maxHp, this.hp + n); }

  /** 行動で疲れがたまる。4 たまるごとに隠し満腹度（0 なら満腹度）が 1 減る */
  exhaust(n: number) {
    if (!this.hunger || this.peaceful) return;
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
    // 衝撃吸収の黄色い体力から先に減る
    if (this.absorb > 0) { const a = Math.min(this.absorb, n); this.absorb -= a; n -= a; }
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
    // 自然回復（本家と同じ。43 の 1章）
    //  ・満腹度 20 で隠し満腹度が残っている：0.5秒ごとに 1（はやい回復）
    //  ・満腹度 18 以上：4秒ごとに 1
    //  どちらも 1 回復ごとに疲れ 6（＝隠し満腹度 1.5）
    const fast = !this.hunger || (this.food >= H.max && this.saturation > 0);
    const need = fast ? H.fastRegenTicks : H.regenTicks;
    if (this.hp < this.maxHp && (fast || this.food >= B.food.regenMin)) {
      if (++this.regen >= need) { this.regen = 0; this.hp++; this.exhaust(B.food.regenCost); }
    } else this.regen = 0;
    // ピース（67 章）：0.5秒ごとに満腹度+1、1秒ごとに体力+1（本家と同じ）
    if (this.peaceful) {
      this.peaceT++;
      if (this.peaceT % B.difficulty.peacefulFoodEvery === 0 && this.food < H.max) this.food++;
      if (this.peaceT % B.difficulty.peacefulHealEvery === 0) this.heal(1);
    }
    // 効き目（43 の 2章）
    if (this.regenLeft > 0) {
      this.regenLeft--;
      const every = Math.max(1, B.status.regenTicksL1 >> (this.regenLevel - 1));
      if (++this.regenEff >= every) { this.regenEff = 0; this.heal(1); }
      if (this.regenLeft === 0) this.regenLevel = 0;
    }
    if (this.absorbLeft > 0 && --this.absorbLeft === 0) this.absorb = 0;
    if (this.poisonLeft > 0) {
      this.poisonLeft--;
      if (++this.poisonT >= B.potionFx.poisonEvery) { this.poisonT = 0; if (this.hp > 1) { this.invuln = 0; this.damage(1, '毒'); this.invuln = 0; } }
    } else this.poisonT = 0;
    if (this.witherLeft > 0) { this.witherLeft--; if (++this.witherT >= B.potionFx.witherEvery) { this.witherT = 0; this.invuln = 0; this.damage(1, 'しおれ'); this.invuln = 0; } } else this.witherT = 0;
    if (this.hunger && this.food <= 0 && this.hp > this.starveFloor && ++this.starve >= H.regenTicks) { this.starve = 0; this.invuln = 0; this.damage(1, 'おなかがすきすぎた'); }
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
    this.food = H.max; this.saturation = B.food.startSaturation; this.exhaustion = 0; this.starve = 0; this.poisonLeft = 0; this.witherLeft = 0;
    this.regenLevel = 0; this.regenLeft = 0; this.regenEff = 0; this.absorb = 0; this.absorbLeft = 0;
  }
}
