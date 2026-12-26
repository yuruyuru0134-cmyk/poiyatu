// くすりと効き目（76 章）。作り方と時間は本家と同じ（R-175）
// くすりの名前：potion_<種類>[_long|_strong]、投げるくすり：splash_<種類>[...]
export type Effect = 'levitation' | 'speed' | 'slowness' | 'strength' | 'weakness' | 'fire_res' | 'night_vision' | 'water_breathing' | 'jump' | 'invisibility' | 'regen' | 'poison' | 'healing' | 'harming' | 'haste' | 'fatigue' | 'resistance';
export interface PotionKind { key: string; effect: Effect | null; level: number; ticks: number; instant?: boolean }

const S = 20; // 1秒＝20ティック
/** くすりの種類（本家の時間） */
export const POTIONS: PotionKind[] = [];
function add(base: string, effect: Effect, t: number, long: number | null, strong: number | null, instant = false) {
  POTIONS.push({ key: base, effect, level: 1, ticks: t * S, instant });
  if (long) POTIONS.push({ key: base + '_long', effect, level: 1, ticks: long * S, instant });
  if (strong) POTIONS.push({ key: base + '_strong', effect, level: 2, ticks: strong * S, instant });
}
POTIONS.push({ key: 'water', effect: null, level: 0, ticks: 0 }, { key: 'awkward', effect: null, level: 0, ticks: 0 });
add('speed', 'speed', 180, 480, 90);
add('slowness', 'slowness', 90, 240, 20);
add('strength', 'strength', 180, 480, 90);
add('weakness', 'weakness', 90, 240, null);
add('fire_res', 'fire_res', 180, 480, null);
add('night_vision', 'night_vision', 180, 480, null);
add('water_breathing', 'water_breathing', 180, 480, null);
add('jump', 'jump', 180, 480, 90);
add('invisibility', 'invisibility', 180, 480, null);
add('regen', 'regen', 45, 90, 22);
add('poison', 'poison', 45, 90, 21);
add('healing', 'healing', 1, null, 1, true);
add('harming', 'harming', 1, null, 1, true);
// 強いのは のろさだけ IV（本家と同じ）
POTIONS.find((p) => p.key === 'slowness_strong')!.level = 4;

export const potionKind = (key: string): PotionKind | undefined => POTIONS.find((p) => p.key === key.replace(/^(potion|splash)_/, ''));

/** へんなくすり（ネザーウォート）に入れる材料 → できるくすり */
const FROM_AWKWARD: Record<string, string> = {
  sugar: 'speed', blaze_powder: 'strength', magma_cream: 'fire_res', golden_carrot: 'night_vision', pufferfish: 'water_breathing',
  usa_foot: 'jump', ghast_tear: 'regen', yatsume: 'poison', glistering_apple: 'healing',
};
/** 発酵したヤツアシの目で ひっくり返る */
const FERMENT: Record<string, string> = { speed: 'slowness', jump: 'slowness', healing: 'harming', poison: 'harming', night_vision: 'invisibility', water: 'weakness', strength: 'weakness', regen: 'weakness' };

/** 醸造台で くすり（びんの中身）に 材料を入れた結果（できなければ null） */
export function brew(bottle: string, ingredient: string): string | null {
  const splash = bottle.startsWith('splash_');
  const pre = splash ? 'splash_' : 'potion_';
  const k = bottle.replace(/^(potion|splash)_/, '');
  const base = k.replace(/_(long|strong)$/, '');
  const has = (key: string) => POTIONS.some((p) => p.key === key);
  if (ingredient === 'gunpowder') return splash ? null : 'splash_' + k;
  if (k === 'water' && ingredient === 'nether_wart') return pre + 'awkward';
  if (k === 'water' && ingredient === 'fermented_yatsume') return pre + 'weakness';
  if (k === 'awkward' && FROM_AWKWARD[ingredient]) return pre + FROM_AWKWARD[ingredient];
  if (k === base && k !== 'water' && k !== 'awkward') {
    if (ingredient === 'redstone' && has(base + '_long')) return pre + base + '_long';
    if (ingredient === 'glowstone_dust' && has(base + '_strong')) return pre + base + '_strong';
  }
  if (ingredient === 'fermented_yatsume' && FERMENT[base]) {
    const to = FERMENT[base];
    const suf = k.endsWith('_long') && has(to + '_long') ? '_long' : k.endsWith('_strong') && has(to + '_strong') ? '_strong' : '';
    return pre + to + suf;
  }
  return null;
}

export const BREW_TICKS = 400; // 20秒
export const FUEL_PER_POWDER = 20; // ブレイズパウダー1つで20回

/** 効き目の名前 */
export const EFFECT_NAME: Record<Effect, string> = {
  levitation: '浮遊', speed: 'スピード', slowness: 'のろさ', strength: '力', weakness: '弱さ', fire_res: '火の耐性', night_vision: '暗視', water_breathing: '水中呼吸',
  jump: '跳躍', invisibility: '透明', regen: '再生', poison: '毒', healing: '回復', harming: 'ダメージ', haste: '採掘速度上昇', fatigue: '採掘速度低下', resistance: '耐性',
};
export const EFFECT_COLOR: Record<Effect, string> = {
  levitation: '#e8e0f8', speed: '#7cc8ff', slowness: '#5a6a8a', strength: '#c83a3a', weakness: '#4a4a52', fire_res: '#f0902a', night_vision: '#3a4ad0', water_breathing: '#2a7ad0',
  jump: '#8aff6a', invisibility: '#c8c8d0', regen: '#f07ab0', poison: '#4e8a2a', healing: '#f84a4a', harming: '#6a1a3a', haste: '#e8c83a', fatigue: '#4a4a2a', resistance: '#9a4a8a',
};

/** プレイヤーの効き目 */
export class Effects {
  list = new Map<Effect, { level: number; ticks: number }>();
  add(e: Effect, level: number, ticks: number) {
    const cur = this.list.get(e);
    if (!cur || level > cur.level || (level === cur.level && ticks > cur.ticks)) this.list.set(e, { level, ticks });
  }
  level(e: Effect): number { return this.list.get(e)?.level ?? 0; }
  tick() { for (const [e, v] of this.list) { if (--v.ticks <= 0) this.list.delete(e); } }
  clear() { this.list.clear(); }
  /** 歩く速さの倍率：スピードは1段で+20%、のろさは1段で−15%（本家と同じ） */
  speedMul(): number { return Math.max(0.1, (1 + 0.2 * this.level('speed')) * (1 - 0.15 * this.level('slowness'))); }
  /** 近くで叩く強さ：力は1段で+3、弱さは−4 */
  attackAdd(): number { return 3 * this.level('strength') - 4 * this.level('weakness'); }
  /** ジャンプの強さ（跳躍は1段で 0.5マス高く） */
  /** 掘る速さ（採掘速度上昇は1段で+20%、低下は1段で ×0.3。89 章） */
  digMul(): number { return (1 + 0.2 * this.level('haste')) * Math.pow(0.3, this.level('fatigue')); }
  /** 受けるダメージの倍率（耐性は1段で−20%） */
  damageMul(): number { return Math.max(0, 1 - 0.2 * this.level('resistance')); }
  jumpMul(): number { const l = this.level('jump'); return l ? Math.sqrt((1.25 + 0.5 * l) / 1.25) : 1; }
}
