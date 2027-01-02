// 敵（16 体力・敵仕様書 3〜5章）。ゾンビ（殴る）とボムキノコ（膨らんで爆発）。見た目はすべてオリジナル
import { fallDamage } from '../gameplay/health';
import * as THREE from 'three';
import { rbox, surfaceTexture } from '../render/surfaceTex';
import { B } from '../core/balance';
import { block, blockId, isLiquid, isSolid } from '../core/registry';
import { SEA } from '../core/balance';
import ANIMALS from '../data/animals.json';
const GRASS_ID = blockId('grass');
const SAND_ID = blockId('sand');
const STONE_ID = blockId('stone');
const SNOWY_GRASS_ID = blockId('snowy_grass');

/** 地形に合う動物を重みで1つ選ぶ。モコブタ・コケドリは草原と森の草の上 */
/** 新しい地形（62 章）は、動物の決まりでは近い地形として扱う：シラカバの森→森、トウヒの森・雪原→山、砂漠→浜 */
export const animalBiome = (b: string) => (b === 'birch_forest' || b === 'swamp' ? 'forest' : b === 'taiga' || b === 'snowy' ? 'mountain' : b === 'desert' ? 'beach' : b);

function pickAnimal(biome: string, onGrass: boolean, rand: () => number): string | null {
  biome = animalBiome(biome);
  const cands: [string, number][] = [];
  if (onGrass && (biome === 'plains' || biome === 'forest')) cands.push(['pig', B.animals.pigWeight], ['chicken', B.animals.chickenWeight]);
  for (const a of ANIMALS as AnimalDef[]) if (a.biomes.includes(biome)) cands.push([a.key, a.weight]);
  const total = cands.reduce((n, [, w]) => n + w, 0);
  if (!total) return null;
  let r = rand() * total;
  for (const [k, w] of cands) { if ((r -= w) < 0) return k; }
  return cands[cands.length - 1][0];
}
import type { Rand } from '../core/rng';
import { flowAt } from '../gameplay/fluid';
import { collisionBoxesAt } from '../world/connect';
import { isLava } from '../gameplay/lava';
import type { World } from '../world/world';

const M = B.mobs;

/** 夜に出る敵を重みで選ぶ（69 章）。ゾンビ・ボムキノコ と、animals.json の dark を持つ敵 */
export function pickMonster(rand: () => number): string {
  const V = B.mobs.vanilla;
  const c: [string, number][] = [['zombie', V.zombie], ['bomb_mushroom', V.bomb_mushroom]];
  for (const a of ANIMALS as AnimalDef[]) if (a.dark) c.push([a.key, a.dark.weight]);
  const total = c.reduce((n, [, w]) => n + w, 0);
  let r = rand() * total;
  for (const [k, w] of c) if ((r -= w) < 0) return k;
  return c[c.length - 1][0];
}
/** プルプルの大きさ：大・中・小 が 1/3ずつ（本家のふつうの時） */
export function slimeSize(rand: () => number): string {
  const r = rand();
  return r < 1 / 3 ? 'purupuru_l' : r < 2 / 3 ? 'purupuru_m' : 'purupuru_s';
}
/** プルプルの出る区画：10区画に1つ（世界の形と同じく、決まった計算で選ぶ） */
export function slimeChunk(cx: number, cz: number): boolean {
  let h = Math.imul(cx, 0x1f1f1f1f) ^ Math.imul(cz, 0x5bd1e995);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h ^= h >>> 12;
  return ((h >>> 0) % 1000) / 1000 < B.mobs.vanilla.slimeChunkShare;
}
// 敵と動物の種類。動物は data/animals.json で足せる（29 の 2章）
export type MobKind = string;
/** 離れた攻撃の種類。summon＝仲間を呼ぶ、laser＝光線、wind＝風、skull＝頭がい骨（89 章） */
export type ShotKind = 'arrow' | 'potion' | 'trident' | 'fireball' | 'fireball_small' | 'bullet' | 'summon' | 'laser' | 'wind' | 'skull';
export interface AnimalPart { r: 'body' | 'leg' | 'head' | 'tail' | 'deco' | 'wing'; s: [number, number, number]; o: [number, number, number]; c: string }
export interface AnimalDef {
  key: string; name: string; replaces: string; hp: number; speed: number; width: number; height: number;
  biomes: string[]; weight: number; group: [number, number]; move: 'walk' | 'hop' | 'swim' | 'fly'; parts: AnimalPart[];
  glow?: boolean; sting?: number; night?: boolean;
  /** 斧を持っている：盾を 5秒使えなくする（55 章） */
  axe?: boolean;
  /** やさしいルールの時の強さ（56 章） */
  easy?: { attack?: number; speed?: number };
  drops: { item: string; min: number; max: number; chance: number }[]; xp: number;
  neutral?: { attack: number; reach: number; pack?: boolean; spit?: boolean; ram?: boolean; sting?: boolean };
  /** 遺跡の敵：見つけたら追ってくる（31 章）。sight＝見える距離 */
  hostile?: { sight: number };
  /** 話す・交換ができる住人（31 の 5章）。叩いても体力が減らない */
  npc?: boolean;
  /** 遺跡の生き物：その遺跡だけに出る */
  site?: 'ruin' | 'city' | 'mine' | 'sea' | 'sky' | 'spawn' | 'village' | 'mansion' | 'monument' | 'trial' | 'bastion';
  /** 本家の敵（69 章）：暗い所に出る重み。slime＝沼か深い所だけ、water＝夜の海の底 */
  dark?: { weight: number; slime?: boolean; water?: boolean; biome?: string };
  /** 離れて撃つ：矢・薬・トライデント。every＝何ティックごと、keep＝この距離までは近づく、chance＝この道具を持って出る確率 */
  ranged?: { kind: ShotKind; range: number; every: number; everyHard?: number; keep: number; damage: number; speed: number; chance?: number };
  /** 昼の空の下で燃える */
  sunBurn?: boolean;
  /** 壁をのぼる（ヤツアシ） */
  climb?: boolean;
  /** 昼は おとなしい（ヤツアシ）。叩くと怒る */
  dayCalm?: boolean;
  /** ワープする（ノッポカゲ）：叩かれる・水に入ると消えて別の所に出る。目を見ると怒る */
  blink?: boolean;
  /** 倒すと小さいのに分かれる（プルプル） */
  split?: string;
  /** どの世界の生き物か（75 章） */
  dim?: 'nether' | 'end' | 'space';
  /** ネザーの暗い所に出る重み */
  netherDark?: { weight: number; lava?: boolean };
  /** ネザーの砦に出る */
  fortress?: boolean;
  /** 火と溶岩が平気 */
  fireproof?: boolean;
  /** 金の防具を着ていると おそってこない（イノシシ兵） */
  goldCalm?: boolean;
  /** 金の延べ棒と交換する */
  barter?: boolean;
  /** 当てると しおれ（ティック） */
  wither?: number;
  /** 89 章：守る（近くの敵をおそう）・溶岩の上を歩く・消えるまでのティック・おなかが減る攻撃・矢に のろさ・金のリンゴで治る先・ボス・採掘が遅くなる・葉を壊す・乗れる */
  guard?: { range: number; attack: number; ranged?: boolean };
  lavaWalk?: boolean; life?: number; hungerHit?: number; arrowFx?: string; cure?: string; boss?: boolean; fatigue?: boolean; breaksLeaves?: boolean; rideable?: boolean;
}
export const ANIMAL_DEFS: Record<string, AnimalDef> = Object.fromEntries((ANIMALS as AnimalDef[]).map((a) => [a.key, a]));
export const MOB_NAMES: Record<MobKind, string> = {
  zombie: 'ゾンビ', kurotatsu: 'ハテノリュウ', bomb_mushroom: 'ボムキノコ', shadow: 'カゲノコ', giant: 'イワオオヌシ', pig: 'モコブタ', chicken: 'コケドリ', tomaragon: 'トマラゴン', leviathan: 'リバイアサン',
  ...Object.fromEntries((ANIMALS as AnimalDef[]).map((a) => [a.key, a.name])),
};
/** おとなしい動物（21 の 2章）：襲ってこない。叩くと逃げる */
/** 属性の状態による速さの倍率（53 章）：こおっている 0、おそい 0.4 */
export function statusSpeed(m: { freeze?: number; slow?: number }): number {
  return (m.freeze ?? 0) > 0 ? 0 : (m.slow ?? 0) > 0 ? B.element.slowMul : 1;
}
/** 魔物か（襲ってくる敵。クレリアの剣が強く効く。52 の 3章）。ボスもふくむ */
export function isMonster(m: { kind: MobKind }): boolean {
  return !isAnimal(m.kind) || !!ANIMAL_DEFS[m.kind]?.hostile;
}
/** 水の生き物か（串刺しが効く。55 の 2章）：泳ぐ生き物とリバイアサン */
export function isAquatic(m: { kind: MobKind }): boolean {
  return m.kind === 'leviathan' || ANIMAL_DEFS[m.kind]?.move === 'swim';
}
/** 落ちたダメージ（97 章）：敵だけ。本家で落下に強いもの・ボスは 0 */
export function mobFallHurt(kind: MobKind, dist: number): number {
  const F = (B as unknown as { mobFall: { on: boolean; immune: string[] } }).mobFall;
  if (!F.on || F.immune.includes(kind) || ANIMAL_DEFS[kind]?.boss) return 0;
  if (!isMonster({ kind }) || ANIMAL_DEFS[kind]?.move === 'fly' || ANIMAL_DEFS[kind]?.move === 'swim') return 0;
  return fallDamage(dist);
}
export const isAnimal = (k: MobKind) => k === 'pig' || k === 'chicken' || k in ANIMAL_DEFS;
const A = B.animals;
const PE = B.pets;
/** 種類ごとの数値（敵は B.mobs、動物は B.animals） */
/** 体の 高さ（111 章：敵の まん中を ねらう） */
export const mobHeight = (k: MobKind): number => stat(k)?.height ?? 1.8;
const stat = (k: MobKind) => (k in ANIMAL_DEFS ? ANIMAL_DEFS[k] : k === 'tomaragon' || k === 'kurotatsu' ? B.dragon : k === 'leviathan' ? B.leviathan : isAnimal(k) ? (A as unknown as Record<string, { hp: number; speed: number; width: number; height: number }>)[k] : (M as unknown as Record<string, { hp: number; speed: number; width: number; height: number; sight?: number }>)[k]);

export interface Mob {
  kind: MobKind;
  x: number; y: number; z: number;
  px: number; py: number; pz: number; // ひとつ前のティックの位置（なめらかに描くため）
  vx: number; vy: number; vz: number;
  yaw: number;
  hp: number;
  /** 足もとの影と、最後に地面にいた高さ（78 章） */
  shadow?: THREE.Mesh;
  groundY?: number;
  /** 落ちている高さ（97 章） */
  fallDist?: number;
  onGround: boolean;
  invuln: number;
  cooldown: number;
  /** ボムキノコの膨らみ（0〜fuse） */
  swell: number;
  wander: { dx: number; dz: number; t: number };
  walk: number;
  attackAnim: number;
  /** イワオオヌシの振り下ろしの予告（残りティック） */
  slam: number;
  /** イワオオヌシが壁を壊すまでの待ち */
  smash: number;
  /** 動物が逃げる残りティック */
  flee: number;
  /** 中立の動物が怒っている残りティック（29 の 2章） */
  angry: number;
  /** トマラゴンの状態（29 の 1章） */
  dragon?: { mode: 'orbit' | 'fire' | 'dive' | 'leave'; t: number; ang: number; shots: number; hidden: number };
  /** リバイアサンの状態（29 の 5章） */
  levi?: { mode: 'hunt' | 'leave'; t: number; away: number; spout: number; trail: { x: number; y: number; z: number }[] };
  /** 怪獣大決戦の相手（29 の 6章） */
  rival?: Mob;
  /** NPC の家の位置（31 の 5章） */
  home?: { x: number; z: number };
  /** 動物と暮らす（35 章）：くら・乗られている・なついた・毛を刈った残りティック */
  saddled?: boolean;
  ridden?: boolean;
  tamed?: boolean;
  sheared?: number;
  /** 属性の剣の状態（53 章）：燃える・こおる・おそい の残りティック */
  burn?: number;
  /** 卵を産むまでの残りティック（コケドリ。65 章） */
  egg?: number;
  freeze?: number;
  slow?: number;
  /** トライデントを持っている（シズミゾンビ。69 章） */
  armed?: boolean;
  /** 次のティックでワープする（ノッポカゲ） */
  blinkNext?: boolean;
  /** 名札の名前（71 章） */
  name?: string;
  nameSprite?: THREE.Sprite;
  /** リードでつないでいる（71 章）：プレイヤーについてくる */
  leash?: boolean;
  /** 89 章：残りの命（チビオニ）・襲撃の隊長・襲撃の仲間・治っている途中 */
  life?: number; captain?: boolean; raider?: boolean; curing?: number;
  /** 96 章：よっぱらいが さめる時刻 */
  drunk?: number;
  root: THREE.Group;
  parts: { body: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D; armL?: THREE.Object3D; armR?: THREE.Object3D; cap?: THREE.Object3D; armRest?: number; legsA?: THREE.Object3D[]; legsB?: THREE.Object3D[]; tail?: THREE.Object3D; wings?: boolean; wingList?: THREE.Object3D[]; glow?: boolean; segs?: THREE.Object3D[] };
  mats: THREE.MeshLambertMaterial[];
}

export interface MobEvents {
  /** 離れて撃つ敵（69 章）：矢・薬・トライデントを投げた */
  shoot?(m: Mob, kind: ShotKind, damage: number, speed: number): void;
  /** プレイヤーを殴った */
  hitPlayer(m: Mob, damage: number): void;
  /** ボムキノコが爆発した */
  explode(m: Mob): void;
  /** イワオオヌシの振り下ろし（17 の 4章） */
  slam(m: Mob): void;
  /** イワオオヌシが前の壁を壊す */
  smash(m: Mob, cells: [number, number, number][]): void;
  /** 夜明けでカゲノコが消える */
  vanish(m: Mob): void;
  /** マグマなどで倒れた */
  killed(m: Mob): void;
  /** コケドリが卵を産んだ（65 章） */
  layEgg?(m: Mob): void;
  /** トマラゴンが火の玉を吐いた（29 の 1章） */
  dragonFire(m: Mob, x: number, y: number, z: number, dx: number, dy: number, dz: number): void;
  /** トマラゴンが飛び去った（あきらめた） */
  dragonLeft(m: Mob): void;
  /** リバイアサンが水を吹いた／帰った（29 の 5章） */
  leviSpout(m: Mob, x: number, y: number, z: number, dx: number, dy: number, dz: number): void;
  leviLeft(m: Mob): void;
  /** 怪獣どうしの攻撃（29 の 6章） */
  bossHit(from: Mob, to: Mob, dmg: number): void;
  /** 89 章：ゾンビ村人が治った・ユキボウズが雪玉を投げた */
  cured?(m: Mob): void;
  throwSnow?(from: Mob, to: Mob): void;
}

function box(w: number, h: number, d: number, color: number, mats: THREE.MeshLambertMaterial[]): THREE.Mesh {
  const m = new THREE.MeshLambertMaterial({ color, map: surfaceTexture() });
  mats.push(m);
  return new THREE.Mesh(rbox(w, h, d), m);
}

/** 部品を「上の端」でぶら下げる（腕・足を付け根で回すため） */
function hang(mesh: THREE.Mesh, h: number, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  mesh.position.y = -h / 2;
  g.add(mesh);
  g.position.set(x, y, z);
  return g;
}

function buildZombie(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const skin = 0x8a7a9c, cloth = 0x6b4a2e, pants = 0x3d3a4a;
  const body = box(0.5, 0.7, 0.28, cloth, mats);
  body.position.y = 1.15;
  const head = box(0.46, 0.46, 0.46, skin, mats);
  head.position.y = 1.75;
  // 光る黄色い目（オリジナル）
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe14a });
  for (const ex of [-0.11, 0.11]) { const e = new THREE.Mesh(rbox(0.08, 0.06, 0.02), eyeMat); e.position.set(ex, 1.78, -0.24); root.add(e); }
  // ぼろぼろの服のすそ
  const rag = box(0.52, 0.12, 0.3, 0x4f3520, mats);
  rag.position.y = 0.78;
  const armL = hang(box(0.2, 0.68, 0.2, skin, mats), 0.68, -0.36, 1.48, 0);
  const armR = hang(box(0.2, 0.68, 0.2, skin, mats), 0.68, 0.36, 1.48, 0);
  armL.rotation.x = armR.rotation.x = 1.45; // 両腕を前に出す
  const legL = hang(box(0.22, 0.8, 0.24, pants, mats), 0.8, -0.13, 0.8, 0);
  const legR = hang(box(0.22, 0.8, 0.24, pants, mats), 0.8, 0.13, 0.8, 0);
  root.add(body, head, rag, armL, armR, legL, legR);
  return { root, parts: { body, legL, legR, armL, armR } };
}

function buildMushroom(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const body = box(0.46, 0.6, 0.46, 0xf1ead8, mats);
  body.position.y = 0.55;
  const cap = new THREE.Group();
  const capMain = box(0.9, 0.36, 0.9, 0xd8402e, mats);
  cap.add(capMain);
  const dot = new THREE.MeshLambertMaterial({ color: 0xffd23f });
  mats.push(dot);
  for (const [dx, dz] of [[-0.25, -0.2], [0.22, 0.25], [0.28, -0.28], [-0.2, 0.3]]) {
    const d = new THREE.Mesh(rbox(0.16, 0.04, 0.16), dot);
    d.position.set(dx, 0.19, dz);
    cap.add(d);
  }
  // 頭の導火線（黒い棒と火の粉）
  const wick = box(0.06, 0.22, 0.06, 0x1d1d1d, mats);
  wick.position.y = 0.29;
  const spark = new THREE.Mesh(rbox(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffa020 }));
  spark.position.y = 0.42;
  cap.add(wick, spark);
  cap.position.y = 1.0;
  // 白い点の目（かさの下）
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
  for (const ex of [-0.1, 0.1]) { const e = new THREE.Mesh(rbox(0.07, 0.09, 0.02), eyeMat); e.position.set(ex, 0.68, -0.24); root.add(e); }
  const legL = hang(box(0.16, 0.25, 0.2, 0xd9cfb8, mats), 0.25, -0.13, 0.25, 0);
  const legR = hang(box(0.16, 0.25, 0.2, 0xd9cfb8, mats), 0.25, 0.13, 0.25, 0);
  root.add(body, cap, legL, legR);
  return { root, parts: { body, legL, legR, cap } };
}

// 夜の敵「カゲノコ」（17 の 3章）：紫黒の小さな影の小鬼。赤く光る目と小さな角
function buildShadow(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const dark = 0x2a1838;
  const body = box(0.42, 0.45, 0.3, dark, mats);
  body.position.y = 0.6;
  const head = box(0.4, 0.36, 0.36, 0x35204a, mats);
  head.position.y = 0.98;
  const eye = new THREE.MeshBasicMaterial({ color: 0xff3030 });
  for (const ex of [-0.09, 0.09]) { const e = new THREE.Mesh(rbox(0.08, 0.05, 0.02), eye); e.position.set(ex, 1.0, -0.19); root.add(e); }
  for (const hx of [-0.13, 0.13]) { const h = box(0.06, 0.14, 0.06, 0x120a1a, mats); h.position.set(hx, 1.22, 0); root.add(h); }
  const armL = hang(box(0.12, 0.42, 0.12, dark, mats), 0.42, -0.27, 0.8, 0);
  const armR = hang(box(0.12, 0.42, 0.12, dark, mats), 0.42, 0.27, 0.8, 0);
  const legL = hang(box(0.15, 0.38, 0.16, 0x1d1028, mats), 0.38, -0.1, 0.38, 0);
  const legR = hang(box(0.15, 0.38, 0.16, 0x1d1028, mats), 0.38, 0.1, 0.38, 0);
  for (const m of mats) { m.transparent = true; m.opacity = 0.82; }
  root.add(body, head, armL, armR, legL, legR);
  return { root, parts: { body, legL, legR, armL, armR, armRest: 0.9 } };
}

// ものすごく大きい敵「イワオオヌシ」（17 の 4章）：苔むした岩の巨人。胸に光る核
function buildGiant(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const rock = 0x75777a, rockD = 0x56585b, moss = 0x4f7a34;
  const legL = hang(box(0.8, 1.4, 0.8, rockD, mats), 1.4, -0.55, 1.4, 0);
  const legR = hang(box(0.8, 1.4, 0.8, rockD, mats), 1.4, 0.55, 1.4, 0);
  const body = box(2.2, 1.9, 1.2, rock, mats);
  body.position.y = 2.35;
  const mossTop = box(2.24, 0.25, 1.24, moss, mats);
  mossTop.position.y = 3.2;
  const head = box(1.0, 0.9, 0.9, rock, mats);
  head.position.set(0, 3.7, -0.1);
  const core = new THREE.Mesh(rbox(0.5, 0.5, 0.05), new THREE.MeshBasicMaterial({ color: 0xb6ff4a }));
  core.position.set(0, 2.5, -0.62);
  const eye = new THREE.MeshBasicMaterial({ color: 0xb6ff4a });
  for (const ex of [-0.22, 0.22]) { const e = new THREE.Mesh(rbox(0.16, 0.1, 0.02), eye); e.position.set(ex, 3.75, -0.56); root.add(e); }
  const armL = hang(box(0.7, 2.1, 0.7, rock, mats), 2.1, -1.5, 3.1, 0);
  const armR = hang(box(0.7, 2.1, 0.7, rock, mats), 2.1, 1.5, 3.1, 0);
  for (const a of [armL, armR]) { const fist = box(0.85, 0.6, 0.85, rockD, mats); fist.position.y = -2.2; a.add(fist); }
  root.add(legL, legR, body, mossTop, head, core, armL, armR);
  return { root, parts: { body, legL, legR, armL, armR, armRest: 0.1 } };
}

// 動物「モコブタ」（21 の 2章・オリジナル）：クリーム色のもこもこの体、茶色の小さな頭と丸い耳
function buildPig(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const body = box(0.85, 0.6, 1.0, 0xf3e6c8, mats);
  body.position.y = 0.6;
  const fluff = box(0.95, 0.2, 0.9, 0xfff6e0, mats);
  fluff.position.y = 0.95;
  const head = box(0.45, 0.42, 0.4, 0x8a5a3a, mats);
  head.position.set(0, 0.78, -0.62);
  for (const ex of [-0.17, 0.17]) { const e = box(0.14, 0.12, 0.08, 0x6a4028, mats); e.position.set(ex, 1.02, -0.6); root.add(e); }
  const eye = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const ex of [-0.1, 0.1]) { const e = new THREE.Mesh(rbox(0.06, 0.06, 0.02), eye); e.position.set(ex, 0.84, -0.83); root.add(e); }
  const legL = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, -0.25, 0.32, -0.25);
  const legR = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, 0.25, 0.32, -0.25);
  const legL2 = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, -0.25, 0.32, 0.3);
  const legR2 = hang(box(0.2, 0.32, 0.2, 0x8a5a3a, mats), 0.32, 0.25, 0.32, 0.3);
  root.add(body, fluff, head, legL, legR, legL2, legR2);
  return { root, parts: { body, legL, legR } };
}

// 動物「コケドリ」（21 の 2章・オリジナル）：苔みたいな緑の羽、オレンジのくちばし、葉っぱの尾
function buildChicken(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const body = box(0.42, 0.38, 0.55, 0x6f9e48, mats);
  body.position.y = 0.42;
  const head = box(0.3, 0.3, 0.3, 0x86b85a, mats);
  head.position.set(0, 0.72, -0.28);
  const beak = box(0.12, 0.08, 0.14, 0xf29a2e, mats);
  beak.position.set(0, 0.7, -0.48);
  const tail = box(0.3, 0.3, 0.08, 0x3f7a2a, mats);
  tail.position.set(0, 0.62, 0.3);
  tail.rotation.x = -0.5;
  const eye = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const ex of [-0.1, 0.1]) { const e = new THREE.Mesh(rbox(0.05, 0.05, 0.02), eye); e.position.set(ex, 0.78, -0.44); root.add(e); }
  const legL = hang(box(0.06, 0.24, 0.06, 0xf29a2e, mats), 0.24, -0.1, 0.24, 0);
  const legR = hang(box(0.06, 0.24, 0.06, 0xf29a2e, mats), 0.24, 0.1, 0.24, 0);
  root.add(body, head, beak, tail, legL, legR);
  return { root, parts: { body, legL, legR } };
}

/** データの部品から動物を組み立てる（29 の 2章）。足は付け根でぶら下げ、前後で交互に振る */
/** 足もとの影の形（78 章）：ふちが ぼけた 黒い丸 */
const SHADOW_GEO = (() => { const g = new THREE.CircleGeometry(0.5, 16); g.userData.shared = true; return g; })();
let SHADOW_M: THREE.MeshBasicMaterial | null = null;
const shadowMat = () => SHADOW_M ??= (() => {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d');
  if (x) { const gr = x.createRadialGradient(16, 16, 2, 16, 16, 16); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); }
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
})();

function buildFromParts(def: AnimalDef, mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const legs: THREE.Object3D[] = [];
  const wings: THREE.Object3D[] = [];
  let body: THREE.Object3D = root;
  let tail: THREE.Object3D | undefined;
  const eye = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const glint = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const pt of def.parts) {
    const col = parseInt(pt.c.slice(1), 16);
    if (pt.r === 'wing') {
      // 翼：付け根（体の側）で羽ばたく
      const g = new THREE.Group();
      const w = box(pt.s[0], pt.s[1], pt.s[2], col, mats);
      w.position.x = Math.sign(pt.o[0]) * pt.s[0] / 2;
      g.add(w);
      g.position.set(pt.o[0] - Math.sign(pt.o[0]) * pt.s[0] / 2, pt.o[1], pt.o[2]);
      wings.push(g);
      root.add(g);
      continue;
    }
    if (pt.r === 'leg') {
      const g = hang(box(pt.s[0], pt.s[1], pt.s[2], col, mats), pt.s[1], pt.o[0], pt.o[1], pt.o[2]);
      legs.push(g);
      root.add(g);
      continue;
    }
    const m = box(pt.s[0], pt.s[1], pt.s[2], col, mats);
    m.position.set(pt.o[0], pt.o[1], pt.o[2]);
    root.add(m);
    if (pt.r === 'body' && body === root) body = m;
    if (pt.r === 'tail') tail = m;
    if (pt.r === 'head') {
      // 目は頭の前の面に2つ
      for (const ex of [-pt.s[0] * 0.25, pt.s[0] * 0.25]) {
        const e = new THREE.Mesh(rbox(Math.max(0.04, pt.s[0] * 0.12), Math.max(0.04, pt.s[0] * 0.12), 0.02), eye);
        e.position.set(pt.o[0] + ex, pt.o[1] + pt.s[1] * 0.15, pt.o[2] - pt.s[2] / 2 - 0.01);
        root.add(e);
        // 目の光（78 章）：小さな白い点で 生き生きと
        const gl = new THREE.Mesh(rbox(Math.max(0.015, pt.s[0] * 0.04), Math.max(0.015, pt.s[0] * 0.04), 0.01), glint);
        gl.position.set(e.position.x + pt.s[0] * 0.025, e.position.y + pt.s[0] * 0.03, e.position.z - 0.012);
        root.add(gl);
      }
    }
  }
  // 前の足と後ろの足（左右の組）を交互に振る：legL＝左前と右後ろ、legR＝右前と左後ろ
  const legL = new THREE.Group(), legR = new THREE.Group();
  const pairs = { a: [] as THREE.Object3D[], b: [] as THREE.Object3D[] };
  legs.forEach((l, i) => (i === 0 || i === 3 ? pairs.a : pairs.b).push(l));
  // 光る生き物（ヒカリイカ・フワリ）
  if (def.glow) for (const mt of mats) mt.emissive.copy(mt.color).multiplyScalar(0.6);
  return { root, parts: { body, legL, legR, legsA: pairs.a, legsB: pairs.b, tail, wingList: wings, glow: !!def.glow } };
}

// トマラゴン（29 の 1章・オリジナル）：赤い大きな竜。金色の角、こうもりのような翼
function buildDragon(mats: THREE.MeshLambertMaterial[]) {
  const root = new THREE.Group();
  const RED = 0xa8242a, DARK = 0x6e1418, GOLD = 0xe8b84a, BELLY = 0xe8a060;
  const body = box(1.4, 1.1, 3.0, RED, mats); body.position.y = 1.0; root.add(body);
  const belly = box(1.1, 0.3, 2.6, BELLY, mats); belly.position.set(0, 0.5, 0); root.add(belly);
  const neck = box(0.6, 0.6, 1.4, RED, mats); neck.position.set(0, 1.5, -2.0); neck.rotation.x = 0.4; root.add(neck);
  const head = box(0.9, 0.7, 1.2, RED, mats); head.position.set(0, 1.95, -3.0); root.add(head);
  const jaw = box(0.7, 0.2, 0.9, DARK, mats); jaw.position.set(0, 1.55, -3.15); root.add(jaw);
  for (const hx of [-0.3, 0.3]) { const h = box(0.14, 0.6, 0.14, GOLD, mats); h.position.set(hx, 2.5, -2.7); h.rotation.x = -0.5; root.add(h); }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xffe14a });
  for (const ex of [-0.46, 0.46]) { const e = new THREE.Mesh(rbox(0.04, 0.14, 0.2), eyeM); e.position.set(ex, 2.05, -3.2); root.add(e); }
  const tail = box(0.5, 0.45, 2.6, RED, mats); tail.position.set(0, 1.0, 2.6); root.add(tail);
  const tip = box(0.7, 0.15, 0.6, GOLD, mats); tip.position.set(0, 1.0, 4.0); root.add(tip);
  // 翼：付け根で上下に羽ばたく（legL/legR に入れて frame で動かす）
  const wing = (side: number) => {
    const g = new THREE.Group();
    const w = box(3.6, 0.1, 2.2, DARK, mats); w.position.set(side * 1.8, 0, 0); g.add(w);
    const bone = box(3.6, 0.16, 0.16, RED, mats); bone.position.set(side * 1.8, 0.05, -1.05); g.add(bone);
    g.position.set(side * 0.7, 1.4, -0.2);
    root.add(g);
    return g;
  };
  const legL = wing(-1), legR = wing(1);
  for (const lx of [-0.5, 0.5]) for (const lz of [-0.8, 0.9]) { const l = box(0.3, 0.6, 0.3, DARK, mats); l.position.set(lx, 0.25, lz); root.add(l); }
  return { root, parts: { body, legL, legR, wings: true } };
}

// リバイアサン（29 の 5章・オリジナル）：青緑の大きな海へび。頭と、あとを追う胴の節
function buildLeviathan(mats: THREE.MeshLambertMaterial[], scene: THREE.Scene) {
  const root = new THREE.Group();
  const SK = 0x1f6f7a, BE = 0x9fe0d0, FIN = 0x0f4a58;
  const head = box(1.8, 1.4, 2.6, SK, mats); head.position.y = 0.8; root.add(head);
  const jaw = box(1.5, 0.4, 2.0, BE, mats); jaw.position.set(0, 0.1, -0.4); root.add(jaw);
  for (const hx of [-0.6, 0.6]) { const fn = box(0.15, 1.0, 1.2, FIN, mats); fn.position.set(hx, 1.8, 0.6); fn.rotation.z = hx * 0.6; root.add(fn); }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xff4a4a });
  for (const ex of [-0.92, 0.92]) { const e = new THREE.Mesh(rbox(0.04, 0.22, 0.3), eyeM); e.position.set(ex, 1.1, -0.7); root.add(e); }
  const segs: THREE.Object3D[] = [];
  for (let i = 0; i < B.leviathan.segments; i++) {
    const k = 1 - i / (B.leviathan.segments + 2);
    const g = new THREE.Group();
    const sg = box(1.6 * k, 1.3 * k, 1.7, SK, mats); sg.position.y = 0.7 * k; g.add(sg);
    const bl = box(1.3 * k, 0.3 * k, 1.6, BE, mats); bl.position.y = 0.1; g.add(bl);
    if (i % 2 === 0) { const fn = box(0.12, 0.9 * k, 0.9, FIN, mats); fn.position.y = 1.5 * k; g.add(fn); }
    scene.add(g);
    segs.push(g);
  }
  return { root, parts: { body: head, legL: new THREE.Group(), legR: new THREE.Group(), segs } };
}

const LEAVES_ID = blockId('leaves');

export class Mobs {
  list: Mob[] = [];
  private spawnTimer = 0;

  /** やさしいルール（56 章）。ゲーム側で合わせる */
  easy = false;
  /** おちび（98 章）：ボムキノコが ふくらまない */
  baby = false;
  constructor(private scene: THREE.Scene) {}

  private size(kind: MobKind) {
    const s = stat(kind);
    return { w: s.width, h: s.height };
  }

  collides(world: World, kind: MobKind, x: number, y: number, z: number): boolean {
    const { w, h } = this.size(kind);
    const hw = w / 2;
    const lavaWalker = !!ANIMAL_DEFS[kind]?.lavaWalk; // ヨウガンアルキは溶岩の上を歩く（89 章）
    for (let by = Math.floor(y); by <= Math.floor(y + h - 1e-6); by++)
      for (let bz = Math.floor(z - hw); bz <= Math.floor(z + hw - 1e-6); bz++)
        for (let bx = Math.floor(x - hw); bx <= Math.floor(x + hw - 1e-6); bx++) { const id = world.get(bx, by, bz); if (isSolid(id) || (lavaWalker && by < y + 0.5 && isLava(id) && !isLava(world.get(bx, by + 1, bz)))) return true; }
    // フェンス・塀・閉じた門は 1.5マスの高さ（59 章）。下のマスから はみ出した分も調べる。動物を囲いに入れておける
    const by = Math.floor(y) - 1;
    for (let bz = Math.floor(z - hw); bz <= Math.floor(z + hw - 1e-6); bz++)
      for (let bx = Math.floor(x - hw); bx <= Math.floor(x + hw - 1e-6); bx++) {
        const id = world.get(bx, by, bz);
        if (!block(id)?.connect) continue;
        const bs = collisionBoxesAt((a, b2, c) => world.get(a, b2, c), bx, by, bz, id);
        if (bs?.some((b) => by + b[4] > y + 1e-6 && x + hw > bx + b[0] && x - hw < bx + b[3] && z + hw > bz + b[2] && z - hw < bz + b[5])) return true;
      }
    return false;
  }

  add(kind: MobKind, x: number, y: number, z: number): Mob {
    const mats: THREE.MeshLambertMaterial[] = [];
    const built = kind in ANIMAL_DEFS ? buildFromParts(ANIMAL_DEFS[kind], mats) : kind === 'tomaragon' || kind === 'kurotatsu' ? buildDragon(mats) : kind === 'leviathan' ? buildLeviathan(mats, this.scene) : kind === 'zombie' ? buildZombie(mats) : kind === 'shadow' ? buildShadow(mats) : kind === 'giant' ? buildGiant(mats) : kind === 'pig' ? buildPig(mats) : kind === 'chicken' ? buildChicken(mats) : buildMushroom(mats);
    built.root.position.set(x, y, z);
    this.scene.add(built.root);
    const m: Mob = {
      kind, x, y, z, px: x, py: y, pz: z, vx: 0, vy: 0, vz: 0, yaw: 0, hp: stat(kind).hp, onGround: false, invuln: 0, cooldown: 0, swell: 0,
      wander: { dx: 0, dz: 0, t: 0 }, walk: 0, attackAnim: 0, slam: 0, smash: 0, flee: 0, angry: 0, root: built.root, parts: built.parts, mats,
    };
    // 足もとの丸い影（78 章）。泳ぐ・飛ぶ・大きなボスには つけない
    const mv = ANIMAL_DEFS[kind]?.move;
    if (typeof document !== 'undefined' && mv !== 'swim' && mv !== 'fly' && kind !== 'tomaragon' && kind !== 'kurotatsu' && kind !== 'leviathan') {
      m.shadow = new THREE.Mesh(SHADOW_GEO, shadowMat());
      m.shadow.rotation.x = -Math.PI / 2;
      m.shadow.renderOrder = 1;
      this.scene.add(m.shadow);
    }
    if (ANIMAL_DEFS[kind]?.life) m.life = ANIMAL_DEFS[kind].life;
    this.list.push(m);
    return m;
  }

  /** ハテノリュウ（77 章）：エンドの島の上に出す。黒と むらさき */
  spawnEndDragon(x: number, y: number, z: number): Mob {
    const m = this.add('kurotatsu', x, y, z);
    m.dragon = { mode: 'orbit', t: 100, ang: 0, shots: 0, hidden: 0 };
    m.hp = B.end.dragonHp;
    for (const mt of m.mats) { mt.color.multiplyScalar(0.22).add(new THREE.Color(0.12, 0.02, 0.18)); }
    return m;
  }

  /** 名札の名前を出す（71 章）。頭の上に文字の札 */
  setName(m: Mob, name: string) {
    if (m.nameSprite) { this.scene.remove(m.nameSprite); m.nameSprite.material.map?.dispose(); m.nameSprite.material.dispose(); m.nameSprite = undefined; }
    m.name = name || undefined;
    if (!name) return;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const ctx = cv.getContext('2d')!;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 8, 256, 48);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 34px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, 128, 33, 244);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
    sp.scale.set(1.6, 0.4, 1);
    this.scene.add(sp);
    m.nameSprite = sp;
  }

  remove(m: Mob) {
    this.scene.remove(m.root);
    if (m.shadow) this.scene.remove(m.shadow);
    if (m.nameSprite) { this.scene.remove(m.nameSprite); m.nameSprite.material.map?.dispose(); m.nameSprite.material.dispose(); }
    for (const sg of m.parts.segs ?? []) { this.scene.remove(sg); sg.traverse((o) => { if (o instanceof THREE.Mesh) if (!o.geometry.userData.shared) o.geometry.dispose(); }); }
    for (const o of this.list) if (o.rival === m) o.rival = undefined;
    m.root.traverse((o) => { if (o instanceof THREE.Mesh) if (!o.geometry.userData.shared) o.geometry.dispose(); });
    for (const mt of m.mats) mt.dispose();
    this.list.splice(this.list.indexOf(m), 1);
  }

  /** ランダムな出現（16 の 3章、夜は 17 の 2章）。出したら true */
  trySpawn(world: World, px: number, pz: number, rand: Rand, night = false, lightAt: (x: number, y: number, z: number) => number = () => 0): boolean {
    if (++this.spawnTimer < M.spawnIntervalTicks) return false;
    this.spawnTimer = 0;
    const cap = night ? M.nightMaxHostile : M.maxHostile;
    const count = this.list.filter((m) => m.kind !== 'giant' && isMonster(m) && !ANIMAL_DEFS[m.kind]?.site).length;
    if (count >= cap || rand() >= (night ? M.nightSpawnChance : M.spawnChance)) return false;
    let kind: MobKind;
    if (night && !this.list.some((m) => m.kind === 'giant') && rand() < M.giantChance) kind = 'giant';
    else if (night && rand() < M.shadowShare) kind = 'shadow';
    else if (night && rand() < M.masakari.share) kind = 'masakari'; // 夜の森のマサカリ兵（55 章）
    else kind = pickMonster(rand); // ゾンビ・ボムキノコ と 本家の敵（69 章）
    const minD = kind === 'giant' ? M.giant.minDist : M.minDist;
    for (let attempt = 0; attempt < 8; attempt++) {
      const a = rand() * Math.PI * 2;
      const d = minD + rand() * (M.maxDist - minD);
      const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
      let y = world.surfaceY(x, z);
      if (y <= 0) continue; // まだ読み込んでいない所
      // 半分は地下（洞窟）の暗い空き地を探す（22 の 3章）。巨人とカゲノコは地上だけ
      if (kind === 'masakari' && world.gen.biomeAt(x, z, y) !== M.masakari.biome) continue;
      const dk = ANIMAL_DEFS[kind]?.dark;
      if (dk?.biome && world.gen.biomeAt(x, z, y) !== dk.biome) continue; // ヒカラビは砂漠、コオリホネは雪原（89 章）
      // シズミゾンビ：夜の海の底（水が2マス以上ある所）
      if (dk?.water) {
        if (!night) return false;
        let yy = SEA, found = -1;
        for (; yy > 1; yy--) { if (isSolid(world.get(x, yy, z))) { found = yy; break; } }
        if (found < 0 || !isLiquid(world.get(x, found + 1, z)) || !isLiquid(world.get(x, found + 2, z))) continue;
        this.add(kind, x + 0.5, found + 1, z + 0.5).armed = rand() < (ANIMAL_DEFS[kind].ranged?.chance ?? 0);
        return true;
      }
      // プルプル：沼の地上か、高さ40より下の「プルプルの場所」（10区画に1つ）だけ
      if (dk?.slime) {
        const swamp = world.gen.biomeAt(x, z, y) === 'swamp';
        if (!swamp) {
          if (!slimeChunk(x >> 4, z >> 4)) continue;
          let yy = Math.min(y - 3, M.vanilla.slimeMaxY), found = -1;
          for (let k = 0; k < 30 && yy > 1; k++, yy--) if (isSolid(world.get(x, yy, z)) && world.get(x, yy + 1, z) === 0 && world.get(x, yy + 2, z) === 0 && world.get(x, yy + 3, z) === 0) { found = yy; break; }
          if (found < 0) continue;
          y = found;
          if (lightAt(x, y + 1, z) > M.maxSpawnLight) continue;
          this.add(slimeSize(rand), x + 0.5, y + 1, z + 0.5);
          return true;
        }
        if (!night) continue;
        if (!isSolid(world.get(x, y + 1, z)) && !isLiquid(world.get(x, y + 1, z))) { this.add(slimeSize(rand), x + 0.5, y + 1, z + 0.5); return true; }
        continue;
      }
      if (kind !== 'giant' && kind !== 'shadow' && kind !== 'masakari' && kind !== 'yozoraei' && rand() < M.caveShare) {
        let yy = 5 + Math.floor(rand() * Math.max(1, y - 8)), found = -1;
        for (let k = 0; k < 24 && yy > 1; k++, yy--) if (isSolid(world.get(x, yy, z)) && world.get(x, yy + 1, z) === 0 && world.get(x, yy + 2, z) === 0) { found = yy; break; }
        if (found < 0) continue;
        y = found;
      }
      if (isLiquid(world.get(x, y + 1, z)) || isSolid(world.get(x, y + 1, z)) || isSolid(world.get(x, y + 2, z))) continue;
      // 木の葉の上には出ない（40 の 3章。本家と同じ。木の上で倒すと落とし物が取りにくい）
      if (world.get(x, y, z) === LEAVES_ID) continue;
      // 明るい所には出ない（たいまつのそば・昼の地上）
      if (lightAt(x, y + 1, z) > M.maxSpawnLight) continue;
      if (kind === 'giant' && this.collides(world, kind, x + 0.5, y + 1, z + 0.5)) continue; // 巨人が入る広さが要る
      if (kind === 'shadow') {
        // 2〜3体の群れ
        const [lo, hi] = M.shadow.pack;
        const n = Math.min(cap - count, lo + Math.floor(rand() * (hi - lo + 1))); // 上限を超えない
        for (let i = 0; i < n; i++) {
          const ox = x + 0.5 + (rand() - 0.5) * 3, oz = z + 0.5 + (rand() - 0.5) * 3;
          const oy = world.surfaceY(Math.floor(ox), Math.floor(oz)) + 1;
          if (!this.collides(world, kind, ox, oy, oz)) this.add(kind, ox, oy, oz);
        }
        return true;
      }
      this.add(kind, x + 0.5, y + 1, z + 0.5);
      return true;
    }
    return false;
  }

  private animalTimer = 0;
  /** 動物の出現（21 の 2章）：昼、草の上、プレイヤーから 24〜44マス */
  trySpawnAnimal(world: World, px: number, pz: number, rand: Rand, night: boolean): boolean {
    if (++this.animalTimer < A.spawnIntervalTicks) return false;
    this.animalTimer = 0;
    if (night || this.list.filter((m) => isAnimal(m.kind)).length >= A.max || rand() >= A.spawnChance) return false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const a = rand() * Math.PI * 2, d = M.minDist + rand() * (M.maxDist - M.minDist);
      const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
      const y = world.surfaceY(x, z);
      if (y <= 0 || isSolid(world.get(x, y + 1, z)) || isLiquid(world.get(x, y + 1, z))) continue;
      const top = world.get(x, y, z);
      if (top !== GRASS_ID && top !== SAND_ID && top !== STONE_ID && top !== SNOWY_GRASS_ID) continue;
      // その場所の地形（草原・森・浜・山）に合う動物を、重みで選ぶ（29 の 2章）
      const biome = world.gen.biomeAt(x, z, y);
      const kind = pickAnimal(biome, top === GRASS_ID || top === SNOWY_GRASS_ID, rand);
      if (!kind) continue;
      const def = ANIMAL_DEFS[kind];
      const [g0, g1] = def ? def.group : [1, 2];
      const n = g0 + Math.floor(rand() * (g1 - g0 + 1));
      for (let i = 0; i < n && this.list.filter((m) => isAnimal(m.kind)).length < A.max; i++) {
        const ox = x + Math.round((rand() * 2 - 1) * A.groupRadius), oz = z + Math.round((rand() * 2 - 1) * A.groupRadius);
        const oy = world.surfaceY(ox, oz);
        if (oy <= 0 || isSolid(world.get(ox, oy + 1, oz)) || isLiquid(world.get(ox, oy + 1, oz))) continue;
        this.add(kind, ox + 0.5, oy + 1, oz + 0.5);
      }
      return true;
    }
    return false;
  }

  /** 毛を刈った見た目（35 の 3章）：体が少し小さく、地肌の色になる。false で元にもどす */
  setSheared(m: Mob, on: boolean) {
    m.sheared = on ? PE.regrowTicks : 0;
    const body = m.parts.body as THREE.Mesh;
    if (!(body instanceof THREE.Mesh)) return;
    const mat = body.material as THREE.MeshLambertMaterial & { userData: { wool?: number } };
    if (mat.userData.wool === undefined) mat.userData.wool = mat.color.getHex();
    mat.color.setHex(on ? 0xd8b8a0 : mat.userData.wool);
    body.scale.setScalar(on ? 0.82 : 1);
  }

  /** 遺跡の生き物を出す（31 の 6章）。kinds は遺跡の種類の生き物、spot は置ける場所を選ぶ関数 */
  spawnSite(siteKind: 'ruin' | 'city' | 'mine' | 'sea' | 'sky', site: { x: number; z: number }, spot: () => [number, number, number] | null, rand: Rand, hostileMax: number, animalMax: number, allowHostile = true) {
    const defs = Object.values(ANIMAL_DEFS).filter((d) => d.site === siteKind);
    const near = (k: string) => this.list.filter((m) => m.kind === k && Math.hypot(m.x - site.x, m.z - site.z) < 60).length;
    // NPC は1か所に1人
    for (const d of defs.filter((d) => d.npc)) {
      if (near(d.key)) continue;
      const p = spot();
      if (p) { const m = this.add(d.key, p[0], p[1], p[2]); m.home = { x: p[0], z: p[2] }; }
    }
    const hostiles = defs.filter((d) => d.hostile), calm = defs.filter((d) => !d.hostile && !d.npc);
    const count = (list: AnimalDef[]) => list.reduce((n, d) => n + near(d.key), 0);
    for (const [list, max] of [[allowHostile ? hostiles : [], hostileMax], [calm, animalMax]] as const) {
      if (!list.length || count(list) >= max) continue;
      const total = list.reduce((n, d) => n + d.weight, 0);
      let r = rand() * total, d = list[0];
      for (const x of list) { if ((r -= x.weight) < 0) { d = x; break; } }
      const n = d.group[0] + Math.floor(rand() * (d.group[1] - d.group[0] + 1));
      const p = spot();
      if (!p) continue;
      for (let i = 0; i < n && count(list) < max; i++) this.add(d.key, p[0] + (rand() - 0.5) * 0.6, p[1], p[2] + (rand() - 0.5) * 0.6);
    }
  }

  /** 攻撃を受ける。倒れたら true */
  /** 燃える・こおる・おそい（53 章）。燃えて倒れたら true */
  statusTick(m: Mob, world: World): boolean {
    const E = B.element;
    if (m.freeze && m.freeze > 0) { m.freeze--; m.cooldown = Math.max(m.cooldown, 2); m.vx *= 0.5; m.vz *= 0.5; } // こおっている間は攻撃もできない
    if (m.slow && m.slow > 0) m.slow--;
    if (m.burn && m.burn > 0) {
      if (isLiquid(world.get(Math.floor(m.x), Math.floor(m.y + 0.4), Math.floor(m.z)))) { m.burn = 0; return false; } // 水で消える
      m.burn--;
      if (m.burn % E.burnEveryTicks === 0 && m.hp > 0 && !ANIMAL_DEFS[m.kind]?.npc) {
        m.hp -= E.burnDamage;
        if (m.hp <= 0) return true;
      }
    }
    return false;
  }

  /** 属性を付ける。長い方を残す */
  addStatus(m: Mob, kind: 'burn' | 'freeze' | 'slow', ticks: number) {
    if (m.kind === 'tomaragon' || m.kind === 'kurotatsu' || m.kind === 'leviathan' || ANIMAL_DEFS[m.kind]?.npc) return; // ボスと住人には効かない
    if (kind === 'freeze' && m.kind === 'giant') ticks = Math.round(ticks * B.element.giantFreezeMul);
    m[kind] = Math.max(m[kind] ?? 0, ticks);
  }

  hurt(m: Mob, dmg: number, fromX: number, fromZ: number, knock: number): boolean {
    if (m.invuln > 0 || m.hp <= 0) return false;
    if (ANIMAL_DEFS[m.kind]?.npc) return false; // NPC は攻撃されない（31 の 5章）
    if (m.ridden) return false; // 乗っている動物はプレイヤーの攻撃が当たらない（35 章）
    m.hp -= dmg;
    m.invuln = M.invulnTicks;
    if (m.kind === 'giant') knock *= M.giant.knockbackTaken; // 巨人は吹き飛ばされにくい
    if (knock > 0) {
      const dx = m.x - fromX, dz = m.z - fromZ;
      const l = Math.hypot(dx, dz) || 1;
      m.vx += (dx / l) * knock;
      m.vz += (dz / l) * knock;
      m.vy = Math.max(m.vy, m.kind === 'giant' ? 0 : 4);
      m.onGround = false;
    }
    if (m.kind === 'bomb_mushroom') m.swell = Math.max(0, m.swell - 10);
    if (ANIMAL_DEFS[m.kind]?.blink && m.hp > 0 && Math.random() < 0.5) m.blinkNext = true; // ノッポカゲ：叩かれると ときどきワープ（69 章）
    const nd = m.tamed ? undefined : ANIMAL_DEFS[m.kind]?.neutral;
    if (m.tamed) { /* なついた動物は怒らない・逃げない */ }
    else if (nd) {
      // 中立の動物：叩かれると怒って反撃する。群れの仲間も一緒に怒る（29 の 2章）
      m.angry = A.angryTicks; m.flee = 0;
      if (nd.pack) for (const o of this.list) if (o.kind === m.kind && Math.hypot(o.x - m.x, o.z - m.z) < A.packRadius) o.angry = A.angryTicks;
    } else if (isAnimal(m.kind) && !m.tamed) m.flee = A.fleeTicks;
    return m.hp <= 0;
  }

  /** 1ティック分の動き（16 の 4章） */
  /** むずかしい（67 章）：ホネユミが速く撃つ */
  hard = false;
  /** プレイヤーが金の防具を着ている（イノシシ兵。75 章） */
  playerGold = false;
  /** 透明のくすり（76 章）：敵は 2マスまで近づかないと気づかない */
  playerInvisible = false;
  private tickN = 0;
  /** ノッポカゲのワープ（69 章）：32マス以内の、上が3マスあいている地面へ。水と溶岩の上には出ない */
  teleport(m: Mob, world: World, rand: Rand): boolean {
    for (let i = 0; i < 16; i++) {
      const x = Math.floor(m.x + (rand() - 0.5) * 64), z = Math.floor(m.z + (rand() - 0.5) * 64);
      let y = Math.floor(m.y + (rand() - 0.5) * 32);
      for (let k = 0; k < 24 && y > 1 && !isSolid(world.get(x, y, z)); k++) y--;
      if (!isSolid(world.get(x, y, z))) continue;
      if ([1, 2, 3].some((d) => world.get(x, y + d, z) !== 0)) continue;
      m.x = m.px = x + 0.5; m.y = m.py = y + 1; m.z = m.pz = z + 0.5; m.vx = m.vy = m.vz = 0; m.fallDist = 0;
      return true;
    }
    return false;
  }

  tick(world: World, px: number, py: number, pz: number, rand: Rand, ev: MobEvents, night = false) {
    const dt = 1 / B.ticksPerSecond;
    this.tickN++;
    for (const m of [...this.list]) {
      m.px = m.x; m.py = m.y; m.pz = m.z;
      const S = stat(m.kind) as { speed: number; sight?: number };
      const dx = px - m.x, dz = pz - m.z;
      const dist = Math.hypot(dx, dz);
      const dist3 = Math.hypot(dx, py - m.y, dz);
      if (m.kind === 'tomaragon' || m.kind === 'kurotatsu') { if (m.invuln > 0) m.invuln--; this.tickDragon(m, world, px, py, pz, rand, ev); continue; }
      if (m.kind === 'leviathan') { if (m.invuln > 0) m.invuln--; this.tickLeviathan(m, world, px, py, pz, ev); continue; }
      // 乗られている動物は、自分では動かない（位置はゲーム側で合わせる。35 の 1章）
      if (m.ridden) { if (m.invuln > 0) m.invuln--; continue; }
      if (m.sheared && m.sheared > 0 && --m.sheared === 0) this.setSheared(m, false);
      if (dist > M.despawnDist && !m.tamed && !m.saddled && !m.name && !m.leash) { this.remove(m); continue; }
      // なついた動物（35 の 2章）：遠すぎたらそばへワープ
      if (m.tamed && dist > PE.follow.warp) { m.x = px + 1.5; m.z = pz + 1.5; m.y = py + 0.5; m.vx = m.vz = m.vy = 0; }
      // 夜明け：カゲノコは煙になって消える（17 の 2章）
      if (m.kind === 'shadow' && !night) { ev.vanish(m); this.remove(m); continue; }
      if (m.invuln > 0) m.invuln--;
      if (m.cooldown > 0) m.cooldown--;
      if (m.life !== undefined && --m.life <= 0) { ev.vanish(m); this.remove(m); continue; } // チビオニは しばらくで消える（89 章）
      if (m.curing !== undefined && --m.curing <= 0) { m.curing = undefined; ev.cured?.(m); continue; }
      if (m.attackAnim > 0) m.attackAnim--;
      if (this.statusTick(m, world)) { ev.killed(m); continue; }
      // コケドリは 5〜10分ごとに卵を産む（本家のニワトリと同じ。65 章）
      if (m.kind === 'chicken') {
        if (m.egg === undefined) m.egg = B.cake.eggMin + Math.floor(Math.random() * (B.cake.eggMax - B.cake.eggMin));
        if (--m.egg <= 0) { m.egg = B.cake.eggMin + Math.floor(Math.random() * (B.cake.eggMax - B.cake.eggMin)); ev.layEgg?.(m); }
      }

      let mx = 0, mz = 0;
      const animal = isAnimal(m.kind);
      if (m.flee > 0) m.flee--;
      if (m.angry > 0) m.angry--;
      const nd = ANIMAL_DEFS[m.kind]?.neutral;
      const hd = ANIMAL_DEFS[m.kind]?.hostile;
      const vd = ANIMAL_DEFS[m.kind];
      // ヤツアシは昼はおとなしい（叩くと怒る。69 章）
      const calm = (vd?.dayCalm && !night && m.angry <= 0) || (vd?.goldCalm && this.playerGold && m.angry <= 0);
      if (hd && !calm && dist < (this.playerInvisible ? 2 : hd.sight) && Math.abs(py - m.y) < (vd?.move === 'fly' ? 64 : 6)) m.angry = Math.max(m.angry, 10); // 遺跡の敵は見つけたら追う（31 章）
      // 昼の空の下で燃える（ホネユミ・シズミゾンビ・ヨゾラエイ。69 章）
      if (vd?.sunBurn && !night && world.surfaceY(Math.floor(m.x), Math.floor(m.z)) < m.y && !isLiquid(world.get(Math.floor(m.x), Math.floor(m.y + 0.5), Math.floor(m.z)))) m.burn = Math.max(m.burn ?? 0, 40);
      if (m.blinkNext) { m.blinkNext = false; this.teleport(m, world, rand); }
      // ノッポカゲは水に入ると いたがってワープする（69 章）
      if (vd?.blink && m.invuln === 0 && isLiquid(world.get(Math.floor(m.x), Math.floor(m.y + 0.5), Math.floor(m.z)))) {
        if (this.hurt(m, 1, m.x, m.z, 0)) { ev.killed(m); continue; }
        this.teleport(m, world, rand);
      }
      let chasing = (!animal && dist < (S.sight ?? 0)) || (m.angry > 0 && dist < 24);
      // なついた動物：ヤマイヌは近くの敵へ向かって攻撃、ほかはプレイヤーについてくる（35 の 2章）
      let petTarget: Mob | null = null;
      if (m.tamed || m.leash) {
        chasing = false;
        if (m.kind === 'yamainu') {
          let best = PE.wolfRange;
          for (const o of this.list) {
            if (o === m || o.tamed || o.ridden || ANIMAL_DEFS[o.kind]?.npc) continue;
            const hostile = !isAnimal(o.kind) || (ANIMAL_DEFS[o.kind]?.hostile && o.angry > 0);
            if (!hostile || o.kind === 'tomaragon' || o.kind === 'leviathan') continue;
            const d = Math.hypot(o.x - px, o.z - pz);
            if (d < best) { best = d; petTarget = o; }
          }
        }
      }
      // 守る生き物（テツノマモリ・ユキボウズ。89 章）：近くの敵へ向かう
      const gd = vd?.guard;
      if (gd && !petTarget) {
        let best = gd.range;
        for (const o of this.list) {
          if (o === m || ANIMAL_DEFS[o.kind]?.npc || ANIMAL_DEFS[o.kind]?.guard || o.tamed) continue;
          const hostile = !isAnimal(o.kind) ? o.kind !== 'pig' && o.kind !== 'chicken' && o.kind !== 'tomaragon' && o.kind !== 'leviathan' : !!ANIMAL_DEFS[o.kind]?.hostile;
          if (!hostile) continue;
          const d = Math.hypot(o.x - m.x, o.z - m.z);
          if (d < best && Math.abs(o.y - m.y) < 6) { best = d; petTarget = o; }
        }
        if (petTarget && gd.ranged) {
          const td = Math.hypot(petTarget.x - m.x, petTarget.z - m.z);
          m.yaw = Math.atan2(-(petTarget.x - m.x), -(petTarget.z - m.z));
          if (m.cooldown === 0) { m.cooldown = 20; m.attackAnim = 6; ev.bossHit(m, petTarget, gd.attack); ev.throwSnow?.(m, petTarget); }
          if (td < 5) petTarget = null;
        }
      }
      if (petTarget && gd && !gd.ranged) {
        const tx = petTarget.x - m.x, tz = petTarget.z - m.z, td = Math.hypot(tx, tz) || 1;
        mx = tx / td; mz = tz / td; m.yaw = Math.atan2(-mx, -mz);
        if (td < 2.2 && m.cooldown === 0) { m.cooldown = 25; m.attackAnim = 8; ev.bossHit(m, petTarget, this.easy ? gd.attack : gd.attack); }
      } else if (petTarget && gd) { /* 雪玉を投げている */ } else if (petTarget) {
        const tx = petTarget.x - m.x, tz = petTarget.z - m.z, td = Math.hypot(tx, tz) || 1;
        mx = tx / td; mz = tz / td; m.yaw = Math.atan2(-mx, -mz);
        if (td < 1.6 && m.cooldown === 0) { m.cooldown = 20; m.attackAnim = 6; ev.bossHit(m, petTarget, PE.wolfAttack); }
      } else if (m.tamed || m.leash) {
        if (dist > PE.follow.near) { mx = dx / (dist || 1) * (dist > PE.follow.far ? 1.4 : 1); mz = dz / (dist || 1) * (dist > PE.follow.far ? 1.4 : 1); m.yaw = Math.atan2(-mx, -mz); }
      } else if (chasing) { mx = dx / (dist || 1); mz = dz / (dist || 1); m.yaw = Math.atan2(-mx, -mz); }
      else {
        if (--m.wander.t <= 0) {
          const idle = rand() < 0.4;
          const a = rand() * Math.PI * 2;
          m.wander = { dx: idle ? 0 : Math.cos(a), dz: idle ? 0 : Math.sin(a), t: 40 + Math.floor(rand() * 60) };
        }
        mx = m.wander.dx * 0.5; mz = m.wander.dz * 0.5;
        // NPC：家のまわりだけを歩き、近くのプレイヤーには顔を向ける（31 の 5章）
        if (m.home) {
          const hx = m.home.x - m.x, hz = m.home.z - m.z, hdist = Math.hypot(hx, hz);
          if (hdist > B.sites.npcHome) { mx = hx / hdist * 0.5; mz = hz / hdist * 0.5; }
          if (dist < B.sites.npcFaceDist) { mx = mz = 0; m.yaw = Math.atan2(-dx, -dz); }
        }
        // 叩かれた動物は、プレイヤーから離れる向きに走って逃げる
        if (animal && m.flee > 0) { mx = -dx / (dist || 1) * 1.6; mz = -dz / (dist || 1) * 1.6; }
        if (mx || mz) m.yaw = Math.atan2(-mx, -mz);
      }

      if (m.kind === 'zombie' || m.kind === 'shadow') {
        const z = M[m.kind];
        if (chasing && dist < z.reach && Math.abs(py - m.y) < 1.6) {
          mx = mz = 0;
          if (m.cooldown === 0) { m.cooldown = z.cooldown; m.attackAnim = 6; ev.hitPlayer(m, z.attack); }
        }
      } else if (m.kind === 'giant') {
        // 振り下ろし：4マス以内で1秒の予告 → まわりをまとめて攻撃（17 の 4章）
        const G = M.giant;
        if (m.slam > 0) {
          mx = mz = 0;
          if (--m.slam === 0) { ev.slam(m); m.cooldown = G.slamCooldown; m.attackAnim = 8; }
        } else if (chasing && dist3 < G.slamRange && m.cooldown === 0) {
          m.slam = G.slamWindup;
          mx = mz = 0;
        }
      } else if (animal) {
        // 怒った中立の動物は、近づいて叩く（29 の 2章）
        // 離れて撃つ敵（69 章）：見える所まで近づき、keep より近ければ止まって撃つ
        const rg = vd?.ranged;
        if (rg && m.angry > 0 && (rg.kind !== 'trident' || m.armed) && dist3 < rg.range) {
          if (dist < rg.keep) mx = mz = 0;
          if (m.cooldown === 0) { m.cooldown = this.hard && rg.everyHard ? rg.everyHard : rg.every; m.attackAnim = 8; ev.shoot?.(m, rg.kind, rg.damage, rg.speed); }
        }
        // クスリマジョは体力が減ると回復の薬を飲む
        if (rg?.kind === 'potion' && m.hp < vd!.hp && this.tickN % B.potionFx.witchHealEvery === 0 && rand() < 0.5) m.hp = Math.min(vd!.hp, m.hp + B.potionFx.witchHeal);
        if (nd && !m.tamed && m.angry > 0 && dist < nd.reach && Math.abs(py - m.y) < 1.8 && !(rg && (rg.kind !== 'trident' || m.armed))) {
          mx = mz = 0;
          if (m.cooldown === 0) { m.cooldown = 20; m.attackAnim = 6; ev.hitPlayer(m, this.easy && ANIMAL_DEFS[m.kind]?.easy?.attack ? ANIMAL_DEFS[m.kind]!.easy!.attack! : nd.attack); }
        }
      } else {
        const b = M.bomb_mushroom;
        // 3マスまで近づくと膨らみ始め、7マスより離れるまで止まらない（13 の 5章）
        if (this.baby) m.swell = 0; // おちびは 自爆しない（98 章）
        else if (dist3 < b.swellDist || (m.swell > 0 && dist3 < b.cancelDist)) { m.swell++; mx = mz = 0; }
        else if (m.swell > 0) m.swell = Math.max(0, m.swell - 2);
        if (m.swell >= b.fuse) { ev.explode(m); this.remove(m); continue; }
      }

      const ad = ANIMAL_DEFS[m.kind];
      if (ad && (ad.move === 'swim' || ad.move === 'fly')) {
        if (this.tickMedium(m, ad, world, mx, mz, px, py, pz, dist3, rand, ev)) continue;
        m.walk += Math.hypot(m.x - m.px, m.z - m.pz);
        continue;
      }
      // 動き：地上はすぐ向きを変え、空中は少し流れる。攻撃で飛ばされている間は動かせない
      const inWater = isLiquid(world.get(Math.floor(m.x), Math.floor(m.y + 0.4), Math.floor(m.z)));
      const sp = (this.easy && ANIMAL_DEFS[m.kind]?.easy?.speed ? ANIMAL_DEFS[m.kind]!.easy!.speed! : S.speed) * (inWater ? 0.5 : 1) * statusSpeed(m);
      const k = m.invuln > 0 ? 0.05 : m.onGround || inWater ? 0.5 : 0.1;
      const [fx, fy, fz] = flowAt(world, Math.floor(m.x), Math.floor(m.y + 0.2), Math.floor(m.z));
      m.vx += (mx * sp + fx * B.water.currentSpeed - m.vx) * k;
      m.vz += (mz * sp + fz * B.water.currentSpeed - m.vz) * k;
      if (inWater) { m.vy = Math.min(2, m.vy + 30 * dt); if (fy < 0) m.vy = -B.water.fallingPush; }
      else m.vy = Math.max(-40, m.vy - B.player.gravity * dt);
      // ぴょんぴょん跳ねる動物（ウサギ役・カエル役）
      if (ANIMAL_DEFS[m.kind]?.move === 'hop' && m.onGround && (mx || mz)) m.vy = B.player.jumpVelocity * 0.75;
      // 1段の段差は飛び越える
      if (m.onGround && (mx || mz)) {
        const ax = m.x + mx * 0.5, az = m.z + mz * 0.5;
        if (this.collides(world, m.kind, ax, m.y + 0.01, az) && !this.collides(world, m.kind, ax, m.y + 1.01, az)) m.vy = B.player.jumpVelocity;
      }
      const nx = m.x + m.vx * dt;
      const nz0 = m.z + m.vz * dt;
      const blocked = this.collides(world, m.kind, nx, m.y, m.z) || this.collides(world, m.kind, m.x, m.y, nz0);
      // 巨人：前に壁があれば壊して進む（17 の 4章）
      if (m.kind === 'giant' && blocked && chasing && (mx || mz) && --m.smash <= 0) {
        m.smash = M.giant.smashTicks;
        const cells = this.frontCells(world, m, mx, mz);
        if (cells.length) ev.smash(m, cells);
      }
      // ヤツアシは壁をのぼる（69 章）
      if (blocked && ANIMAL_DEFS[m.kind]?.climb && (mx || mz)) m.vy = Math.max(m.vy, 2.5);
      if (!this.collides(world, m.kind, nx, m.y, m.z)) m.x = nx; else m.vx = 0;
      const nz = m.z + m.vz * dt;
      if (!this.collides(world, m.kind, m.x, m.y, nz)) m.z = nz; else m.vz = 0;
      const ny = m.y + m.vy * dt;
      if (inWater || m.vy >= 0 || m.leash) m.fallDist = 0;
      let landed = 0;
      if (!this.collides(world, m.kind, m.x, ny, m.z)) { if (ny < m.y) m.fallDist = (m.fallDist ?? 0) + (m.y - ny); m.y = ny; m.onGround = false; }
      else { if (m.vy < 0) { const b0 = m.y; m.onGround = true; m.y = Math.ceil(ny - 1e-6); while (this.collides(world, m.kind, m.x, m.y, m.z)) m.y += 0.05; landed = (m.fallDist ?? 0) + Math.max(0, b0 - m.y); m.fallDist = 0; } m.vy = 0; }
      // 高い所から落ちた敵はダメージ（97 章）。本家と同じく 3マスまでは平気
      if (landed > 0) {
        const fd = mobFallHurt(m.kind, landed);
        if (fd > 0 && this.hurt(m, fd, m.x, m.z, 0)) { ev.killed(m); continue; }
      }
      if (m.y < -10) { this.remove(m); continue; }
      // 溶岩に入るとやけど（51 の 4章）。0.5秒ごとに 4。岩の巨人は平気
      if (m.kind !== 'giant' && !ANIMAL_DEFS[m.kind]?.fireproof && m.invuln === 0 && isLava(world.get(Math.floor(m.x), Math.floor(m.y + 0.1), Math.floor(m.z)))) {
        if (this.hurt(m, B.lava.damage, m.x, m.z, 0)) { ev.killed(m); continue; }
      }
      // マグマブロックの上ではやけど（17 の 5章）。岩の巨人は平気
      if (m.onGround && m.kind !== 'giant' && m.invuln === 0) {
        const hot = block(world.get(Math.floor(m.x), Math.floor(m.y - 0.05), Math.floor(m.z)))?.hot;
        if (hot && this.hurt(m, hot, m.x, m.z, 0)) { ev.killed(m); continue; }
      }
      m.walk += Math.hypot(m.x - m.px, m.z - m.pz);
    }
  }

  /** 水の中を泳ぐ・空を飛ぶ生き物の動き（29 の 4章）。消えたら true */
  private tickMedium(m: Mob, ad: AnimalDef, world: World, mx: number, mz: number, px: number, py: number, pz: number, dist3: number, rand: Rand, ev: MobEvents): boolean {
    const dt = 1 / B.ticksPerSecond;
    const cell = world.get(Math.floor(m.x), Math.floor(m.y + 0.2), Math.floor(m.z));
    const water = isLiquid(cell);
    // 上下の行き先：ときどき選び直す
    if (m.wander.t % 37 === 0 || m.flee === A.fleeTicks - 1) (m as Mob & { ty?: number }).ty = rand();
    const tyr = (m as Mob & { ty?: number }).ty ?? 0.5;
    let vyT = 0;
    if (ad.move === 'swim') {
      if (water) {
        const floor = world.surfaceY(Math.floor(m.x), Math.floor(m.z)) + 1.2;
        const top = SEA - 0.6;
        const target = floor + (top - floor) * tyr;
        vyT = Math.max(-1.5, Math.min(1.5, (target - m.y) * 1.2));
        // プクフグ：近くに来るとトゲで刺す
        if (ad.sting && dist3 < 1.6 && m.cooldown === 0) { m.cooldown = 40; m.attackAnim = 6; ev.hitPlayer(m, ad.sting); }
      } else {
        // 水の外：ぴちぴち跳ねて、少しずつ弱る（ウパルパは平気）
        m.vy = Math.max(-20, m.vy - B.player.gravity * dt);
        if (m.onGround && rand() < 0.1) { m.vy = 4; m.vx = (rand() - 0.5) * 3; m.vz = (rand() - 0.5) * 3; }
        if (m.kind !== 'uparupa' && ++m.smash >= A.dryDamageTicks) { m.smash = 0; if (this.hurt(m, 1, m.x, m.z, 0)) { ev.killed(m); return true; } }
        mx = mz = 0;
      }
    } else {
      // 空：地面から 1〜5マスの高さをふわふわ飛ぶ（コウモリは洞窟の中も）
      const g = world.surfaceY(Math.floor(m.x), Math.floor(m.z));
      const target = (g < m.y ? Math.max(g, SEA) : m.y - 2) + 1.5 + tyr * 3.5;
      vyT = Math.max(-2, Math.min(2, (target - m.y) * 1.0));
      // ハチは怒っていれば刺しに来る（中立の攻撃は上の判定で済む）
    }
    // 怒っている（見つけた）ときは、上下もプレイヤーの高さへ向かう（34 の 4章）
    if (m.angry > 0 && (water || ad.move === 'fly')) vyT = Math.max(-3, Math.min(3, (py + 0.6 - m.y) * 1.5));
    const sp = ad.speed * (m.flee > 0 ? 1.6 : 1) * statusSpeed(m);
    if (water || ad.move === 'fly') {
      m.vx += (mx * sp - m.vx) * 0.15;
      m.vz += (mz * sp - m.vz) * 0.15;
      m.vy += (vyT - m.vy) * 0.2;
    }
    const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt, nz = m.z + m.vz * dt;
    // 泳ぐ生き物は水から出ない（水の外にいるときを除く）。ぶつかったら向きを変える
    const okCell = (x: number, y: number, z: number) => {
      if (this.collides(world, m.kind, x, y, z)) return false;
      if (ad.move === 'swim' && water) return isLiquid(world.get(Math.floor(x), Math.floor(y + 0.2), Math.floor(z)));
      return true;
    };
    if (okCell(nx, m.y, m.z)) m.x = nx; else { m.vx = 0; m.wander.t = 0; }
    if (okCell(m.x, m.y, nz)) m.z = nz; else { m.vz = 0; m.wander.t = 0; }
    if (okCell(m.x, ny, m.z)) { m.y = ny; m.onGround = false; } else { if (m.vy < 0) m.onGround = true; m.vy = 0; }
    if (mx || mz) m.yaw = Math.atan2(-m.vx, -m.vz);
    if (m.y < -10) { this.remove(m); return true; }
    return false;
  }

  /** 水と空の生き物を出す（29 の 4章）。medium＝'water' か 'air' */
  trySpawnCreature(world: World, px: number, py: number, pz: number, rand: Rand, night: boolean, medium: 'water' | 'air'): boolean {
    const cap = medium === 'water' ? A.waterMax : A.airMax;
    const mv = medium === 'water' ? 'swim' : 'fly';
    if (this.list.filter((m) => ANIMAL_DEFS[m.kind]?.move === mv).length >= cap) return false;
    for (let attempt = 0; attempt < 6; attempt++) {
      const a = rand() * Math.PI * 2, d = 12 + rand() * 28;
      const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
      const g = world.surfaceY(x, z);
      if (g <= 0) continue;
      let y: number, biome: string;
      if (medium === 'water') {
        if (!isLiquid(world.get(x, SEA, z)) || SEA - g < 2) continue;
        biome = animalBiome(world.gen.biomeAt(x, z, g));
        y = g + 1 + rand() * Math.max(0.5, SEA - g - 2);
      } else {
        // 夜はコウモリ（洞窟の中か外）、昼は森・草原の鳥や虫
        const cave = night || rand() < 0.3;
        if (cave) {
          let found = -1;
          for (let yy = Math.max(6, g - 4); yy > 5; yy -= 2) if (world.get(x, yy, z) === 0 && world.get(x, yy + 1, z) === 0 && yy < g - 3) { found = yy; break; }
          if (found < 0 && !night) continue;
          y = found > 0 ? found : g + 3;
          biome = 'cave';
        } else {
          if (isLiquid(world.get(x, g + 1, z))) continue;
          biome = animalBiome(world.gen.biomeAt(x, z, g));
          y = g + 2 + rand() * 3;
        }
      }
      const cands = (ANIMALS as AnimalDef[]).filter((x2) => x2.move === mv && x2.biomes.includes(biome) && (!x2.night || night || biome === 'cave'));
      const total = cands.reduce((n, c) => n + c.weight, 0);
      if (!total) continue;
      let r = rand() * total, def = cands[0];
      for (const c of cands) { if ((r -= c.weight) < 0) { def = c; break; } }
      const n = def.group[0] + Math.floor(rand() * (def.group[1] - def.group[0] + 1));
      for (let i = 0; i < n; i++) this.add(def.key, x + 0.5 + (rand() - 0.5) * 2, y, z + 0.5 + (rand() - 0.5) * 2);
      return true;
    }
    return false;
  }

  /** プレイヤーの近くに深い海があるか（リバイアサンが来られる所） */
  private deepSeaNear(world: World, px: number, pz: number, r: number): [number, number] | null {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, d = r * (0.5 + (i % 3) * 0.25);
      const x = Math.floor(px + Math.cos(a) * d), z = Math.floor(pz + Math.sin(a) * d);
      const fl = world.surfaceY(x, z);
      if (isLiquid(world.get(x, SEA, z)) && SEA - fl >= 4 && world.gen.biomeAt(x, z, fl) === 'ocean') return [x, z]; // 川ではなく海だけ
    }
    return null;
  }

  /** リバイアサンを出す（29 の 5章）。海の近くにいるとき、めったに出ない。1匹まで */
  trySpawnLeviathan(world: World, px: number, py: number, pz: number, rand: Rand, time: number): Mob | null {
    const L = B.leviathan;
    if (time < L.minTicks || this.list.some((m) => m.kind === 'leviathan') || rand() >= L.chance) return null;
    if (!this.deepSeaNear(world, px, pz, L.nearWater)) return null;
    return this.spawnLeviathan(world, px, pz);
  }

  spawnLeviathan(world: World, px: number, pz: number): Mob | null {
    const spot = this.deepSeaNear(world, px, pz, 30) ?? this.deepSeaNear(world, px, pz, 16);
    if (!spot) return null;
    const [x, z] = spot;
    const m = this.add('leviathan', x + 0.5, Math.max(world.surfaceY(x, z) + 1.5, SEA - 3), z + 0.5);
    m.levi = { mode: 'hunt', t: 0, away: 0, spout: B.leviathan.spoutGap, trail: [] };
    return m;
  }

  /** 怪獣大決戦（29 の 6章）：海の近くで、まれにトマラゴンとリバイアサンが同時に現れて戦う */
  trySpawnKaiju(world: World, px: number, py: number, pz: number, rand: Rand, time: number): boolean {
    if (time < B.dragon.minTicks || rand() >= B.kaiju.chance) return false;
    if (this.list.some((m) => m.kind === 'leviathan' || m.kind === 'tomaragon')) return false;
    if (!this.deepSeaNear(world, px, pz, B.leviathan.nearWater)) return false;
    const lv = this.spawnLeviathan(world, px, pz);
    if (!lv) return false;
    const dr = this.add('tomaragon', lv.x + 30, py + 30, lv.z);
    dr.dragon = { mode: 'orbit', t: 60, ang: 0, shots: 0, hidden: 0 };
    dr.rival = lv; lv.rival = dr;
    return true;
  }

  /** リバイアサンの動き：水の中だけを泳ぐ。水にいる人にはかみつき、岸の人には水しぶきを飛ばす。
   * 水から 10マス以上はなれて 10秒たつと、あきらめて深い海へ帰る */
  private tickLeviathan(m: Mob, world: World, px0: number, py0: number, pz0: number, ev: MobEvents) {
    const L = B.leviathan, dt = 1 / B.ticksPerSecond, st = m.levi!;
    const rv = m.rival && this.list.includes(m.rival) ? m.rival : undefined;
    const px = rv ? rv.x : px0, py = rv ? rv.y : py0, pz = rv ? rv.z : pz0;
    if (m.cooldown > 0) m.cooldown--;
    if (m.attackAnim > 0) m.attackAnim--;
    const dist = Math.hypot(px - m.x, pz - m.z);
    const targetInWater = !rv && isLiquid(world.get(Math.floor(px), Math.floor(py + 0.5), Math.floor(pz)));
    if (!rv && !targetInWater && dist > L.nearWater) st.away++; else st.away = Math.max(0, st.away - 2);
    if (st.away > L.loseTicks && st.mode !== 'leave') { st.mode = 'leave'; st.t = 100; }
    let tx = px, tz = pz;
    let ty = Math.min(SEA - 0.8, Math.max(py - 0.5, world.surfaceY(Math.floor(m.x), Math.floor(m.z)) + 1.2));
    if (st.mode === 'leave') {
      tx = m.x + (m.x - px0); tz = m.z + (m.z - pz0); ty = world.surfaceY(Math.floor(m.x), Math.floor(m.z)) + 1;
      if (--st.t <= 0) { ev.leviLeft(m); this.remove(m); return; }
    } else {
      // かみつき
      const d3 = Math.hypot(px - m.x, py + 0.8 - (m.y + 0.8), pz - m.z);
      if (d3 < L.biteReach + (rv ? 2.5 : 0) && m.cooldown === 0) {
        m.cooldown = 30; m.attackAnim = 8;
        if (rv) ev.bossHit(m, rv, B.kaiju.biteDamageToMob); else ev.hitPlayer(m, L.bite);
      }
      // 水しぶき（岸や空にいる相手へ）
      if (--st.spout <= 0 && dist < L.spoutRange && !targetInWater) {
        st.spout = L.spoutGap;
        const hy = m.y + 1.2, ax = px - m.x, ay = py + 1 - hy, az = pz - m.z, l = Math.hypot(ax, ay, az) || 1;
        ev.leviSpout(m, m.x, hy, m.z, ax / l, ay / l, az / l);
        m.attackAnim = 6;
        ty = SEA - 0.5; // 水面に顔を出す
      }
    }
    const ax = tx - m.x, ay = ty - m.y, az = tz - m.z, l = Math.hypot(ax, az) || 1;
    m.px = m.x; m.py = m.y; m.pz = m.z;
    const sp = st.mode === 'leave' ? L.speed * 1.2 : L.speed;
    m.vx += ((ax / l) * sp - m.vx) * 0.06;
    m.vz += ((az / l) * sp - m.vz) * 0.06;
    m.vy = Math.max(-3, Math.min(3, ay * 1.5));
    const water = (x: number, y: number, z: number) => isLiquid(world.get(Math.floor(x), Math.floor(y + 0.5), Math.floor(z)));
    const nx = m.x + m.vx * dt, nz = m.z + m.vz * dt, ny = m.y + m.vy * dt;
    if (water(nx, m.y, m.z)) m.x = nx; else m.vx *= -0.3;
    if (water(m.x, m.y, nz)) m.z = nz; else m.vz *= -0.3;
    if (water(m.x, ny, m.z)) m.y = ny;
    if (Math.hypot(m.vx, m.vz) > 0.3) m.yaw = Math.atan2(-m.vx, -m.vz);
    // 胴の節：頭の通った道をなぞる
    st.trail.unshift({ x: m.x, y: m.y, z: m.z });
    const need = 400;
    if (st.trail.length > need) st.trail.length = need;
    m.walk += Math.hypot(m.x - m.px, m.z - m.pz);
  }

  /** トマラゴンを出す（29 の 1章）。めったに出ない。1匹まで。昼も夜も、地上にいるときだけ */
  trySpawnDragon(world: World, px: number, py: number, pz: number, rand: Rand, time: number): boolean {
    const D = B.dragon;
    if (time < D.minTicks || this.list.some((m) => m.kind === 'tomaragon') || rand() >= D.chance) return false;
    if (world.surfaceY(Math.floor(px), Math.floor(pz)) > py + 1.5) return false; // 屋根の下や洞窟では来ない
    const a = rand() * Math.PI * 2;
    const m = this.add('tomaragon', px + Math.cos(a) * 60, py + 30, pz + Math.sin(a) * 60);
    m.dragon = { mode: 'orbit', t: 140, ang: a, shots: 0, hidden: 0 };
    return true;
  }

  /** トマラゴンの動き：プレイヤーのまわりを回る → 火の玉か急降下 → また回る。
   * 屋根の下や洞窟に10秒隠れるか、遠くまで逃げると、あきらめて飛び去る */
  private tickDragon(m: Mob, world: World, px0: number, py0: number, pz0: number, rand: Rand, ev: MobEvents) {
    const D = B.dragon, dt = 1 / B.ticksPerSecond, st = m.dragon!;
    // 怪獣大決戦：相手がいれば、プレイヤーではなく相手をねらう
    const rv = m.rival && this.list.includes(m.rival) ? m.rival : undefined;
    const px = rv ? rv.x : px0, py = rv ? rv.y : py0, pz = rv ? rv.z : pz0;
    const covered = !rv && world.surfaceY(Math.floor(px), Math.floor(pz)) > py + 1.5;
    st.hidden = covered ? st.hidden + 1 : Math.max(0, st.hidden - 2);
    const far = !rv && Math.hypot(px - m.x, pz - m.z) > D.leaveDist;
    if ((st.hidden > D.loseTicks || far) && st.mode !== 'leave' && m.kind !== 'kurotatsu') { st.mode = 'leave'; st.t = 120; } // ハテノリュウは にげない（77 章）
    let tx: number, ty: number, tz: number;
    if (m.cooldown > 0) m.cooldown--;
    if (m.attackAnim > 0) m.attackAnim--;
    st.t--;
    if (st.mode === 'leave') {
      tx = m.x + (m.x - px); ty = m.y + 40; tz = m.z + (m.z - pz);
      if (st.t <= 0) { ev.dragonLeft(m); this.remove(m); return; }
    } else if (st.mode === 'orbit') {
      st.ang += dt * 0.5;
      tx = px + Math.cos(st.ang) * D.orbitRadius; tz = pz + Math.sin(st.ang) * D.orbitRadius; ty = py + D.orbitHeight;
      if (st.t <= 0 && !covered) {
        if (rand() < 0.5) { st.mode = 'fire'; st.shots = D.fireballs; st.t = D.fireGap; } else { st.mode = 'dive'; st.t = 100; }
      }
    } else if (st.mode === 'fire') {
      st.ang += dt * 0.2;
      tx = px + Math.cos(st.ang) * D.orbitRadius; tz = pz + Math.sin(st.ang) * D.orbitRadius; ty = py + D.orbitHeight - 3;
      if (st.t <= 0) {
        // 口から、プレイヤーの方へ火の玉
        const hx = m.x - Math.sin(m.yaw) * 3, hz = m.z - Math.cos(m.yaw) * 3, hy = m.y + 1.9;
        const ax = px - hx, ay = py + (rv ? 0.8 : 1) - hy, az = pz - hz, l = Math.hypot(ax, ay, az) || 1;
        ev.dragonFire(m, hx, hy, hz, ax / l, ay / l, az / l);
        m.attackAnim = 6;
        st.shots--; st.t = D.fireGap;
        if (st.shots <= 0) { st.mode = 'orbit'; st.t = D.orbitTicks[0] + Math.floor(rand() * (D.orbitTicks[1] - D.orbitTicks[0])); }
      }
    } else {
      // 急降下してかみつく
      tx = px; ty = py + 0.5; tz = pz;
      const d = Math.hypot(px - m.x, py + 0.8 - (m.y + 1), pz - m.z);
      if (d < D.biteReach + (rv ? 2 : 0) && m.cooldown === 0) { if (rv) ev.bossHit(m, rv, B.kaiju.biteDamageToMob); else ev.hitPlayer(m, D.bite); m.cooldown = 30; m.attackAnim = 8; st.t = 0; }
      if (st.t <= 0 || covered) { st.mode = 'orbit'; st.t = D.orbitTicks[0] + Math.floor(rand() * (D.orbitTicks[1] - D.orbitTicks[0])); }
    }
    // 目標へ向かって飛ぶ（地面には潜らない）
    const ax = tx - m.x, ay = ty - m.y, az = tz - m.z, l = Math.hypot(ax, ay, az) || 1;
    const sp = st.mode === 'dive' ? D.speed * 1.4 : D.speed;
    m.px = m.x; m.py = m.y; m.pz = m.z;
    m.vx += ((ax / l) * sp - m.vx) * 0.08;
    m.vy += ((ay / l) * sp - m.vy) * 0.08;
    m.vz += ((az / l) * sp - m.vz) * 0.08;
    m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
    const ground = Math.max(world.surfaceY(Math.floor(m.x), Math.floor(m.z)), m.kind === 'kurotatsu' ? 0 : SEA) + 1.5;
    if (m.y < ground) { m.y = ground; m.vy = Math.max(0, m.vy); }
    if (Math.hypot(m.vx, m.vz) > 0.5) m.yaw = Math.atan2(-m.vx, -m.vz);
  }

  /** 巨人の体の少し前にある、壊せるブロック（石より柔らかい物） */
  private frontCells(world: World, m: Mob, mx: number, mz: number): [number, number, number][] {
    const { w, h } = this.size(m.kind);
    const hw = w / 2;
    const fx = m.x + Math.sign(mx) * 0.6, fz = m.z + Math.sign(mz) * 0.6;
    const out: [number, number, number][] = [];
    for (let by = Math.floor(m.y + 0.5); by <= Math.floor(m.y + h - 0.01); by++)
      for (let bz = Math.floor(fz - hw); bz <= Math.floor(fz + hw - 0.01); bz++)
        for (let bx = Math.floor(fx - hw); bx <= Math.floor(fx + hw - 0.01); bx++) {
          const d = block(world.get(bx, by, bz));
          if (!d || !d.solid || d.hardness < 0 || d.hardness > M.giant.smashMaxHardness) continue;
          out.push([bx, by, bz]);
        }
    return out;
  }

  /** 画面上の線（目から伸ばした線）に当たる、いちばん近い敵 */
  pick(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number): { mob: Mob; dist: number } | null {
    let best: { mob: Mob; dist: number } | null = null;
    for (const m of this.list) {
      const { w, h } = this.size(m.kind);
      const hw = w / 2 + 0.25; // 指で狙いやすいように、見た目より大きめ（16 の 5章）
      const min = [m.x - hw, m.y - 0.1, m.z - hw], max = [m.x + hw, m.y + h + 0.2, m.z + hw];
      const o = [ox, oy, oz], d = [dx, dy, dz];
      let t0 = 0, t1 = maxDist;
      let ok = true;
      for (let i = 0; i < 3 && ok; i++) {
        if (Math.abs(d[i]) < 1e-9) { if (o[i] < min[i] || o[i] > max[i]) ok = false; continue; }
        let a = (min[i] - o[i]) / d[i], b = (max[i] - o[i]) / d[i];
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        if (t0 > t1) ok = false;
      }
      if (ok && (!best || t0 < best.dist)) best = { mob: m, dist: t0 };
    }
    return best;
  }

  /** 毎フレーム：位置をなめらかにつなぎ、手足を動かす */
  frame(alpha: number, time: number) {
    for (const m of this.list) {
      const x = m.px + (m.x - m.px) * alpha, y = m.py + (m.y - m.py) * alpha, z = m.pz + (m.z - m.pz) * alpha;
      m.root.position.set(x, y, z);
      m.root.rotation.y = m.yaw;
      // 足もとの丸い影（78 章）：地面にいた高さに置き、はなれるほど うすく小さく
      if (m.shadow) {
        if (m.onGround) m.groundY = m.y;
        const gy = m.groundY ?? y, up = Math.max(0, y - gy);
        m.shadow.visible = up < 6 && m.root.visible;
        const w = stat(m.kind).width * (1.25 - Math.min(0.6, up * 0.1));
        m.shadow.position.set(x, gy + 0.03, z);
        m.shadow.scale.set(w, w, 1);
      }
      if (m.nameSprite) m.nameSprite.position.set(x, y + stat(m.kind).height + 0.45, z);
      const sw = Math.sin(m.walk * 3) * 0.6;
      if (m.parts.wings) {
        // 竜の翼：ゆっくり大きく羽ばたく
        const f = Math.sin(time * 4) * 0.55;
        m.parts.legL.rotation.z = f; m.parts.legR.rotation.z = -f;
      } else {
        m.parts.legL.rotation.x = sw;
        m.parts.legR.rotation.x = -sw;
      }
      if (m.parts.legsA) for (const l of m.parts.legsA) l.rotation.x = sw;
      if (m.parts.legsB) for (const l of m.parts.legsB) l.rotation.x = -sw;
      if (m.parts.tail) m.parts.tail.rotation.y = Math.sin(time * 6 + m.walk) * 0.25;
      if (m.parts.segs && m.levi) {
        // 頭の通った道を、節の間かくごとにさかのぼって置く
        const tr = m.levi.trail, G = B.leviathan.segGap;
        let k = 0, acc = 0, prev = { x, y, z };
        m.parts.segs.forEach((sg, i) => {
          const want = G * (i + 1);
          while (k < tr.length - 1 && acc < want) { acc += Math.hypot(tr[k + 1].x - tr[k].x, tr[k + 1].z - tr[k].z, tr[k + 1].y - tr[k].y); k++; }
          const a = tr[k] ?? { x: x + Math.sin(m.yaw) * want, y, z: z + Math.cos(m.yaw) * want };
          sg.position.set(a.x, a.y + Math.sin(time * 3 + i * 0.8) * 0.15, a.z);
          const dx = prev.x - a.x, dz = prev.z - a.z;
          if (Math.hypot(dx, dz) > 0.01) sg.rotation.y = Math.atan2(-dx, -dz);
          prev = a;
        });
      }
      if (m.parts.wingList) m.parts.wingList.forEach((w, i) => { w.rotation.z = Math.sin(time * 18 + i * Math.PI) * 0.7 * (i % 2 ? -1 : 1); });
      if (m.parts.armL && m.parts.armR) {
        const rest = m.parts.armRest ?? 1.45;
        const hit = m.attackAnim > 0 ? Math.sin((m.attackAnim / 6) * Math.PI) * 0.6 : 0;
        // 巨人：予告の間は腕を高く振り上げる
        const raise = m.kind === 'giant' && m.slam > 0 ? Math.PI * 0.9 * (1 - m.slam / M.giant.slamWindup) : 0;
        m.parts.armL.rotation.x = rest + sw * 0.15 - hit + raise;
        m.parts.armR.rotation.x = rest - sw * 0.15 - hit + raise;
      }
      // ダメージを受けたら赤く光る
      const red = m.invuln > 0;
      const burning = (m.burn ?? 0) > 0 && Math.sin(time * 14) > -0.2, frozen = (m.freeze ?? 0) > 0, slowed = (m.slow ?? 0) > 0;
      for (const mt of m.mats) {
        if (red) mt.emissive.setHex(0x991111);
        else if (frozen) mt.emissive.setHex(0x3a6a9a);
        else if (burning) mt.emissive.setHex(0xa04010);
        else if (slowed) mt.emissive.setHex(0x1a3048);
        else if (m.parts.glow) mt.emissive.copy(mt.color).multiplyScalar(0.6);
        else mt.emissive.setHex(0x000000);
      }
      // ボムキノコ：膨らむほど大きく、白く点滅する
      if (m.kind === 'bomb_mushroom') {
        const s = m.swell / M.bomb_mushroom.fuse;
        m.root.scale.setScalar(1 + s * 0.3);
        if (s > 0 && Math.sin(time * (8 + s * 20)) > 0) for (const mt of m.mats) mt.emissive.setHex(0x777777);
      } else m.root.scale.setScalar(1);
    }
  }
}
