// ゲーム全体の進行。ゲームの時間（1秒20ティック）と描画（fps）は分けて動かす（04 の 2章）
import { behindThreat } from './entity/warn';
import * as THREE from 'three';
import { B, CHUNK, HEIGHT, SEA, TPS } from './core/balance';
import { WorldMap } from './gameplay/worldMap';
import { ladderPlacement } from './gameplay/ladder';
import { bridgeSpot } from './gameplay/bridge';
import type { Bgm } from './audio/bgm';
import { pickScene } from './audio/compose';
import { buildMapPalette, type RGB } from './render/mapColors';
import { disassemble, undoRecipeOf, undoYield } from './gameplay/crafting';
import { AIR, block, blockId, isLiquid, isPlant, isSolid, item , type ItemDef } from './core/registry';
import { rngFor, randInt } from './core/rng';
import { t } from './core/i18n';
import { roughLight } from './world/light';
import { QUALITY, QUALITY_NAME, clearAlive, lowerQuality, markAlive, setNextQuality } from './render/quality';
import { armoredDamage } from './gameplay/armor';
import { World } from './world/world';
import type { Chunk } from './world/chunk';
import { chunkKey } from './world/chunk';
import { hutOrigins } from './world/structures';
import { siteAround, siteChestTable, siteSpawnSpot, sitesNear, storyNear, towerNear, type Site } from './world/sites';
import NPCS from './data/npcs.json';
import { attackBonus, cookBonus, cookSpeed, craftSave, digMul, growMul, isCooked, migrateSkills, newSkills, skillLevel, tameBonus, type SkillKey, type SkillXp } from './gameplay/skills';
import { entry, entryForItem, firstSentence, learnLevel, QUIZ_ITEMS, quizById, isMadeQuiz } from './gameplay/learn';

export interface NpcDef { key: string; quiz?: boolean; lines: string[]; trades: { give: { item: string; count: number }[]; get: { item: string; count: number } }[] }
import { Renderer } from './render/renderer';
import { Effects } from './render/effects';
import { Player } from './entity/player';
import { Entities, type PrimedBomb } from './entity/entities';
import { TouchInput } from './input/touch';
import { nextBaseNum, spawnAfterRemove } from './gameplay/bases';
import { babyDigStep, canHarvest, progressPerTick } from './gameplay/breaking';
import { addItem, countOf, empty, isEmpty, newStack, removeItem, type ItemExtra } from './gameplay/inventory';
import { burnTime, craft, furnaceTick, levelOk, newFurnace, smeltOf, unlockedAt, type Furnace, type Recipe } from './gameplay/crafting';
import { allItems } from './core/registry';
import { computeExplosion } from './gameplay/explosion';
import { anvilCombine, anvilRepair, grindCombine, grindXp, maxDur, rankSum, repairMaterial } from './gameplay/anvil';
import { kidRules, mobDamage, starveFloor, type Difficulty } from './gameplay/difficulty';
import { XpOrbs } from './entity/xpOrbs';
import { Decor } from './render/decor';
import { BREW_TICKS, EFFECT_COLOR, EFFECT_NAME, Effects as PotionEffects, type Effect, FUEL_PER_POWDER, brew, potionKind } from './gameplay/potions';
export interface Brew { bottles: Slot[]; ing: Slot; fuel: number; t: number }
import { FV, Redstone, placeFacing, type Face, type RsHost } from './gameplay/redstone';
import type { Dim } from './world/world';
interface DimState { dim: Dim; world: World; water: WaterFlow; fluid: FluidSim; lava: LavaSim; rs: Redstone }
/** 保存のチャンクの名前の頭（地上は なし） */
const DIM_PREFIX: Record<Dim, string> = { over: '', nether: 'N|', end: 'E|', space: 'S|' };
/** 地図タイルの 保存キー */
const MAP_PREFIX = 'MAP|';
import { Vehicles, type Vehicle } from './entity/vehicles';
import { DIRV, exits, shapeFrom, type Dir, type RailShape } from './gameplay/rails';
import { planOf, structChestTable, structsNear } from './world/villages';
import { frameCells, nearestStronghold } from './world/stronghold';
import { riftCells, riftsNear } from './world/rifts';
import { pillars } from './world/end';
import { Achievements, type AchDef } from './gameplay/achievements';
import { EnemyShots, pickPotion, type Shot } from './entity/enemyShots';
import { WaterFlow } from './gameplay/water';
import { FluidSim } from './gameplay/fluid';
import { LavaSim, isLava, LAVA } from './gameplay/lava';
import { SignTexts } from './render/signs';
import { rollCatch, waitTicks } from './gameplay/fishing';
import { weaponInfo, rollDrop, takeAmmo, shieldBlocks, shieldWear } from './gameplay/weapon';
import { SOURCE as SOURCE_WATER } from './gameplay/fluid';
import { clockText, dayNumber, daylight, isNight, sunAngle, timeOfDay, twilight } from './gameplay/time';
import { Health, explosionDamage, fallDamage } from './gameplay/health';
import { Weather } from './gameplay/weather';
import { applyLayout } from './ui/layout';
import { ALTAR_OFFSET, CITIES, FUJI, cityNear } from './world/japan';
import { cityPlan, fujiPlan } from './world/villages';
import { noticeOpen, pushNotice } from './ui/notice';
import { showTalk, talkOpen } from './ui/talk';
import { steer, turnSpeed, upForHead } from './gameplay/spaceSteer';
import { aimDir, angleDiff, pickEnemy } from './gameplay/faceEnemy';
import { IDENTITY, anglesFor, frameOf, frameWorld, lookDir, nearestRock, surfaceDist, toLocal, toWorld, turnWith, upFor, type Frame, type Up } from './gameplay/spaceGravity';
import type { Rock } from './world/space';
import { markAllDirty } from './world/remesh';
import { bandOf, layerKey, sliceSample, underground } from './gameplay/mapLayers';
import { MOON, RINGS, RING_R, TREASURES, spaceSites, treasureAt } from './world/spaceSites';
import { OHACHI, STAMPS, STATIONS, isPostBox, stationNear } from './world/fuji';
import { canHoldFire, fireStep, isFlammable, nearFuel } from './gameplay/fire';
import { compostChance, beaconLevel, maceBonus, isGolemT, isWitherT } from './gameplay/extras';
import { rollLoot, type LootEntry } from './gameplay/loot';
import { ANIMAL_DEFS, Mobs, MOB_NAMES, isAnimal, isMonster, mobHeight, isAquatic, type Mob, type ShotKind } from './entity/mobs';
import { Arrows } from './entity/arrows';
import { levelOf, maxHpFor, spendLevels, xpForLevel } from './gameplay/level';
import { ENCHANT_DEFS, ROMAN, addRank, cost, digMultiplier, guardBonus, powerMultiplier, rankOf, sharpBonus, shouldWear, loyaltyRank, riptideRank, channelingRank, impalingRank, riptideDistance, type EnchantKey } from './gameplay/enchant';
import { decodeSlots, encodeFile, encodeSlots, type PlayerSave, type WorldInfo } from './save/saveData';
import { loadWorld, saveWorld } from './save/store';
import { Sfx } from './audio/sfx';
import { Hud, type Slot } from './ui/hud';
import type { TipCard } from './ui/hud';
import { loadSettings, saveSettings, type CharacterDef, type Settings } from './entity/character';
import { iconMainColor } from './ui/icons';
import { Ambient } from './render/ambient';
import { animateCharacter, buildCharacter, buildHeldItem, dressArmor, type CharacterParts } from './render/characterModel';
import { ViewModel } from './render/viewmodel';

const WATER = blockId('water');
const SAND = blockId('sand');
const GRAVEL = blockId('gravel');
const CHEST = blockId('chest');
const GRASS = blockId('grass');
const DIRT = blockId('dirt');
const FARMLAND = blockId('farmland');
const BED = blockId('straw_bed');
const TABLE = blockId('crafting_table');
const FURNACE = blockId('furnace');
const REPAIR = blockId('repair_table');
const ENHANCE = blockId('enhance_table');
const BARREL = blockId('barrel');
const ANVIL = blockId('anvil');
const GRIND = blockId('grindstone');

interface QueuedBlast { blocks: [number, number, number][]; power: number; cx: number; cy: number; cz: number; done: number; broken: { id: number; x: number; y: number; z: number }[] }

export class Game {
  world!: World;
  renderer: Renderer;
  effects: Effects;
  player = new Player();
  entities: Entities;
  input: TouchInput;
  sfx = new Sfx();
  /** BGM（38 の 7章）。main.ts から渡す */
  bgm: Bgm | null = null;
  hud: Hud;
  /** クリエイティブ（使い放題・ダメージなし）か（19 の 5章） */
  readonly creative: boolean;
  /** ホットバー9枠。空いている枠は key が ''（19 の 1章） */
  slots: Slot[];
  selected = 0;
  /** 持ち物27枠（サバイバル）。クリエイティブでは全部の物の一覧 */
  storage: Slot[];
  /** チェストの中身（"x,y,z" → 27枠）とかまど（19 の 3〜4章） */
  chests = new Map<string, Slot[]>();
  /** 看板の文字（61 章） */
  signs = new Map<string, string>();
  /** 額縁の中身（71 章）。"x,y,z" → アイテム */
  frames = new Map<string, string>();
  decor!: Decor;
  /** ボートとトロッコ（73 章） */
  vehicles!: Vehicles;
  vehicle: Vehicle | null = null;
  rs!: Redstone;
  /** 実績と記録（71 章） */
  ach = new Achievements();
  /** 植えたサトウキビ（いちばん下の場所 → 前に伸びた時間。65 章） */
  canes = new Map<string, number>();
  /** 釣りのうき（66 章） */
  private fish: { x: number; y: number; z: number; wait: number; bite: number; mesh: THREE.Mesh; line: THREE.Line } | null = null;
  signTexts!: SignTexts;
  furnaces = new Map<string, Furnace>();
  /** 経験値の合計（20 の 2章） */
  xp = 0;
  /** ハードコア（68 章）：命は1回きり。むずかしさは「むずかしい」から変えられない */
  hardcore = false;
  /** ハードコアで倒れたあと：見て回るだけ（何もさわれない・ダメージを受けない・敵に見つからない） */
  spectator = false;
  xpOrbs!: XpOrbs;
  /** 敵が撃つ物（69 章） */
  enemyShots!: EnemyShots;
  /** のろさの残りティック（69 章） */
  slowLeft = 0;
  /** くすりの効き目（76 章） */
  pfx = new PotionEffects();
  /** 醸造台（76 章） */
  brews = new Map<string, Brew>();
  /** 最後にねむってからのティック（ヨゾラエイ。69 章） */
  restTicks = 0;
  private lastWalk = { x: 0, z: 0 };
  private walkAcc = 0;
  /** 植えた作物（"x,y,z" → 植えた時間）。21 の 3章 */
  crops = new Map<string, number>();
  /** 燃えている火（87 章）：場所 → 年れい */
  fires = new Map<string, number>();
  /** 88〜90 章：コンポストの量・ビーコンの効き目・防具立ての中身・音ブロックの高さ・ジュークボックス・はけの回数・宝物庫を使った・試練のスポナー・襲撃 */
  private composts = new Map<string, number>();
  private beacons = new Map<string, number>();
  private stands = new Map<string, Slot[]>();
  private notes = new Map<string, number>();
  private juke: { key: string; disc: string } | null = null;
  private brushing = new Map<string, number>();
  private trials = new Map<string, { ready: number; mobs: Mob[]; wave: number }>();
  private raid: { x: number; z: number; wave: number; mobs: Mob[]; wait: number; total: number } | null = null;
  private zoom = false;
  /** 96 章：いま いる都市・ワープの まち時間・神器が そろった */
  private inCity = '';
  private onFuji = false;
  private tpHold = 0;
  private tpY = 0;
  /** ワープ先の 高さ（拠点へ 飛ぶとき。null なら 地面の 上） */
  private tpExactY: number | null = null;
  /** 雷の光の残り（87 章） */
  private boltLeft = 0;
  /** 天気（23 の 4章） */
  weather = new Weather(Math.random);
  /** 通算の時間（ティック）。17 の 1章 */
  time = 0;
  paused = false;
  tickCount = 0;
  private acc = 0;
  private last = performance.now();
  private raycaster = new THREE.Raycaster();
  private hold: { x: number; y: number; attackOnly?: boolean } | null = null;
  /** 敵を押さえた長押しで、指の先に敵がいないティック数（45 の 3章） */
  private holdNoMob = 0;
  private breaking: { x: number; y: number; z: number; progress: number } | null = null;
  private breakDelay = 0;
  private blasts: QueuedBlast[] = [];
  private fpsFrames = 0;
  private fpsTime = 0;
  fps = 0;
  private farSlow = 0;
  private ambient!: Ambient;
  private lastAmb = performance.now();
  private shadowSlow = 0;
  private lowFpsTime = 0;
  settings: Settings = loadSettings();
  avatar: CharacterParts;
  private avatarArmorKey = '';
  viewModel: ViewModel;
  private avatarHeld: THREE.Object3D | null = null;
  private avatarHeldKey: string | null | undefined = undefined;
  private walk = 0;
  private walkSpeed = 0;
  /** 腕振りの進み（0 は振っていない） */
  private swing = 0;
  private breakBtn = false;
  /** 中身を取り出した宝箱（試作版：チェストの画面ができるまでの仮） */
  private lootedChests = new Set<string>();
  /** 図鑑で見つけた物・正解したクイズ（32 章） */
  discovered = new Set<string>();
  /** 歩いた所の地図（38 の 1章） */
  map = new WorldMap();
  /** 地下・ネザーの 断面の 地図（109 章）。名前は layerKey（C○・N○） */
  readonly layerMaps = new Map<string, WorldMap>();
  /** その 層の 地図（地上は this.map） */
  mapFor(key: string): WorldMap {
    if (key === '') return this.map;
    let m = this.layerMaps.get(key);
    if (!m) { m = new WorldMap(); this.layerMaps.set(key, m); }
    return m;
  }
  /** 宇宙で 行った ことの ある 区画（"rx:rz"） */
  get spaceSeen(): string[] { return ((this.info as { spaceSeen?: string[] }).spaceSeen ??= []); }
  private mapPalette: Map<number, RGB> | null = null;
  quizSolved = new Set<string>();
  private tips: TipCard[] = [];
  /** 乗っている動物（35 の 1章）と、保存から戻すペット */
  riding: Mob | null = null;
  private pendingPets: { kind: string; saddled?: boolean; tamed?: boolean }[] = [];
  /** いまいる遺跡（着いたときに1回だけ知らせる） */
  private lastSite = '';
  private drillTipAt = -999;
  private water!: WaterFlow;
  fluid!: FluidSim;
  lava!: LavaSim;
  /** 燃えている残りティック（51 の 4章） */
  fireTicks = 0;
  /** 次に武器を振れるまでのティック（52 の 1章） */
  attackCd = 0;
  /** 盾を構えている時間（ティック）。5 たつと防げる（54 章） */
  guardTicks = 0;
  /** 盾が使えない残りティック（斧で はじかれた。55 章） */
  shieldOff = 0;
  /** 盾の欄（本家の左手）。盾を持ってタップすると ここに入る */
  offhand: Slot = empty();
  health = new Health();
  mobs: Mobs;
  arrows: Arrows;
  /** 弓の次の矢までの待ち（ティック） */
  private bowCooldown = 0;
  /** やられた画面を出している */
  dead = false;
  private spawnPoint = { x: 0, y: 80, z: 0, yaw: 0 };

  readonly seed: string;
  /** 保存（04 の 5章） */
  private saving = false;
  private lastSaveTick = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    readonly info: WorldInfo,
    public character: CharacterDef,
    private saved: { player: PlayerSave | null; chunks: Map<string, Uint8Array> } | null = null,
  ) {
    this.seed = info.seed;
    this.creative = (info.mode ?? 'creative') === 'creative';
    this.hardcore = info.mode === 'hardcore';
    this.spectator = !!info.hardcoreOver;
    if (this.creative) {
      // 今までどおり：よく使う物はホットバーに、全部の物は「…」の一覧から取り出せる
      this.slots = (B.creativeHotbar as string[]).map((k) => newStack(k, Infinity));
      this.storage = allItems().filter((d) => !d.key.startsWith('flowing_') && d.key !== 'falling_water' && d.key !== 'water' && !/^(wheat|carrot|potato|beetroot)_\d$/.test(d.key) && !d.key.startsWith('door_')).map((d) => newStack(d.key, Infinity));
    } else {
      // サバイバル：何も持たずに始まる（本家と同じ）
      this.slots = Array.from({ length: 9 }, empty);
      this.storage = Array.from({ length: B.crafting.invSize - 9 }, empty);
    }
    for (const [k, v] of Object.entries(info.chests ?? {})) this.chests.set(k, decodeSlots(v));
    for (const [k, v] of Object.entries(info.signs ?? {})) this.signs.set(k, v);
    for (const [k, v] of Object.entries(info.frames ?? {})) this.frames.set(k, v);
    for (const [k, v] of Object.entries(info.brews ?? {})) this.brews.set(k, { bottles: decodeSlots(v.bottles), ing: decodeSlots([v.ing])[0], fuel: v.fuel, t: v.t });
    for (const [k, v] of Object.entries(info.canes ?? {})) this.canes.set(k, v);
    for (const [k, v] of Object.entries(info.crops ?? {})) this.crops.set(k, v);
    this.health.hunger = !this.creative;
    for (const [k, v] of Object.entries(info.furnaces ?? {})) this.furnaces.set(k, v as Furnace);
    this.savedAll = saved?.chunks ?? new Map();
    this.map = WorldMap.decode(info.map);
    // 地図の タイルは チャンクと いっしょの 箱に「MAP|」で 入っている（v0.81.1）。古い 保存は info.map
    for (const [k, v] of [...this.savedAll]) if (k.startsWith(MAP_PREFIX)) {
      // 「MAP|tx:tz」は 地上、「MAP|C3|tx:tz」は 地下の 断面など（109 章）
      const rest = k.slice(MAP_PREFIX.length), bar = rest.indexOf('|');
      if (v.length === 16 * 16 * 4) (bar < 0 ? this.map : this.mapFor(rest.slice(0, bar))).tiles.set(bar < 0 ? rest : rest.slice(bar + 1), v);
      this.savedAll.delete(k);
    }
    if (info.map && Object.keys(info.map).length) this.map.markAllDirty();
    this.useDim(this.makeDim('over'));
    for (const [k, v] of Object.entries(info.repeaters ?? {})) this.rs.delays.set(k, v);
    for (const k of info.lootedChests) this.lootedChests.add(k);
    for (const k of info.discovered ?? []) this.discovered.add(k);
    for (const k of info.quizSolved ?? []) this.quizSolved.add(k);
    this.pendingPets = [...(info.pets ?? [])];
    this.time = info.time ?? B.time.startTime;
    if (info.weather) this.weather = new Weather(Math.random, info.weather.raining, info.weather.left, info.weather.thunder);
    { const ex = info.extras; if (ex) { for (const [k, v] of Object.entries(ex.composts ?? {})) this.composts.set(k, v as number); for (const [k, v] of Object.entries(ex.beacons ?? {})) this.beacons.set(k, v as number); for (const [k, v] of Object.entries(ex.stands ?? {})) this.stands.set(k, v as Slot[]); for (const [k, v] of Object.entries(ex.notes ?? {})) this.notes.set(k, v as number); for (const [k, v] of Object.entries(ex.trials ?? {})) this.trials.set(k, { ready: v as number, mobs: [], wave: 0 }); } }
    this.renderer = new Renderer(canvas);
    this.effects = new Effects(this.renderer.scene, document.getElementById('flash')!);
    this.entities = new Entities(this.renderer);
    this.ambient = new Ambient(this.renderer.scene);
    this.mobs = new Mobs(this.renderer.scene);
    this.signTexts = new SignTexts(this.renderer.scene);
    for (const [k, v] of this.signs) { const [x, y, z] = k.split(',').map(Number); this.signTexts.set(x, y, z, this.world.get(x, y, z), v); }
    this.arrows = new Arrows(this.renderer.scene);
    this.decor = new Decor(this.renderer.scene, (k) => this.hud?.icon(k) ?? null);
    this.vehicles = new Vehicles(this.renderer.scene);
    for (const v of info.vehicles ?? []) this.vehicles.add(v.kind, v.x, v.y, v.z, v.yaw);
    this.avatar = buildCharacter(character);
    this.renderer.scene.add(this.avatar.root);
    this.viewModel = new ViewModel(this.renderer, character);
    this.hud = new Hud(this);
    this.xpOrbs = new XpOrbs(this.renderer.scene);
    this.enemyShots = new EnemyShots(this.renderer.scene);
    this.applyRules(); // 難しさ（67 章）
    this.loadDecor();
    this.input = new TouchInput(canvas, {
      tap: (x, y) => { if (this.settings.control === 'tap') this.use(x, y); },
      breakButton: (down) => {
        // 照準が敵に合っていれば、押している間ずっと攻撃する（16 の 5章。tick の中で判定）
        this.breakBtn = down;
        if (!down) { this.breaking = null; this.renderer.hideTarget(); }
      },
      placeButton: () => this.use(window.innerWidth / 2, window.innerHeight / 2),
      holdStart: (x, y, attackOnly) => { this.hold = { x, y, attackOnly: !!attackOnly }; this.holdNoMob = 0; },
      holdMove: (x, y) => { if (this.hold) { this.hold.x = x; this.hold.y = y; } },
      // 押した瞬間に指の下の敵を叩く（弓なら撃つ）。tap 方式のときだけ
      pressAttack: (x, y) => this.settings.control === 'tap' && !this.paused && !this.dead && (this.heldKey() === 'bow' || this.heldKey() === 'bone' ? false : this.tryAttack(x, y)),
      holdEnd: () => { this.hold = null; this.breaking = null; this.renderer.hideTarget(); },
      look: (dx, dy) => this.look(dx, dy),
      selectSlot: (i) => this.select(i),
      openInventory: () => this.hud.toggleInventory(),
      faceEnemy: () => this.faceEnemy(),
      pause: () => this.hud.togglePause(),
    });
    this.setControl(this.settings.control);
    window.addEventListener('resize', () => this.resize());
    this.resize();
    // 別アプリに切り替えたら一時停止（04 の 4章）
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.input.releaseAll(); if (!this.paused) this.hud.togglePause(); }
    });
  }

  resize() {
    applyLayout(); // 画面の大きさに合わせて ボタンを並べなおす（91 章）
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.resize(w, h);
    this.viewModel.resize(w / h);
  }

  /** 視点の切り替え（14 の 5章）。選んだ視点は保存する */
  toggleView() {
    this.settings.view = this.settings.view === 'first' ? 'third' : 'first';
    saveSettings(this.settings);
    this.hud.toast(this.settings.view === 'first' ? 'キャラ目線' : 'キャラが見える視点', 900);
  }

  /** 画面（持ち物・話す・地図など）を開いたら、長押し中の操作を止める。
   *  指をはなした時の知らせが開いた画面に取られて、長押しが続いたままになるのを防ぐ */
  cancelHold() {
    this.hold = null;
    this.breakBtn = false;
    this.breaking = null;
    this.renderer.hideTarget();
  }

  /** 操作方式の切り替え（14 の 7章） */
  setControl(mode: 'tap' | 'crosshair') {
    this.settings.control = mode;
    this.input.mode = mode;
    saveSettings(this.settings);
    this.hold = null;
    this.breakBtn = false;
    this.breaking = null;
    document.body.classList.toggle('crosshair', mode === 'crosshair');
    applyLayout();
  }

  /** 最初の読み込み：スポーン周りのチャンクを作る */
  async load(progress: (p: number) => void) {
    const R = Math.min(QUALITY.renderDistance, QUALITY.loadDistance ?? 99); // 最高画質は 近くだけ先に読み、遠くは 遊びながら（95 章）
    const [scx, scz] = this.world.gen.spawnChunk();
    // 続きから遊ぶときは、前回いた場所のまわりを読み込む
    const sp = this.saved?.player;
    const [ccx, ccz] = sp ? [Math.floor(sp.x / CHUNK), Math.floor(sp.z / CHUNK)] : [scx, scz];
    const list: [number, number][] = [];
    for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) list.push([ccx + dx, ccz + dz]);
    list.sort((a, b) => Math.hypot(a[0] - ccx, a[1] - ccz) - Math.hypot(b[0] - ccx, b[1] - ccz));
    for (let i = 0; i < list.length; i++) {
      this.world.ensureChunk(list[i][0], list[i][1]);
      if (i % 6 === 0) { progress(i / list.length * 0.6); await new Promise((r) => setTimeout(r)); }
    }
    // スポーン地点：小屋があれば入口の前、無ければ原点付近の地面の上（09 の 5章）
    const hut = hutOrigins.get(scx + ',' + scz);
    if (hut) { this.player.x = hut[0] + 3.5; this.player.z = hut[2] - 2.5; this.player.yaw = Math.PI; }
    else { this.player.x = scx * CHUNK + 8.5; this.player.z = scz * CHUNK + 8.5; }
    this.player.y = this.world.surfaceY(Math.floor(this.player.x), Math.floor(this.player.z)) + 1;
    this.player.pitch = -0.15;
    this.spawnPoint = { x: this.player.x, y: this.player.y, z: this.player.z, yaw: this.player.yaw };
    if (sp) { this.applyPlayer(sp); this.hud.renderHotbar(); this.hud.renderStatus(); }
    // ネザーで保存した時は ネザーから始める（75 章）
    if (sp?.dim === 'nether') {
      this.useDim(this.makeDim('nether'));
      this.renderer.setNether(true);
      for (const v of this.vehicles.list) v.mesh.visible = false;
      this.signTexts.setVisible(false); this.decor.setVisible(false);
      const pcx = Math.floor(this.player.x / CHUNK), pcz = Math.floor(this.player.z / CHUNK);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) this.world.ensureChunk(pcx + dx, pcz + dz);
    }
    this.updateCamera(0);
    let n = 0;
    while (this.renderer.updateChunks(this.world, 8) > 0) {
      n += 8;
      progress(0.6 + Math.min(0.4, (n / list.length) * 0.4));
      await new Promise((r) => setTimeout(r));
    }
    progress(1);
  }

  /** 持ち物の i 番目と、選んでいるホットバーの枠を入れ替える（17 の 7章）。耐久値はそのまま引き継ぐ */
  /** 今までに届いた一番高いレベル（27 の 1章。物作りの解放に使う） */
  bestLevel = 0;
  /** レベルの種類ごとの経験値（36 章） */
  skillXp: SkillXp = newSkills();

  /** 身に着けている防具（0頭 1胴 2脚 3足。23 の 3章） */
  armor: Slot[] = Array.from({ length: 4 }, empty);

  armorPoints(): number {
    return this.armor.reduce((n, s) => n + (isEmpty(s) ? 0 : (item(s.key)?.armor?.points ?? 0) + guardBonus(s)), 0);
  }

  /** 防具のかたさ（ダイヤ。70 章。本家と同じく 強い攻撃ほど効く） */
  armorToughness(): number {
    return this.armor.reduce((n, s) => n + (isEmpty(s) || s.broken ? 0 : item(s.key)?.armor?.toughness ?? 0), 0);
  }

  /** 着ている防具の攻撃の上乗せ（バトルアーマー。55 の 4章） */
  armorAttack(): number {
    return this.armor.reduce((n, s) => n + (isEmpty(s) || s.broken ? 0 : item(s.key)?.armor?.attackBonus ?? 0), 0);
  }
  /** 受けた攻撃をはね返す割合（リフレクトメイル。55 の 4章） */
  armorReflect(): number {
    return this.armor.reduce((n, s) => n + (isEmpty(s) || s.broken ? 0 : item(s.key)?.armor?.reflect ?? 0), 0);
  }

  /** 持ち物の i 番の防具を身に着ける（着けていた物と入れかえ） */
  equipArmor(slots: Slot[], i: number) {
    const a = item(slots[i].key)?.armor;
    if (!a) return;
    const cur = this.armor[a.slot];
    this.armor[a.slot] = slots[i];
    slots[i] = cur;
    this.achieve(this.ach.event('equip', this.armor[a.slot].key));
    this.sfx.place();
    this.hud.renderHotbar();
    this.hud.renderStatus();
  }

  /** 持ち物の i 番の盾を 盾の欄へ（入っていた物と入れかえ） */
  equipShield(slots: Slot[], i: number) {
    if (!item(slots[i].key)?.shield) return;
    const cur = this.offhand;
    this.offhand = slots[i];
    slots[i] = cur;
    this.sfx.place();
    this.hud.toast(t('shield.equip', { name: item(this.offhand.key)?.name ?? '' }), 1400);
    this.hud.renderHotbar();
    this.hud.renderStatus();
  }

  /** 盾を外して持ち物へ */
  unequipShield() {
    const s = this.offhand;
    if (isEmpty(s)) return;
    for (const arr of [this.slots, this.storage]) {
      const j = arr.findIndex(isEmpty);
      if (j >= 0) { arr[j] = s; this.offhand = empty(); this.hud.renderHotbar(); this.hud.renderStatus(); return; }
    }
    this.hud.toast(t('armor.full'), 1600);
  }

  /** 防具を外して持ち物へ（空きがなければ外さない） */
  unequipArmor(k: number) {
    const s = this.armor[k];
    if (isEmpty(s)) return;
    for (const arr of [this.slots, this.storage]) {
      const j = arr.findIndex(isEmpty);
      if (j >= 0) { arr[j] = s; this.armor[k] = empty(); this.hud.renderHotbar(); this.hud.renderStatus(); return; }
    }
    this.hud.toast(t('armor.full'), 1600);
  }

  swapStorage(i: number) {
    if (this.creative) {
      // クリエイティブ：一覧から取り出すだけ（一覧は減らない）
      this.slots[this.selected] = newStack(this.storage[i].key, Infinity);
    } else {
      const a = this.slots[this.selected];
      this.slots[this.selected] = this.storage[i];
      this.storage[i] = a;
    }
    this.hud.renderHotbar();
  }

  /** ドアの上下の相方（同じドアの、上か下のマス） */
  private doorPartner(x: number, y: number, z: number): number | null {
    const isDoor = (id: number) => !!block(id)?.door && !block(id)?.connect;
    if (isDoor(this.world.get(x, y + 1, z))) return y + 1;
    if (isDoor(this.world.get(x, y - 1, z))) return y - 1;
    return null;
  }
  private toggleDoor(x: number, y: number, z: number) {
    const d = block(this.world.get(x, y, z))!.door!;
    const to = blockId(d.toggle);
    // 柵の門・トラップドアは1マスだけ（59 章）。2マスのドアは上下いっしょに
    const py = block(this.world.get(x, y, z))!.connect ? null : this.doorPartner(x, y, z);
    if (!d.open && this.player.overlapsBlock(x, y, z)) return;
    this.world.set(x, y, z, to);
    if (py !== null) this.world.set(x, py, z, to);
    this.sfx.place();
  }
  private placeLadder(hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number }) {
    const spot = ladderPlacement((x, y, z) => isSolid(this.world.get(x, y, z)) && !block(this.world.get(x, y, z))?.door, hit, this.player.yaw);
    if (!spot) { this.hud.toast(t('ladder.wall'), 1800); return; }
    const cur = this.world.get(spot.x, spot.y, spot.z);
    if (!(cur === AIR || isLiquid(cur) || isPlant(cur))) return;
    this.world.set(spot.x, spot.y, spot.z, blockId(spot.key));
    this.sfx.place();
    this.useOne();
  }

  /** ハーフブロックと階段を置く（58 章。本家と同じ置き方）
   *  ハーフ：ブロックの下の面か、横の面の上半分に置くと「上のハーフ」。同じハーフに重ねると元のブロックになる
   *  階段：高い側が、プレイヤーの向いている方になる */
  private placeShaped(key: string, hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number; id: number; dist: number }) {
    const o = this.renderer.camera.position, d = this.raycaster.ray.direction;
    const fy = o.y + d.y * hit.dist - hit.y; // 当たった所の高さ（0〜1）
    const hitDef = block(hit.id);
    if (key.endsWith('_slab')) {
      const base = key.slice(0, -5);
      // 重ねる：下のハーフの上の面、上のハーフの下の面
      if (hitDef?.half === base && ((hitDef.shape === 'slab_bottom' && hit.ny === 1) || (hitDef.shape === 'slab_top' && hit.ny === -1))) {
        this.world.set(hit.x, hit.y, hit.z, blockId(base)); this.sfx.place(); this.useOne(); return;
      }
      const px = hit.x + hit.nx, py = hit.y + hit.ny, pz = hit.z + hit.nz;
      const cur = this.world.get(px, py, pz);
      const cd = block(cur);
      // となりのマスにハーフがあれば、それと合わせて元のブロックに
      if (cd?.half === base && (cd.shape === 'slab_bottom' || cd.shape === 'slab_top')) { this.world.set(px, py, pz, blockId(base)); this.sfx.place(); this.useOne(); return; }
      if (cur !== AIR && !isLiquid(cur) && !isPlant(cur)) return;
      const top = hit.ny === -1 || (hit.ny === 0 && fy > 0.5);
      const id = blockId(top ? `${key}_top` : key);
      if (this.player.overlapsBlock(px, py, pz)) return;
      this.world.set(px, py, pz, id); this.sfx.place(); this.useOne();
      return;
    }
    const px = hit.x + hit.nx, py = hit.y + hit.ny, pz = hit.z + hit.nz;
    const cur = this.world.get(px, py, pz);
    if (cur !== AIR && !isLiquid(cur) && !isPlant(cur)) return;
    if (this.player.overlapsBlock(px, py, pz)) return;
    const fx = -Math.sin(this.player.yaw), fz = -Math.cos(this.player.yaw);
    const dir = Math.abs(fz) >= Math.abs(fx) ? (fz < 0 ? '' : '_s') : (fx > 0 ? '_e' : '_w');
    this.world.set(px, py, pz, blockId(key + dir)); this.sfx.place(); this.useOne();
  }

  private placeLily(sx: number, sy: number) {
    const f = this.pickFluid(sx, sy);
    if (!f || f.id !== SOURCE_WATER || this.world.get(f.x, f.y + 1, f.z) !== AIR) { this.hud.toast(t('lily.water'), 1400); return; }
    this.world.set(f.x, f.y + 1, f.z, blockId('lily_pad')); this.sfx.place(); this.useOne();
  }

  private eatCake(x: number, y: number, z: number, bites: number) {
    const C = B.cake;
    if (this.creative || this.health.food >= 20) { this.hud.toast(t('food.full'), 1600); return; }
    this.health.eat(C.sliceHunger, C.sliceSat);
    const n = bites + 1;
    this.world.set(x, y, z, n >= C.slices ? AIR : blockId(`cake_${n}`));
    this.sfx.place();
    this.hud.toast(t('cake.ate', { left: C.slices - n }), 1200);
    this.hud.renderStatus();
  }

  private placeCane(hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number }) {
    const px = hit.x + hit.nx, py = hit.y + hit.ny, pz = hit.z + hit.nz;
    if (this.world.get(px, py, pz) !== AIR) return;
    const below = this.world.get(px, py - 1, pz);
    const onCane = !!block(below)?.cane;
    const ground = ['grass', 'dirt', 'sand', 'snowy_grass'].includes(block(below)?.key ?? '');
    const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => isLiquid(this.world.get(px + dx, py - 1, pz + dz)) || block(this.world.get(px + dx, py - 1, pz + dz))?.ice);
    if (!onCane && !(ground && wet)) { this.hud.toast(t('cane.water'), 1800); return; }
    this.world.set(px, py, pz, blockId('sugar_cane'));
    if (!onCane) this.canes.set(`${px},${py},${pz}`, this.time);
    this.sfx.place();
    this.useOne();
  }

  /** サトウキビが伸びる（65 章）：植えた物だけ、決まった時間ごとに1マス、3マスまで */
  private growCanes() {
    const C = B.cake;
    for (const [k, t0] of this.canes) {
      const [x, y, z] = k.split(',').map(Number);
      if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) continue;
      if (!block(this.world.get(x, y, z))?.cane) { this.canes.delete(k); continue; }
      if (this.time - t0 < C.caneGrowTicks) continue;
      let h = 1;
      while (h < C.caneMax && block(this.world.get(x, y + h, z))?.cane) h++;
      if (h < C.caneMax && this.world.get(x, y + h, z) === AIR) this.world.set(x, y + h, z, blockId('sugar_cane'));
      this.canes.set(k, this.time);
    }
  }

  /** 看板を置く（61 章）：文字がプレイヤーの方を向く。置いたら文字を書く画面を出す */
  private placeSign(hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number }) {
    const px = hit.x + hit.nx, py = hit.y + hit.ny, pz = hit.z + hit.nz;
    const cur = this.world.get(px, py, pz);
    if ((cur !== AIR && !isPlant(cur)) || !isSolid(this.world.get(px, py - 1, pz))) { this.hud.toast(t('sign.ground'), 1600); return; }
    const fx = -Math.sin(this.player.yaw), fz = -Math.cos(this.player.yaw);
    const face = Math.abs(fz) >= Math.abs(fx) ? (fz < 0 ? 's' : 'n') : (fx > 0 ? 'w' : 'e');
    this.world.set(px, py, pz, blockId(face === 's' ? 'sign' : `sign_${face}`));
    this.sfx.place();
    this.useOne();
    this.editSign(px, py, pz);
  }

  /** 看板の文字を書く画面を出す */
  private editSign(x: number, y: number, z: number) {
    const k = `${x},${y},${z}`;
    this.cancelHold();
    this.hud.signEd.open(this.signs.get(k) ?? '', (text) => {
      if (text === null || !block(this.world.get(x, y, z))?.sign) return;
      if (text) this.signs.set(k, text); else this.signs.delete(k);
      this.signTexts.set(x, y, z, this.world.get(x, y, z), text);
      if (text) this.secretWord(text, x, y, z);
    });
  }

  private placeDoor(x: number, y: number, z: number) {
    const free = (yy: number) => { const id = this.world.get(x, yy, z); return id === AIR || isLiquid(id) || isPlant(id); };
    if (!free(y) || !free(y + 1) || !isSolid(this.world.get(x, y - 1, z))) { this.hud.toast(t('door.space'), 1800); return; }
    if (this.player.overlapsBlock(x, y, z) || this.player.overlapsBlock(x, y + 1, z)) return;
    // 見ている向きに対して、正面を向くように置く
    const p = this.player;
    const alongZ = Math.abs(Math.cos(p.yaw)) > Math.abs(Math.sin(p.yaw));
    const id = blockId(alongZ ? 'door_x' : 'door_z');
    this.world.set(x, y, z, id);
    this.world.set(x, y + 1, z, id);
    this.sfx.place();
    this.useOne();
  }

  /** ベッドをタップ（22 の 4章） */
  private sleep(x: number, y: number, z: number) {
    // ネザーでは ベッドが爆発する（本家と同じ。75 章）
    if (this.dim !== 'over') { this.world.set(x, y, z, AIR); this.explodeAt(x + 0.5, y + 0.5, z + 0.5, 5, t('nether.bed'), true); return; }
    this.spawnPoint = { x: x + 0.5, y: y + 1, z: z + 0.5, yaw: this.player.yaw };
    const D = B.time.dayTicks;
    const tod = this.time % D;
    if (!isNight(this.time) && tod < B.time.duskStart) { this.hud.toast(t('bed.spawn'), 2200); return; }
    const near = this.mobs.list.some((m) => !isAnimal(m.kind) && Math.hypot(m.x - x, m.y - y, m.z - z) < B.light.bedMonsterRange);
    if (near) { this.hud.toast(t('bed.monsters'), 2200); return; }
    this.time = Math.ceil(this.time / D) * D; // 次の朝
    this.restTicks = 0; // ねむった（ヨゾラエイが来なくなる。69 章）
    this.achieve(this.ach.event('sleep'));
    this.weather.clear(Math.random);
    this.hud.toast(t('bed.morning'), 2200);
  }

  /** 選んでいるホットバーの物を1つ使う（クリエイティブは減らない） */
  private useOne() {
    if (this.infinite) return; // おちびも へらない（98 章）
    const sl = this.slots[this.selected];
    sl.count--;
    if (sl.count <= 0) this.slots[this.selected] = empty();
    this.hud.renderHotbar();
  }

  /** 食べる（21 の 1章）。タップで食べる（本家の「長押しで食べる」はスマホ向けに短くした） */
  eat(key: string) {
    const f = item(key)?.food;
    if (!f) return;
    if (this.creative || (this.health.food >= 20 && !f.always && !this.baby)) { this.hud.toast(t('food.full'), 1600); return; }
    this.health.eat(f.hunger + (isCooked(key) ? cookBonus(this.skillLv('cook')) : 0), f.saturation); // 料理レベル（36 の 1章）
    // 金のリンゴの効き目（43 の 2章）
    if (f.regen) this.health.addRegen(f.regen[0], f.regen[1]);
    if (f.absorb) this.health.addAbsorb(f.absorb[0], f.absorb[1]);
    if (f.poison) { this.health.poisonLeft = Math.max(this.health.poisonLeft, f.poison[1]); this.hud.toast(t('fx.poison'), 1600); }
    if (key === 'chorus_fruit') this.chorusWarp(); // コーラスフルーツ（77 章）：まわり 8マスの どこかへ ワープ
    this.useOne();
    this.sfx.place();
    this.hud.toast(`${item(key)!.name}を食べた`, 1000);
    this.achieve(this.ach.event('eat', key), this.ach.add('eaten'));
    this.hud.renderStatus();
  }

  /** 持ちきれない物を足元に落とす */
  dropNearPlayer(key: string, count: number) {
    const p = this.player;
    this.entities.dropItem(key, count, p.x, p.y + 1, p.z, 0.3);
  }

  /** 回復薬を飲む（43 の 3章）。すぐ体力が 4 もどり、ガラスびんが残る */
  drink(key: string) {
    const pt = item(key)?.potion;
    if (!pt) return;
    if (pt.kind) { this.usePotion(key, pt.kind, !!pt.splash); return; } // 76 章のくすり
    if (this.creative) return;
    if (this.health.hp >= this.health.maxHp) { this.hud.toast(t('potion.full'), 1400); return; }
    this.health.heal(pt.heal);
    this.useOne();
    if (pt.leaves) { const left = this.give(pt.leaves, 1); if (left > 0) this.entities.dropItem(pt.leaves, left, this.player.x, this.player.y + 1, this.player.z); }
    this.sfx.place();
    this.hud.toast(t('potion.drank', { name: item(key)!.name }), 1200);
    this.hud.renderStatus();
  }

  /** 作物が育つ（21 の 3章）。植えてからの時間で段階が決まる（場所ごとに少しずれる） */
  private growCrops() {
    const G = B.farm.growTicks / growMul(this.skillLv('life')); // 暮らしレベルで速く育つ（36 の 1章）
    for (const [k, planted] of this.crops) {
      const [x, y, z] = k.split(',').map(Number);
      const id = this.world.get(x, y, z);
      const cur = block(id)?.crop;
      if (cur === undefined) { if (this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) this.crops.delete(k); continue; }
      const jitter = ((x * 73856093) ^ (z * 19349663)) & 0xff;
      const stage = Math.min(7, Math.floor((this.time - planted + jitter) / G));
      if (stage > cur && this.world.get(x, y - 1, z) === FARMLAND) this.world.set(x, y, z, blockId(`${block(id)!.cropOf ?? 'wheat'}_${stage}`));
      // カボチャ・スイカのくき（87 章）：育ちきると、となりの土の上に実がなる
      const fr = block(this.world.get(x, y, z))?.fruit;
      if (fr && Math.random() < B.nature.fruitChance) {
        const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
        const g = block(this.world.get(x + dx, y - 1, z + dz))?.key;
        const hasFruit = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, az]) => block(this.world.get(x + ax, y, z + az))?.key === fr);
        if (!hasFruit && this.world.get(x + dx, y, z + dz) === AIR && (g === 'dirt' || g === 'grass' || g === 'farmland')) this.world.set(x + dx, y, z + dz, blockId(fr));
      }
    }
  }

  /** チェスト・かまどが壊れたら、中身を落とす */
  dropContainer(x: number, y: number, z: number) {
    const k = this.pk(x, y, z);
    const c = this.chests.get(k);
    if (c) { for (const s of c) if (!isEmpty(s)) this.entities.dropItem(s.key, s.count, x + 0.5, y + 0.5, z + 0.5, 1); this.chests.delete(k); }
    const fr = this.frames.get(k);
    if (fr) { this.entities.dropItem(fr, 1, x + 0.5, y + 0.5, z + 0.5, 0.3); this.frames.delete(k); }
    this.decor.remove(k);
    const f = this.furnaces.get(k);
    if (f) { for (const s of [f.input, f.fuel, f.output]) if (!isEmpty(s)) this.entities.dropItem(s.key, s.count, x + 0.5, y + 0.5, z + 0.5, 1); this.furnaces.delete(k); }
  }

  /** 小屋の宝箱か（試作版：生成した小屋の中のチェストだけに最初の中身を入れる） */
  private isHutChest(x: number, _y: number, z: number): boolean {
    for (const [hx, , hz] of hutOrigins.values()) if (x >= hx && x < hx + 7 && z >= hz && z < hz + 7) return true;
    return false;
  }

  /** 持ち物全体（ホットバー＋27枠）。中身のオブジェクトを直接書きかえて使う */
  allSlots(): Slot[] {
    return this.creative ? this.slots : [...this.slots, ...this.storage];
  }

  /** 物を拾う・受け取る。入りきらなかった数を返す（クリエイティブは何でも受け取る） */
  give(key: string, count: number, extra?: ItemExtra): number {
    if (this.creative) return 0;
    const left = addItem(this.allSlots(), key, count, extra);
    this.hud.renderHotbar();
    this.hud.inv.refresh();
    return left;
  }

  /** 物作り：1回作る（19 の 2章） */
  craftOnce(r: Recipe): boolean {
    if (!this.creative && !levelOk(r, this.recipeLevel(r))) return false;
    const left = craft(this.allSlots(), r);
    if (left < 0) return false;
    if (left > 0) { const p = this.player; this.entities.dropItem(r.result.item, left, p.x, p.y + 1, p.z, 0.3); }
    this.sfx.place();
    this.hud.renderHotbar();
    // 実験・化学反応（32 の 4章）：初めて作ったら説明を出す
    if (r.learn) this.discover('chem:' + r.learn, true);
    if (item(r.result.item)?.food) this.gainSkill('cook', B.skills.xp.cookCraft); else this.gainSkill('craft', B.skills.xp.craft);
    this.achieve(this.ach.event('craft', r.result.item), this.ach.add('crafted'));
    return true;
  }

  /** 強化する（27 の 2章）。all＝allSlots() の何番目か。成功したら true */
  enchantSlot(i: number, e: EnchantKey): boolean {
    const all = this.allSlots();
    const s = all[i];
    if (!s || isEmpty(s)) return false;
    const next = rankOf(s, e) + 1;
    const c = cost(next);
    const lv = levelOf(this.xp).level;
    if (!this.creative && (lv < c.levels || countOf(all, 'blue_crystal') < c.crystals)) { this.hud.toast(t('ench.need'), 1600); return false; }
    const r = addRank(s, e);
    if (r === null) { this.hud.toast(t('ench.max'), 1400); return false; }
    if (!this.creative) {
      removeItem(all, 'blue_crystal', c.crystals);
      this.xp = spendLevels(this.xp, c.levels);
    }
    const name = ENCHANT_DEFS.find((d) => d.key === e)!.name;
    this.hud.toast(t('ench.done', { item: item(s.key)?.name ?? s.key, name, rank: ROMAN[r] }), 1800);
    this.achieve(this.ach.event('enchant'));
    this.sfx.place();
    this.hud.renderHotbar();
    this.hud.renderStatus();
    return true;
  }

  /** チェストの中身（無ければ空で作る。19 の 3章） */
  chest(key: string, size: number = B.crafting.chestSize): Slot[] {
    let c = this.chests.get(key);
    if (!c) { c = Array.from({ length: size }, empty); this.chests.set(key, c); }
    return c;
  }

  furnace(key: string): Furnace {
    let f = this.furnaces.get(key);
    if (!f) { f = newFurnace(); this.furnaces.set(key, f); }
    return f;
  }

  /** 持ち物の i 番目をかまどへ入れる（焼ける物は上、燃料は下。19 の 4章） */
  furnaceInsert(key: string, i: number) {
    const all = this.allSlots();
    const s = all[i];
    if (isEmpty(s)) return;
    const f = this.furnace(key);
    const target = smeltOf(s.key) ? f.input : burnTime(s.key) ? f.fuel : null;
    if (!target) { this.hud.toast('焼けない物・燃えない物です', 1500); return; }
    if (!isEmpty(target) && target.key !== s.key) return;
    const room = 64 - (isEmpty(target) ? 0 : target.count);
    const k = Math.min(room, s.count);
    if (k <= 0) return;
    if (isEmpty(target)) { target.key = s.key; target.count = 0; }
    target.count += k;
    removeItem([s], s.key, k);
  }

  /** かまどの枠（input/fuel/output）の中身を持ち物に戻す */
  furnaceTake(key: string, which: 'input' | 'fuel' | 'output') {
    const f = this.furnace(key);
    const s = f[which];
    if (isEmpty(s)) return;
    const left = addItem(this.allSlots(), s.key, s.count);
    if (left > 0) s.count = left; else f[which] = empty();
    this.hud.renderHotbar();
  }

  /** 持ち物 ⇔ チェストのあいだで、枠の中身をまるごと動かす */
  moveStack(from: Slot[], i: number, to: Slot[]) {
    const s = from[i];
    if (isEmpty(s)) return;
    const left = addItem(to, s.key, s.count, s.dur !== undefined || s.ench ? { dur: s.dur, broken: s.broken, ench: s.ench } : undefined);
    if (left > 0) s.count = left; else from[i] = empty();
    this.hud.renderHotbar();
  }

  /** チェストへ入れる（70 章）：ラージチェストは 1つ目がいっぱいなら 2つ目へ */
  moveToChest(from: Slot[], i: number, key: string) {
    for (const k of key.split('|')) { if (isEmpty(from[i])) break; this.moveStack(from, i, this.chest(k)); }
  }

  /** となりのチェスト（ラージチェスト。70 章）。東西南北で最初に見つかった1つ */
  private chestPartner(x: number, y: number, z: number): string | null {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (this.world.get(x + dx, y, z + dz) === CHEST) return `${x + dx},${y},${z + dz}`;
    return null;
  }

  /** 金床・砥石でできること（70 章） */
  /** 金床を 開いた ときに 選ぶ 枠：手の 物が 直せる 物なら それ、ちがえば いちばん 傷んだ 着ている 防具 */
  anvilStart(): number {
    if (maxDur(this.slots[this.selected]?.key ?? '')) return this.selected;
    let best = -1, br = 1;
    this.armor.forEach((a, k) => { if (isEmpty(a) || a.dur === undefined) return; const r = a.dur / maxDur(a.key); if (r < br) { br = r; best = k; } });
    return best >= 0 ? 100 + best : this.selected;
  }
  /** 金床などで 選ぶ 枠。100 から 上は 着ている 防具（110 章） */
  pickSlot(i: number): Slot | undefined { return i >= 100 ? this.armor[i - 100] : this.allSlots()[i]; }
  anvilOptions(i: number, anvil: boolean): { label: string; cost: string; ok: boolean; why?: string; run: () => void }[] {
    const all = this.allSlots();
    const s = this.pickSlot(i)!;
    const out: { label: string; cost: string; ok: boolean; why?: string; run: () => void }[] = [];
    if (!s || isEmpty(s) || !maxDur(s.key)) return out;
    const lv = levelOf(this.xp).level;
    const name = item(s.key)?.name ?? s.key;
    const j = all.findIndex((o) => o !== s && !isEmpty(o) && o.key === s.key);
    const done = (msg: string) => { this.sfx.place(); this.hud.toast(msg, 1800); this.hud.renderHotbar(); this.achieve(this.ach.event('anvil')); };
    if (anvil) {
      if (j >= 0) {
        const c = anvilCombine(s, all[j])!;
        const tooMuch = c.levels >= B.anvil.tooExpensive;
        out.push({ label: t('anvil.combine', { name }), cost: tooMuch ? t('anvil.tooMuch') : t('anvil.cost', { lv: c.levels }), ok: !tooMuch && (this.creative || lv >= c.levels), why: tooMuch ? t('anvil.tooMuch') : undefined,
          run: () => { if (!this.creative) this.xp = spendLevels(this.xp, c.levels); Object.assign(s, c.result); if (!c.result.ench) delete s.ench; s.broken = false; all[j].count = 0; all[j].key = ''; done(t('anvil.done', { name })); } });
      }
      const mat = repairMaterial(s.key);
      if (mat) {
        const have = countOf(all, mat);
        const r = anvilRepair(s, have);
        const mn = item(mat)?.name ?? mat;
        out.push({ label: t('anvil.repair', { mat: mn }), cost: r ? t('anvil.costMat', { lv: r.levels, n: r.used, mat: mn }) : (s.dur ?? 0) >= maxDur(s.key) ? t('anvil.full') : t('anvil.noMat', { mat: mn }), ok: !!r && (this.creative || lv >= r.levels), why: r ? undefined : (s.dur ?? 0) >= maxDur(s.key) ? t('anvil.full') : t('anvil.noMat', { mat: mn }),
          run: () => { if (!r) return; if (!this.creative) { this.xp = spendLevels(this.xp, r.levels); removeItem(all, mat, r.used); } s.dur = r.dur; s.broken = false; done(t('anvil.done', { name })); } });
      }
    } else {
      if (j >= 0) {
        const c = grindCombine(s, all[j])!;
        out.push({ label: t('grind.combine', { name }), cost: t('grind.free'), ok: true, run: () => { Object.assign(s, c); delete s.ench; s.broken = false; all[j].count = 0; all[j].key = ''; done(t('anvil.done', { name })); } });
      }
      if (rankSum(s.ench)) {
        const xp = grindXp(s);
        out.push({ label: t('grind.strip'), cost: t('grind.xp', { n: xp }), ok: true, run: () => { delete s.ench; if (!this.creative) this.xpOrbs.spawn(this.player.x, this.player.y + 1, this.player.z, xp); done(t('grind.stripped', { name })); } });
      }
    }
    return out;
  }

  private applyPlayer(sp: PlayerSave) {
    const p = this.player;
    p.x = sp.x; p.y = sp.y; p.z = sp.z; p.yaw = sp.yaw; p.pitch = sp.pitch;
    this.spawnPoint = { ...sp.spawn };
    this.health.reset();
    if (sp.hp > 0) { this.health.hp = sp.hp; this.health.air = sp.air; } // やられたまま保存されていたら、体力満タンで戻す
    else { p.x = sp.spawn.x; p.y = sp.spawn.y; p.z = sp.spawn.z; p.yaw = sp.spawn.yaw; }
    const slots = decodeSlots(sp.slots);
    if (slots.length === this.slots.length) this.slots = slots;
    if (sp.storage && !this.creative) this.storage = decodeSlots(sp.storage);
    if (sp.armor) this.armor = decodeSlots(sp.armor);
    if (sp.offhand) this.offhand = decodeSlots([sp.offhand])[0] ?? empty();
    this.xp = sp.xp ?? 0;
    this.bestLevel = Math.max(sp.bestLevel ?? 0, levelOf(this.xp).level);
    this.restTicks = sp.rest ?? 0;
    this.ach.load(sp.ach, sp.stats);
    // 古い保存は、今までの経験値を工作へ引き継ぐ（36 の 3章）。工作が今まで解放していたレベルより下がらないように
    this.skillXp = migrateSkills(sp.skills, sp.xp ?? 0);
    if (skillLevel(this.skillXp.craft) < this.bestLevel) this.skillXp.craft = xpForLevel(this.bestLevel);
    this.health.maxHp = maxHpFor(this.bestLevel);
    if (sp.food !== undefined) { this.health.food = sp.food; this.health.saturation = sp.saturation ?? 0; }
    this.selected = Math.min(sp.selected, this.slots.length - 1);
  }

  private playerSave(): PlayerSave {
    const p = this.player;
    return {
      x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch,
      hp: this.health.hp, air: this.health.air,
      selected: this.selected, slots: encodeSlots(this.slots), picked: [], xp: this.xp, skills: { ...this.skillXp }, bestLevel: this.bestLevel, rest: this.restTicks, dim: this.dim, ach: [...this.ach.done], stats: { ...this.ach.stats }, food: this.health.food, saturation: this.health.saturation, storage: this.creative ? [] : encodeSlots(this.storage), armor: encodeSlots(this.armor), offhand: encodeSlots([this.offhand])[0],
      spawn: { ...this.spawnPoint },
    };
  }

  private lastInvSig = '';
  private invSig(): string { const f = (a: Slot[]) => a.map((x) => x.key ? x.key + '*' + x.count + (x.dur ?? '') : '').join(','); return f(this.slots) + '|' + f(this.storage) + '|' + f(this.armor) + '|' + f([this.offhand]); }

  // ===== 宇宙の 衛星の 重さ（106 章） =====
  /** rock：いま 引っぱられている 衛星。escaping：二段ジャンプで 飛び出した 衛星（はなれるまで 引っぱらない） */
  private sp: { rock: Rock | null; escaping: Rock | null; up: Up; frame: Frame; doubled: boolean; prevJump: boolean } = { rock: null, escaping: null, up: 'py', frame: IDENTITY, doubled: false, prevJump: false };
  private camFrameQ = new THREE.Quaternion();
  private frameQs = new Map<Frame, THREE.Quaternion>();
  private frameQ(m: Frame) {
    let q = this.frameQs.get(m);
    if (!q) { q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1)); this.frameQs.set(m, q); }
    return q;
  }
  /** 宇宙に 来た・島へ もどった ときに 向きを もとに もどす */
  private resetSpaceFrame() { this.setFrame('py'); this.sp.rock = null; this.sp.escaping = null; this.sp.doubled = false; }
  /** 体の「上」を かえる。見ている 向きは そのまま */
  private setFrame(u: Up) {
    const p = this.player, sp = this.sp;
    const oldUp = toWorld(sp.frame, 0, 1, 0), newUp = toWorld(frameOf(u), 0, 1, 0);
    // 見ている 向きと 速さも いっしょに 回す（かどを こえても 前は 前）
    const look = turnWith(oldUp, newUp, lookDir(sp.frame, p.yaw, p.pitch));
    [p.vx, p.vy, p.vz] = turnWith(oldUp, newUp, [p.vx, p.vy, p.vz]);
    sp.up = u; sp.frame = frameOf(u);
    const a = anglesFor(sp.frame, look); p.yaw = a.yaw; p.pitch = a.pitch;
    p.up = toWorld(sp.frame, 0, 1, 0);
  }
  private turnHeld = 0;
  /** 飛んでいる ときの 向きかえ（110 章）。上や下を 向きすぎたら 体の 上を 切りかえる。速さは そのまま */
  private flySteer(dYaw: number, dPitch: number) {
    const p = this.player, sp = this.sp;
    const r = steer(sp.frame, p.yaw, p.pitch, dYaw, dPitch);
    const u = upForHead(r.up, sp.up);
    if (u !== sp.up) {
      // 画面が ぱっと 回らないように、カメラの 回り方を 今の 見え方から つづける
      const before = new THREE.Quaternion().copy(this.camFrameQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ')));
      const ou = [...p.up] as [number, number, number];
      sp.up = u; sp.frame = frameOf(u); p.up = toWorld(sp.frame, 0, 1, 0);
      const a = anglesFor(sp.frame, r.look); p.yaw = a.yaw; p.pitch = a.pitch;
      this.camFrameQ.copy(before).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ')).invert());
      this.unstick(ou);
    } else { const a = anglesFor(sp.frame, r.look); p.yaw = a.yaw; p.pitch = a.pitch; }
  }
  /** まわりの 衛星（いまの 区画と となり） */
  private rocksNear(): Rock[] {
    const sg = this.world.space!, R = B.space.region, p = this.player;
    const out: Rock[] = [];
    for (let rx = Math.floor(p.x / R) - 1; rx <= Math.floor(p.x / R) + 1; rx++) for (let rz = Math.floor(p.z / R) - 1; rz <= Math.floor(p.z / R) + 1; rz++) out.push(...sg.rocksIn(rx, rz));
    return out;
  }
  /** 自分の 向きの 世界で いつもの 歩き方を 計算する */
  private moveInFrame(input: { forward: number; strafe: number; jump: boolean; sneak: boolean; sprint: boolean }, dt: number) {
    const p = this.player, m = this.sp.frame;
    if (m === IDENTITY) { p.update(this.world, input, dt); return; }
    const w = frameWorld((x, y, z) => this.world.get(x, y, z), m) as unknown as World;
    [p.x, p.y, p.z] = toLocal(m, p.x, p.y, p.z); [p.vx, p.vy, p.vz] = toLocal(m, p.vx, p.vy, p.vz);
    p.update(w, input, dt);
    [p.x, p.y, p.z] = toWorld(m, p.x, p.y, p.z); [p.vx, p.vy, p.vz] = toWorld(m, p.vx, p.vy, p.vz);
  }
  /** 体の 向きを かえた あと、かべに めりこんで いたら 上へ ずらす */
  private unstick(oldUp: [number, number, number]) {
    const p = this.player, m = this.sp.frame;
    const w = frameWorld((x, y, z) => this.world.get(x, y, z), m) as unknown as World;
    const hit = (x: number, y: number, z: number) => { const l = toLocal(m, x, y, z); return p.collides(w, l[0], l[1], l[2]); };
    if (!hit(p.x, p.y, p.z)) return;
    // いちばん 少し 動かすだけで めりこまない 向き（前の 上・今の 上）を さがす。かどで 遠くへ 飛ばされないように
    const nu = p.up, dirs = [oldUp, nu, [oldUp[0] + nu[0], oldUp[1] + nu[1], oldUp[2] + nu[2]].map((v) => v * Math.SQRT1_2)];
    for (let d = 0.05; d <= 2.5; d += 0.05) for (const v of dirs) {
      const x = p.x + v[0] * d, y = p.y + v[1] * d, z = p.z + v[2] * d;
      if (!hit(x, y, z)) { p.x = x; p.y = y; p.z = z; return; }
    }
  }
  /** 宇宙での 動き：衛星の 近くは 足が 衛星に 引っ付く。二段ジャンプで 飛び出す。外では ジャンプで 前へ・十字で 向き */
  private spaceMove(inp: { forward: number; strafe: number; jump: boolean; sneak: boolean; sprint: boolean }, dt: number) {
    const p = this.player, sp = this.sp, S = B.space;
    const rocks = this.rocksNear();
    const jumpEdge = inp.jump && !sp.prevJump; sp.prevJump = inp.jump;
    if (sp.escaping && surfaceDist(sp.escaping, p.x, p.y, p.z) > S.field + 2) sp.escaping = null;
    if (sp.rock && surfaceDist(sp.rock, p.x, p.y, p.z) > S.field + 3) sp.rock = null;
    if (!sp.rock) { const r = nearestRock(rocks, p.x, p.y, p.z, S.field, sp.escaping); if (r) { sp.rock = r; sp.doubled = false; this.hud.toast(t('space.landing'), 1400); } }
    if (sp.rock) {
      // 足を 衛星の 方へ：いちばん 近い 面に 合わせて 体の 向きを かえる
      const u = upFor(sp.rock, p.x + p.up[0] * 0.9, p.y + p.up[1] * 0.9, p.z + p.up[2] * 0.9, sp.up);
      if (u !== sp.up) { const ou = [...p.up] as [number, number, number]; this.setFrame(u); this.unstick(ou); }
      if (p.onGround) sp.doubled = false;
      else if (jumpEdge && !sp.doubled) {
        // 二段ジャンプ：衛星から 飛び出す
        const [vx, , vz] = toLocal(sp.frame, p.vx, p.vy, p.vz);
        [p.vx, p.vy, p.vz] = toWorld(sp.frame, vx, S.escapeSpeed, vz);
        sp.escaping = sp.rock; sp.rock = null; sp.doubled = true;
        this.sfx.xp(); this.hud.toast(t('space.escape'), 1600);
      }
    }
    if (sp.rock) {
      p.gravityMul = S.gravity;
      this.moveInFrame(inp, dt);
    } else {
      // 衛星の 外：重さ なし。十字で 向き、ジャンプで 見ている 方へ 進む
      p.gravityMul = 0;
      // 110 章：画面の 左右・上下 そのままに 回す。押しはじめは ゆっくり
      if (inp.strafe || inp.forward) this.turnHeld += dt; else this.turnHeld = 0;
      const rate = turnSpeed(this.turnHeld) * dt;
      if (inp.strafe || inp.forward) this.flySteer(-inp.strafe * rate, inp.forward * rate);
      if (inp.jump) {
        const d = lookDir(sp.frame, p.yaw, p.pitch);
        p.vx += d[0] * S.thrust * dt; p.vy += d[1] * S.thrust * dt; p.vz += d[2] * S.thrust * dt;
        const v = Math.hypot(p.vx, p.vy, p.vz); if (v > S.maxSpeed) { p.vx *= S.maxSpeed / v; p.vy *= S.maxSpeed / v; p.vz *= S.maxSpeed / v; }
      }
      const keep = { vx: p.vx, vy: p.vy, vz: p.vz };
      this.moveInFrame({ forward: 0, strafe: 0, jump: false, sneak: false, sprint: false }, dt);
      // 歩きの 計算は 空中で 横の 速さを へらすので、ぶつかって いない 向きは もとの 速さに もどして ゆっくり へらす
      const k = Math.max(0, 1 - S.freeDamp * dt);
      if (p.vx !== 0) p.vx = keep.vx * k; if (p.vy !== 0) p.vy = keep.vy * k; if (p.vz !== 0) p.vz = keep.vz * k;
    }
    p.fallDistance = 0; p.landedFall = 0; // 宇宙は 落ちても いたくない（82 章）
  }

  // ===== 宇宙の イベント（107 章） =====
  private get sv() { return (this.info.space ??= { found: [], given: [], rewarded: false }); }
  private ringNext = 0; private ringStart = 0; private ringPrev: [number, number, number] | null = null;
  private shower: { x: number; y: number; z: number; vx: number; vy: number; vz: number }[] = []; private showerLeft = 0;
  private spaceEvents() {
    const p = this.player, S = B.space;
    // 住む人：かぐや姫・月の うさぎ・宇宙飛行士
    if (this.tickCount % 40 === 0) for (const h of spaceSites().houses) {
      if (Math.hypot(p.x - h.x, p.y - h.y, p.z - h.z) > S.sites.residentDist || this.mobs.list.some((m) => m.kind === h.job && m.home && Math.hypot(m.home.x - h.x, m.home.z - h.z) < 1)) continue;
      if (!this.world.getChunk(Math.floor(h.x / CHUNK), Math.floor(h.z / CHUNK))) continue;
      const m = this.mobs.add(h.job, h.x, h.y, h.z); m.home = { x: h.x, z: h.z };
    }
    // 星の リング：順番に くぐる（1つめで スタート、さいごで ゴール）
    const c: [number, number, number] = [p.x + p.up[0] * 0.9, p.y + p.up[1] * 0.9, p.z + p.up[2] * 0.9];
    const prev = this.ringPrev; this.ringPrev = c;
    const g = RINGS[this.ringNext];
    if (prev && g && (prev[2] - g.z) * (c[2] - g.z) <= 0 && prev[2] !== c[2] && Math.hypot(c[0] - g.x, c[1] - g.y) <= RING_R) {
      if (this.ringNext === 0) { this.ringStart = this.tickCount; this.hud.toast(t('ring.start', { n: RINGS.length }), 1800); }
      this.ringNext++; this.sfx.xp();
      if (this.ringNext >= RINGS.length) {
        const sec = Math.round((this.tickCount - this.ringStart) / 2) / 10, sv = this.sv;
        const best = sv.ringBest === undefined || sec < sv.ringBest;
        if (best) sv.ringBest = sec;
        this.hud.toast(t(best ? 'ring.best' : 'ring.goal', { sec, best: sv.ringBest ?? sec }), 3600); this.sfx.bell();
        if (!sv.ringClear) { sv.ringClear = true; this.gift('star_shard', 5); this.achieve(this.ach.event('secret')); }
        this.ringNext = 0; void this.saveNow();
      } else if (this.ringNext > 1) this.hud.toast(t('ring.pass', { i: this.ringNext, n: RINGS.length }), 1000);
    }
    if (this.ringNext > 0 && this.tickCount - this.ringStart > 20 * 180) { this.ringNext = 0; this.hud.toast(t('ring.reset'), 2000); }
    // 次の リングに 金の 光（近い ときだけ）
    const nx = RINGS[this.ringNext];
    if (nx && this.tickCount % 10 === 0 && Math.hypot(nx.x - p.x, nx.y - p.y, nx.z - p.z) < 60) this.effects.poof(nx.x + 0.5, nx.y + 0.5, nx.z + 0.5, 0xffd25a);
    // 流れ星の 雨：ときどき 近くを 流れ星の 群れが 横切る。さわると 星のかけら
    const SH = S.shower;
    if (!this.showerLeft && this.tickCount % SH.every === 0 && Math.random() < SH.chance) this.startShower();
    if (this.showerLeft > 0) {
      this.showerLeft--;
      for (let i = this.shower.length - 1; i >= 0; i--) {
        const s = this.shower[i];
        s.x += s.vx / 20; s.y += s.vy / 20; s.z += s.vz / 20;
        if (this.tickCount % 2 === 0) this.effects.poof(s.x, s.y, s.z, i % 2 ? 0xfff0a0 : 0xa0d8ff);
        if (Math.hypot(s.x - c[0], s.y - c[1], s.z - c[2]) < SH.catch) { this.shower.splice(i, 1); this.gift('star_shard', 1); this.sfx.xp(); this.hud.toast(t('shower.got'), 1000); }
      }
      if (!this.showerLeft) this.shower = [];
    }
  }
  private startShower() {
    const p = this.player, SH = B.space.shower;
    const a = (this.tickCount * 0.618) % (Math.PI * 2), dx = Math.cos(a), dz = Math.sin(a);
    this.shower = Array.from({ length: SH.count }, (_, i) => ({ x: p.x - dx * SH.dist + (i % 4 - 1.5) * 3, y: p.y + 1 + (Math.floor(i / 4) - 0.5) * 3 + (i % 3) - 1, z: p.z - dz * SH.dist + ((i * 7) % 5 - 2) * 2, vx: dx * SH.speed, vy: 0, vz: dz * SH.speed }));
    this.showerLeft = SH.ticks;
    this.hud.toast(t('shower.start'), 2600);
  }
  private openTreasure(key: string) {
    const sv = this.sv;
    if (sv.found.includes(key)) { this.hud.toast(t('moon.empty'), 1600); return; }
    sv.found.push(key); this.gift(key, 1); this.sfx.bell();
    this.hud.toast(t('moon.found', { name: item(key)?.name ?? key, n: sv.found.length }), 3000);
    void this.saveNow();
  }
  /** 方角と きょり（月の都から） */
  private hintFor(key: string) {
    const tr = TREASURES.find((x) => x.key === key)!, p = this.player;
    return t('moon.hint', { name: item(key)?.name ?? key, dir: this.dirWord(tr.x - p.x, tr.z - p.z), m: Math.round(Math.hypot(tr.x - p.x, tr.z - p.z)) });
  }
  private kaguyaTalk() {
    const sv = this.sv, all = TREASURES.map((x) => x.key!);
    const lines = [t('moon.hello')];
    const btns: { label: string; act: () => void }[] = [];
    const have = all.filter((k) => !sv.given.includes(k) && this.hasItem(k));
    if (sv.rewarded) lines.push(t('moon.thanks'));
    else {
      lines.push(t('moon.ask'), t('moon.count', { n: sv.given.length }));
      for (const k of all) if (!sv.given.includes(k) && !this.hasItem(k)) lines.push(this.hintFor(k));
      if (have.length) btns.push({ label: t('moon.give', { n: have.length }), act: () => {
        for (const k of have) { removeItem(this.allSlots(), k, 1); sv.given.push(k); }
        this.hud.renderHotbar();
        if (sv.given.length >= all.length && !sv.rewarded) {
          sv.rewarded = true; this.gift('hagoromo', 1); this.gift('fushi_kusuri', 1); this.sfx.bell(); this.achieve(this.ach.event('secret'));
          showTalk(t('moon.kaguya'), [t('moon.done1'), t('moon.done2'), t('moon.done3')], [], t('fuji.bye'));
        } else this.hud.toast(t('moon.gave', { n: sv.given.length }), 2400);
        void this.saveNow();
      } });
    }
    showTalk(t('moon.kaguya'), lines, btns, t('fuji.bye'));
  }
  private usagiTalk() {
    const sv = this.sv, day = dayNumber(this.time);
    const lines = [t('moon.usagi1'), t('moon.usagi2')];
    const btns: { label: string; act: () => void }[] = [];
    if (sv.mochiDay !== day) btns.push({ label: t('moon.getMochi'), act: () => { sv.mochiDay = day; this.gift('tsuki_mochi', 1); this.hud.toast(t('moon.gotMochi'), 2000); void this.saveNow(); } });
    else lines.push(t('moon.mochiTomorrow'));
    showTalk(t('moon.usagi'), lines, btns, t('fuji.bye'));
  }
  /** 富士山の 頂上で 不死の薬を 燃やす（竹取物語の 終わり・ふじの 名前の 話） */
  private burnElixir() {
    removeItem(this.allSlots(), 'fushi_kusuri', 1); this.hud.renderHotbar();
    const sx = FUJI.x + 0.5, sz = FUJI.z + 0.5, y0 = FUJI.rimY - 3;
    for (let k = 0; k < 40; k++) setTimeout(() => this.effects.poof(sx + Math.sin(k) * 1.2, y0 + k * 0.6, sz + Math.cos(k) * 1.2, k % 2 ? 0xd8d8e0 : 0xb0b0c0), k * 60);
    this.sv.burned = true; this.sfx.bell(); this.achieve(this.ach.event('secret'));
    showTalk(t('fuji.kannushi'), [t('moon.burn1'), t('moon.burn2')], [], t('fuji.bye'));
    void this.saveNow();
  }

  // ===== 富士山の 遊び（105 章） =====
  /** ごほうびは クリエイティブでも 持ち物に 入れる（記念の 品なので） */
  private gift(key: string, n: number) { const left = addItem(this.allSlots(), key, n); this.hud.renderHotbar(); this.hud.inv.refresh(); return left; }
  private get fj() { return (this.info.fuji ??= { stamps: [], ohachi: [], goraiko: false, got: [], letters: 0 }); }
  private staffKey(): string | null { return this.hasItem('kongo_zue_full') ? 'kongo_zue_full' : this.hasItem('kongo_zue') ? 'kongo_zue' : null; }
  private prevTod = -1;
  /** 焼印を おす。6つ そろったら 杖が かわる */
  private stamp(i: number, where: string) {
    const f = this.fj; if (f.stamps.includes(i)) return;
    f.stamps.push(i); this.sfx.bell();
    this.hud.toast(t('fuji.stamp', { where, n: f.stamps.length, all: STAMPS }), 2600);
    if (f.stamps.length >= STAMPS) {
      for (const s of [...this.allSlots(), this.offhand]) if (s.key === 'kongo_zue') { s.key = 'kongo_zue_full'; s.count = 1; }
      this.hud.renderHotbar(); this.hud.toast(t('fuji.staffDone'), 3200); this.achieve(this.ach.event('secret'));
    }
    void this.saveNow();
  }
  private koyabanTalk(m: Mob) {
    const st = stationNear(m.home?.x ?? m.x, m.home?.z ?? m.z) ?? STATIONS[0];
    const f = this.fj, staff = this.staffKey();
    const lines = [t('fuji.hutHello', { name: st.name }), t('fuji.stampCount', { n: f.stamps.length, all: STAMPS })];
    const btns = [];
    if (!staff) btns.push({ label: t('fuji.getStaff'), act: () => { this.gift('kongo_zue', 1); this.hud.renderHotbar(); this.hud.toast(t('fuji.gotStaff'), 2600); } });
    else if (staff === 'kongo_zue' && !f.stamps.includes(st.i)) btns.push({ label: t('fuji.doStamp'), act: () => this.stamp(st.i, st.name) });
    else lines.push(t(staff === 'kongo_zue_full' ? 'fuji.staffFull' : 'fuji.stamped'));
    showTalk(t('fuji.koyaban'), lines, btns, t('fuji.bye'));
  }
  private kannushiTalk() {
    const f = this.fj, staff = this.staffKey(), top = STATIONS.length;
    const lines = [t('fuji.priestHello'), t('fuji.stampCount', { n: f.stamps.length, all: STAMPS }), t('fuji.ohachiCount', { n: f.ohachi.length, all: OHACHI.length }), t(f.goraiko ? 'fuji.goraikoYes' : 'fuji.goraikoNo')];
    const btns: { label: string; act: () => void }[] = [];
    if (staff === 'kongo_zue' && !f.stamps.includes(top)) btns.push({ label: t('fuji.doShuin'), act: () => this.stamp(top, t('fuji.summit')) });
    if (!staff) lines.push(t('fuji.needStaff'));
    // お守り：登頂（いつでも）・日の出（御来光を 見たら）・お鉢巡り（8つ 回ったら）
    const ready = [['tozan_omamori', true], ['hinode_omamori', f.goraiko], ['ohachi_omamori', f.ohachi.length >= OHACHI.length]].filter(([k, ok]) => ok && !f.got.includes(k as string)).map(([k]) => k as string);
    if (ready.length) btns.push({ label: t('fuji.getCharm'), act: () => { for (const k of ready) { this.gift(k, 1); f.got.push(k); this.hud.toast(t('fuji.gotCharm', { name: item(k)?.name ?? k }), 2400); } this.hud.renderHotbar(); void this.saveNow(); } });
    else if (f.got.length < 3) lines.push(t('fuji.charmHint'));
    // 日の出を まつ（明るい 朝の 間は 出さない）
    const tod = timeOfDay(this.time);
    if (tod > B.fuji.goraikoTo && tod < B.fuji.waitDawn) btns.push({ label: t('fuji.wait'), act: () => { const D = B.time.dayTicks; this.time = Math.floor(this.time / D) * D + B.fuji.waitDawn; this.hud.toast(t('fuji.waiting'), 2600); } });
    // 不死の薬（107 章）：竹取物語の さいご。富士山の 頂上で 燃やすと 煙が 天へ
    if (this.hasItem('fushi_kusuri')) btns.push({ label: t('moon.burn'), act: () => this.burnElixir() });
    showTalk(t('fuji.kannushi'), lines, btns, t('fuji.bye'));
  }
  private postTalk() {
    const f = this.fj;
    showTalk(t('fuji.post'), [t('fuji.postHello'), f.letters ? t('fuji.postPending', { n: f.letters }) : ''].filter(Boolean),
      [{ label: t('fuji.send'), act: () => { f.letters++; this.sfx.place(); this.hud.toast(t('fuji.sent'), 2600); void this.saveNow(); } }], t('fuji.bye'));
  }
  /** 毎ティック：お鉢巡り・御来光・日の出の お守り・手紙 */
  private fujiTick(atTop: boolean) {
    const p = this.player, f = this.info.fuji;
    const tod = timeOfDay(this.time), prev = this.prevTod; this.prevTod = tod;
    // 日の出の お守り：朝に なった（時刻が 0 を こえた）とき 体力 満タン
    if (prev > tod && this.hasItem('hinode_omamori') && !this.dead) { this.health.hp = B.health.max; this.hud.toast(t('fuji.morningHeal'), 2400); }
    if (this.dim !== 'over') return;
    if (this.tickCount % 10 === 0 && Math.hypot(p.x - FUJI.x, p.z - FUJI.z) < B.fuji.crater + 6 && p.y > FUJI.rimY - 6) {
      const g = this.fj;
      for (const o of OHACHI) {
        if (g.ohachi.includes(o.k) || Math.hypot(p.x - (o.x + 0.5), p.z - (o.z + 0.5)) > B.fuji.ohachiNear) continue;
        g.ohachi.push(o.k); this.sfx.xp();
        this.hud.toast(g.ohachi.length >= OHACHI.length ? t('fuji.ohachiDone') : t('fuji.ohachiCount', { n: g.ohachi.length, all: OHACHI.length }), 2400);
        if (g.ohachi.length >= OHACHI.length) this.sfx.bell();
      }
    }
    // 御来光：頂上で 日の出の 時間に なった（1日 1回）
    if (atTop && (tod >= B.fuji.goraikoFrom || tod < B.fuji.goraikoTo)) {
      const g = this.fj, day = dayNumber(this.time + (B.time.dayTicks - B.fuji.goraikoFrom));
      if (g.goraikoDay !== day) {
        g.goraikoDay = day; g.goraiko = true; this.sfx.bell();
        for (let k = 0; k < 12; k++) this.effects.poof(p.x + Math.sin(k) * 2, p.y + 1 + (k % 3) * 0.5, p.z + Math.cos(k) * 2, 0xffd25a);
        this.hud.toast(t('fuji.goraiko'), 4200); this.achieve(this.ach.event('secret'));
        void this.saveNow();
      }
    }
    // 手紙：復活地点（最後の 拠点）に 帰ったら とどく
    if (f?.letters && this.tickCount % 20 === 0) {
      const s = this.spawnPoint;
      if (Math.hypot(p.x - s.x, p.z - s.z) < B.fuji.letterNear && this.gift('fuji_letter', f.letters) === 0) { this.hud.toast(t('fuji.arrived', { n: f.letters }), 3000); f.letters = 0; this.hud.renderHotbar(); void this.saveNow(); }
    }
  }

  /** 見た目を かえる（102 章）。ゲームの 中の メニューから */
  changeLook(c: CharacterDef) {
    this.character = c; this.info.character = c;
    const old = this.avatar.root, vis = old.visible;
    this.renderer.scene.remove(old);
    this.avatar = buildCharacter(c);
    this.avatar.root.visible = vis;
    this.avatar.root.position.copy(old.position); this.avatar.root.rotation.copy(old.rotation);
    this.renderer.scene.add(this.avatar.root);
    this.avatarArmorKey = ''; this.avatarHeldKey = undefined; this.avatarHeld = null; // 防具と 持ち物を 着せなおす
    this.viewModel.setLook(c);
    void this.saveNow();
  }

  private alive() { const m = (performance as { memory?: { usedJSHeapSize: number } }).memory; markAlive({ heap: m ? Math.round(m.usedJSHeapSize / 1e6) : undefined, chunks: this.world.chunks.size }); }

  /** 保存する（自動保存・ポーズ・別アプリへの切り替え・保存して終了。04 の 5章）。変えたチャンクだけ書く */
  async saveNow(show = false): Promise<boolean> {
    if (this.saving) return false;
    this.saving = true;
    this.lastSaveTick = this.tickCount;
    this.lastInvSig = this.invSig();
    const changed = new Map<string, Uint8Array>();
    const marked: Chunk[] = [];
    for (const d of Object.values(this.dims)) for (const c of d!.world.chunks.values()) {
      if (!c.saveDirty) continue;
      changed.set(DIM_PREFIX[d!.dim] + c.cx + ':' + c.cz, new Uint8Array(c.blocks.slice().buffer));
      c.saveDirty = false;
      marked.push(c);
    }
    this.info.lastPlayedAt = new Date().toISOString();
    this.info.lootedChests = [...this.lootedChests];
    this.info.discovered = [...this.discovered];
    // 地図は 変わった タイルだけ（毎回 ぜんぶ 作りなおすと 重く、スマホが 落ちる 原因に なる）
    const mapTiles = this.map.takeDirty();
    for (const [k, v] of mapTiles) changed.set(MAP_PREFIX + k, v);
    const layerTiles: [string, Map<string, Uint8Array>][] = [];
    for (const [lk, m] of this.layerMaps) { const d = m.takeDirty(); if (d.size) { layerTiles.push([lk, d]); for (const [k, v] of d) changed.set(MAP_PREFIX + lk + '|' + k, v); } }
    this.info.map = undefined;
    this.info.quizSolved = [...this.quizSolved];
    this.info.pets = this.mobs.list.filter((m) => m.tamed || m.saddled).map((m) => ({ kind: m.kind, saddled: m.saddled, tamed: m.tamed }));
    this.info.time = this.time;
    this.info.weather = { raining: this.weather.raining, left: this.weather.left, thunder: this.weather.thunder };
    this.info.extras = { composts: Object.fromEntries(this.composts), beacons: Object.fromEntries(this.beacons), stands: Object.fromEntries(this.stands), notes: Object.fromEntries(this.notes), trials: Object.fromEntries([...this.trials].map(([k, v]) => [k, v.ready])) };
    this.info.chests = Object.fromEntries([...this.chests].map(([k, v]) => [k, encodeSlots(v)]));
    this.info.signs = Object.fromEntries(this.signs);
    this.info.frames = Object.fromEntries(this.frames);
    this.info.brews = Object.fromEntries([...this.brews].map(([k, v]) => [k, { bottles: encodeSlots(v.bottles), ing: encodeSlots([v.ing])[0], fuel: v.fuel, t: v.t }]));
    this.info.repeaters = Object.fromEntries(this.dims.over!.rs.delays);
    this.info.vehicles = this.vehicles.list.map((v) => ({ kind: v.kind, x: v.x, y: v.y, z: v.z, yaw: v.yaw }));
    this.info.canes = Object.fromEntries(this.canes);
    this.info.furnaces = Object.fromEntries(this.furnaces);
    this.info.crops = Object.fromEntries(this.crops);
    try {
      await saveWorld(this.info, this.playerSave(), changed);
      for (const [k, v] of changed) { if (k.startsWith(MAP_PREFIX)) continue; const i = k.indexOf('|'); const dim: Dim = i < 0 ? 'over' : k.startsWith('N|') ? 'nether' : k.startsWith('S|') ? 'space' : 'end'; this.dims[dim]?.world.saved.set(i < 0 ? k : k.slice(i + 1), v); this.savedAll.set(k, v); }
      if (show) this.hud.toast(t('save.done'), 1200);
      return true;
    } catch (e) {
      for (const c of marked) c.saveDirty = true; // 次の保存でもう一度書く
      for (const k of mapTiles.keys()) this.map.dirty.add(k);
      for (const [lk, d] of layerTiles) for (const k of d.keys()) this.mapFor(lk).dirty.add(k);
      console.error(e);
      this.hud.toast(t('save.failed'), 3500);
      return false;
    } finally {
      this.saving = false;
    }
  }

  /** 機種変更用のファイル（.poiworld）を作る（04 の 5章、08 の 6章） */
  async exportFile(compress = true): Promise<Blob> {
    await this.saveNow();
    const { player, chunks } = await loadWorld(this.info.worldId);
    return new Blob([(await encodeFile(this.info, player, chunks, compress)) as BlobPart], { type: compress ? 'application/gzip' : 'application/json' });
  }

  start() {
    // 別アプリに切り替えたり画面を閉じたりしたら、止めて保存する
    const away = () => { clearAlive(); if (!this.paused && !this.dead) this.hud.togglePause(); void this.saveNow(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') away(); else this.alive(); });
    // 遊んでいる しるし（101 章）：とつぜん 終わったら 次に 開いたとき 分かる
    this.alive(); setInterval(() => { if (document.visibilityState !== 'hidden') this.alive(); }, 5000);
    // 画面の 力（GPU の メモリ）が 足りなくなった：すぐ 保存して、軽い 画質で 読みなおす ように すすめる
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      void this.saveNow();
      setNextQuality(lowerQuality(QUALITY_NAME));
      pushNotice({ id: 'gpu:lost', level: 3, title: t('crash.gpuTitle'), body: t('crash.gpuBody'), button: t('notice.reload'), action: () => { clearAlive(); location.reload(); } });
    });
    window.addEventListener('pagehide', away);
    this.last = performance.now();
    const loop = () => {
      requestAnimationFrame(loop);
      this.frame();
    };
    requestAnimationFrame(loop);
  }

  select(i: number) {
    if (i < 0 || i >= this.slots.length) return;
    this.selected = i;
    this.breaking = null;
    this.hud.renderHotbar();
    // 武器に持ち替えたら、威力・速さ・届く距離を少しだけ出す（52 の 1章）
    const w = this.heldKey() ? item(this.heldKey()!)?.weapon : undefined;
    if (w?.damage) this.hud.toast(weaponInfo(item(this.heldKey()!)!.name, w), 1600);
  }

  /** 手に持っている物。壊れた道具は持っていない扱い（素手） */
  heldKey(): string | null {
    const s = this.slots[this.selected];
    return s && s.count > 0 && !s.broken ? s.key : null;
  }

  /** 90度旋回（10 の 4.4）：sign＝1 で左、-1 で右。0.16秒でなめらかに回る */
  private turnLeft = 0;
  turn(sign: 1 | -1) {
    if (this.paused || this.dead) return;
    this.turnLeft += sign * Math.PI / 2;
  }

  /** 目線の上げ下げ（81 章）：上・下は 45度ずつ（2回で 真上・真下）、前は まっすぐ */
  private pitchTarget: number | null = null;
  private yawTarget: number | null = null;
  /** 敵の ほうを むく（111 章）：見えない 所の 敵でも ボタン 1つで その ほうへ なめらかに 回る */
  faceEnemy() {
    if (this.paused || this.dead) return;
    const p = this.player, m = this.dim === 'space' ? this.sp.frame : IDENTITY;
    const ex = p.eyeX(), ey = p.eyeY(), ez = p.eyeZ();
    const list = this.mobs.list.filter((x) => x.hp > 0).map((x) => ({ x: x.x, y: x.y, z: x.z, h: mobHeight(x.kind), hostile: isMonster(x) || x.angry > 0, kind: x.kind }));
    const tg = pickEnemy(ex, ey, ez, lookDir(m, p.yaw, p.pitch), list);
    if (!tg) { this.hud.toast(t('face.none'), 1200); return; }
    const a = anglesFor(m, aimDir(ex, ey, ez, tg));
    this.yawTarget = p.yaw + angleDiff(p.yaw, a.yaw); this.pitchTarget = a.pitch;
    this.hud.toast(t('face.turned', { name: MOB_NAMES[tg.kind] ?? tg.kind, d: Math.round(Math.hypot(tg.x - p.x, tg.y - p.y, tg.z - p.z)) }), 1200);
  }
  lookStep(dir: 'up' | 'down' | 'front') {
    if (this.paused || this.dead) return;
    const L = B.touch.pitchLevels.map((d: number) => (d * Math.PI) / 180);
    const cur = this.pitchTarget ?? this.player.pitch;
    this.pitchTarget = dir === 'front' ? 0 : dir === 'up' ? (L.find((v: number) => v > cur + 0.3) ?? L[L.length - 1]) : ([...L].reverse().find((v: number) => v < cur - 0.3) ?? L[0]);
  }

  private look(dx: number, dy: number) {
    const k = (B.touch.lookDegPerPx * Math.PI) / 180;
    if (this.dim === 'space' && !this.sp.rock) { this.flySteer(-dx * k, -dy * k); this.pitchTarget = null; return; } // 飛んでいる ときは 画面どおりに 回す（110 章）
    this.player.yaw -= dx * k;
    if (dx) this.yawTarget = null; // 指で 回したら 敵むきは やめる
    this.player.pitch = Math.max(-1.553, Math.min(1.553, this.player.pitch - dy * k)); // ±89°
    if (dy) this.pitchTarget = null; // 指で動かしたら ボタンの動きは やめる
  }

  /** 画面の点から伸ばした線で狙う（タップで操作モード） */
  private pick(sx: number, sy: number) {
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const d = this.raycaster.ray.direction;
    const o = this.renderer.camera.position;
    const p = this.player;
    const camDist = Math.hypot(o.x - p.eyeX(), o.y - p.eyeY(), o.z - p.eyeZ());
    const hit = this.world.raycast(o.x, o.y, o.z, d.x, d.y, d.z, B.player.reach + camDist, true);
    if (!hit) return null;
    // 届く距離はキャラの目から測る（三人称でも 4.5マス）
    const eyeDist = Math.hypot(hit.x + 0.5 - p.eyeX(), hit.y + 0.5 - p.eyeY(), hit.z + 0.5 - p.eyeZ());
    return eyeDist <= B.player.reach + 0.87 ? hit : null;
  }

  /** タップ：置く・使う（爆弾に着火） */
  private use(sx: number, sy: number) {
    if (this.paused || this.dead || this.spectator) return;
    this.sfx.resume();
    if (this.tryShoot(sx, sy)) return; // 弓を持っていたら矢を撃つ（ブロックは置かない）
    if (this.tapVehicle(sx, sy)) return; // ボート・トロッコに乗る（73 章）
    if (this.tryAttack(sx, sy)) return; // 敵をタップしたらブロックは置かない
    // 防具を持ってタップ → 身に着ける（23 の 3章）
    const held = this.heldKey();
    if (held && item(held)?.armor) { this.equipArmor(this.slots, this.selected); return; } // クリエイティブでも着られる（本家と同じ）
    if (held && item(held)?.shield) { this.equipShield(this.slots, this.selected); return; } // 盾は 盾の欄へ
    // バケツ（51 の 6章）：水源・溶岩源をくむ／水・溶岩を流す
    // 大釜にバケツ・びん（88 章）：水を入れる・くむ
    if (held === 'bucket' || held === 'water_bucket' || held === 'glass_bottle') { const ph = this.pick(sx, sy); if (ph && block(ph.id)?.station === 'cauldron') { this.tapStation(ph, item(held), block(ph.id), this.pk(ph.x, ph.y, ph.z)); return; } }
    if (held === 'bucket' || held === 'water_bucket' || held === 'lava_bucket') { if (this.useBucket(sx, sy, held)) return; }
    // ガラスびんで水をくむ → 水のびん（76 章）
    if (held === 'glass_bottle') { const f = this.pickFluid(sx, sy); if (f && f.id === SOURCE_WATER) { this.useOne(); const left = this.give('potion_water', 1); if (left) this.entities.dropItem('potion_water', 1, this.player.x, this.player.y + 1, this.player.z); this.sfx.place(); this.hud.toast(t('potion.water'), 1200); return; } }
    // 食べ物を持ってタップ → どこをタップしても食べる（空でもよい。生肉もそのまま食べられる。21 の 1章）
    const hit = this.pick(sx, sy);
    // （チェスト・作業台・かまど・ベッド・ドアをタップしたときは、そちらを使う）
    const interactive = hit && (hit.id === CHEST || hit.id === TABLE || hit.id === FURNACE || hit.id === REPAIR || hit.id === ENHANCE || hit.id === BARREL || hit.id === ANVIL || hit.id === GRIND || hit.id === BED || !!block(hit.id)?.door || !!block(hit.id)?.station || !!block(hit.id)?.suspicious);
    // ニンジン・ジャガイモは、畑の上をタップすると植える（本家と同じ。64 章）
    const plantHere = !!(held && item(held)?.plant && hit && hit.id === FARMLAND && hit.ny === 1);
    if (held && item(held)?.food && !interactive && !plantHere) { this.eat(held); return; }
    if (held && item(held)?.potion && !interactive) { this.drink(held); return; }
    // 足場を横にのばす（47 章）：空中をタップしたか、立っているブロックの上の面をタップしたら、
    // 足の下のブロックと同じ高さの横（空中）にブロックを置く
    const feetTop = !!hit && hit.ny === 1 && hit.y === Math.floor(this.player.y) - 1 && Math.abs(hit.x + 0.5 - this.player.x) < 0.8 && Math.abs(hit.z + 0.5 - this.player.z) < 0.8;
    if ((!hit || feetTop) && this.tryBridge(sx, sy)) return;
    if (!hit) return;
    this.swing = 0.01;
    const key = this.heldKey();
    const def = key ? item(key) : undefined;
    const target = block(hit.id);
    const bkey = this.pk(hit.x, hit.y, hit.z);
    // チェスト：中身の画面を開く。小屋の宝箱は、最初に開けたときに中身が入る（19 の 3章）
    if (hit.id === CHEST && this.dim === 'space' && treasureAt(hit.x, hit.y, hit.z)) { this.openTreasure(treasureAt(hit.x, hit.y, hit.z)!.key!); return; } // かぐや姫の 宝（107 章）
    if (hit.id === CHEST) {
      const c = this.chest(bkey);
      if (!this.lootedChests.has(bkey) && this.isHutChest(hit.x, hit.y, hit.z)) {
        this.lootedChests.add(bkey);
        for (const l of B.loot.hut_chest) addItem(c, l.item, l.count);
      }
      // 遺跡の宝箱（31 の 2〜3章）
      const table = this.lootedChests.has(bkey) ? null : siteChestTable(this.world.gen, hit.x, hit.y, hit.z);
      if (table) for (const l of B.loot[table]) addItem(c, l.item, l.count);
      // 村・ピラミッド・見張りの塔の宝箱（72 章）。ネザーの砦（75 章）
      const st = this.lootedChests.has(bkey) ? null : this.dim === 'nether' ? (this.world.nether!.inFortress(hit.x, hit.y, hit.z) || this.world.nether!.inFortress(hit.x, hit.y - 1, hit.z) ? 'fortress_chest' : this.world.nether!.inBastion(hit.x, hit.y, hit.z) ? 'bastion_chest' : null) : this.dim === 'space' ? (this.world.space!.chestAt(hit.x, hit.y, hit.z) ? 'space_chest' : null) : this.dim === 'end' ? (this.world.end!.chestKind(hit.x, hit.y, hit.z) ? 'city_chest' : null) : this.dim === 'over' ? (structChestTable(this.world.gen, hit.x, hit.y, hit.z) ?? this.strongholdChest(hit.x, hit.y, hit.z)) : null;
      if (st) for (const l of rollLoot(B.loot[st] as LootEntry[], Math.random)) addItem(c, l.item, l.count);
      if (st && this.dim === 'end' && this.world.end!.chestKind(hit.x, hit.y, hit.z) === 'ship') addItem(c, 'elytra', 1); // 船の宝箱には かならず エリトラ
      this.lootedChests.add(bkey);
      const pk = this.chestPartner(hit.x, hit.y, hit.z); // ラージチェスト（70 章）
      if (pk) this.chest(pk);
      this.hud.inv.open('chest', pk ? [bkey, pk].sort().join('|') : bkey);
      return;
    }
    // ケーキ（65 章）：タップで1切れ食べる（おなかがいっぱいなら食べない。本家と同じ）
    if (target?.cakeBites !== undefined) { this.eatCake(hit.x, hit.y, hit.z, target.cakeBites); return; }
    // サトウキビ（65 章）：水のとなりの 草・土・砂の上か、サトウキビの上に置ける
    if (def?.key === 'sugar_cane') { this.placeCane(hit); return; }
    // 額縁・絵画（71 章）
    if (target?.deco === 'item_frame') { this.tapFrame(hit.x, hit.y, hit.z); return; }
    if ((def?.key === 'item_frame' || def?.key === 'painting' || def?.key === 'sign') && this.dim !== 'over') { this.hud.toast(t('nether.noDecor'), 1600); return; }
    if (def?.key === 'item_frame' || def?.key === 'painting') { this.placeDecor(def.key, hit); return; }
    // 看板（61 章）：タップで文字を書きかえる
    if (target?.sign) { this.editSign(hit.x, hit.y, hit.z); return; }
    if (def?.key === 'sign') { this.placeSign(hit); return; }
    // ドア（23 の 2章）：タップで開け閉め（上下2マスいっしょに）
    if (target?.door) { this.toggleDoor(hit.x, hit.y, hit.z); return; }
    // ドアを置く：2マスの空きと、下に固いブロックが要る
    if (def?.key === 'wooden_door') { this.placeDoor(hit.x + hit.nx, hit.y + hit.ny, hit.z + hit.nz); return; }
    // はしごを置く（39 の 2章）：かべにはりつける
    if (def?.key === 'ladder') { this.placeLadder(hit); return; }
    // スイレンの葉（63 章）：水の上にだけ置ける（本家と同じ）
    if (def?.placeBlock === 'lily_pad') return void this.placeLily(sx, sy);
    // 柵の門・トラップドア（59 章）：プレイヤーの向きで置く向きが決まる
    if (def?.placeBlock === 'fence_gate' || def?.placeBlock === 'trapdoor') {
      const px = hit.x + hit.nx, py = hit.y + hit.ny, pz = hit.z + hit.nz;
      const cur = this.world.get(px, py, pz);
      if ((cur !== AIR && !isLiquid(cur) && !isPlant(cur)) || this.player.overlapsBlock(px, py, pz)) return;
      const fx = -Math.sin(this.player.yaw), fz = -Math.cos(this.player.yaw);
      const alongZ = Math.abs(fz) >= Math.abs(fx);
      let key: string;
      if (def.placeBlock === 'fence_gate') key = alongZ ? 'fence_gate' : 'fence_gate_z'; // 見ている向きを ふさぐ向き
      else { const sd = alongZ ? (fz < 0 ? 'n' : 's') : (fx > 0 ? 'e' : 'w'); key = sd === 'n' ? 'trapdoor' : `trapdoor_${sd}`; }
      this.world.set(px, py, pz, blockId(key)); this.sfx.place(); this.useOne();
      return;
    }
    // ハーフブロック・階段（58 章）
    if (def?.placeBlock && (def.placeBlock.endsWith('_slab') || def.placeBlock.endsWith('_stairs'))) { this.placeShaped(def.placeBlock, hit); return; }
    // わらのベッド（22 の 4章）：復活地点にする。夜なら眠って朝にする
    if (hit.id === BED) { this.sleep(hit.x, hit.y, hit.z); return; }
    // 作業台：3×3 が要る物も作れる画面（19 の 2章）
    if (hit.id === TABLE) { this.hud.inv.open('table'); return; }
    if (hit.id === ENHANCE) { this.hud.inv.open('enchant'); return; }
    if (hit.id === ANVIL) { this.hud.inv.open('anvil'); return; } // 金床（70 章）
    if (hit.id === GRIND) { this.hud.inv.open('grindstone'); return; } // 砥石（70 章）
    // レッドストーン（74 章）：レバー・ボタン・リピーターをタップ。ホッパー・ディスペンサー・ドロッパーは中を開く
    if (target?.rs === 'lever' || target?.rs === 'button' || target?.rs === 'repeater') { if (this.rs.press(hit.x, hit.y, hit.z)) { this.sfx.place(); if (target.rs === 'repeater') this.hud.toast(t('rs.delay', { n: (this.rs.delays.get(bkey) ?? 2) / 10 }), 1200); } return; }
    if (target?.rs === 'hopper' || target?.rs === 'dispenser' || target?.rs === 'dropper') { this.chest(bkey, target.rs === 'hopper' ? 5 : 9); this.hud.inv.open('chest', bkey); return; }
    if (hit.id === BARREL) { this.chest(bkey); this.hud.inv.open('chest', bkey); return; } // 樽：上がふさがっていても開く（70 章）
    // かまど（19 の 4章）
    if (hit.id === FURNACE) { this.hud.inv.open('furnace', bkey); return; }
    if (this.tapStation(hit, def, target, bkey)) return; // 88〜90 章の作業台・道具
    if (target?.key === 'brewing_stand') { this.brew(bkey); this.hud.inv.open('brew', bkey); return; } // 醸造台（76 章）
    if (target?.key === 'smithing_table') { this.hud.inv.open('smith'); return; } // 鍛冶台（76 章）
    // 修理台：持っている道具を直す（02 の 8.1）
    if (hit.id === REPAIR) {
      this.repairAtTable();
      return;
    }
    // 着火具を持って爆弾をタップ → 着火（13 の 4.2）
    // ネザーの門（75 章）：黒曜石の わくの中に 火を付ける
    if (def?.igniter && hit.id === blockId('obsidian') && this.lightPortal(hit)) { this.wearTool(1); return; }
    // 着火具で火をつける（87 章）：タップした面の前の空気に火
    if (def?.igniter && !block(hit.id)?.explosive) {
      const fx = hit.x + hit.nx, fy = hit.y + hit.ny, fz = hit.z + hit.nz;
      if (canHoldFire((a, b, c) => this.world.get(a, b, c), fx, fy, fz)) { this.setFire(fx, fy, fz); if (def.tool) this.wearTool(1); else this.useOne(); this.sfx.place(); return; }
    }
    // エンドポータルのわくに エンダーアイを はめる（77 章）。12こ そろうと 門が開く
    if (def?.key === 'ender_eye' && hit.id === blockId('end_portal_frame')) {
      this.world.set(hit.x, hit.y, hit.z, blockId('end_portal_frame_eye'));
      if (!this.creative) { this.useOne(); this.hud.renderHotbar(); }
      this.sfx.place();
      if (this.checkEndPortal(hit.x, hit.y, hit.z)) this.hud.toast(t('end.open'), 3000);
      return;
    }
    if (def?.key === 'ender_eye') { this.throwEye(); return; }
    if (target?.present) { this.openPresent(hit.x, hit.y, hit.z); return; }
    if (def?.key === 'treasure_map') { this.readMap(); return; }
    if (def?.igniter && target?.explosive) {
      this.world.set(hit.x, hit.y, hit.z, AIR);
      this.entities.ignite(hit.id, hit.x, hit.y, hit.z, target.explosive.fuseTicks);
      this.sfx.fuse();
      this.wearTool(1);
      return;
    }
    // 着火具を持たずに爆弾をタップしたら、着火のしかたを教える
    if (target?.explosive && !def?.placeBlock) {
      this.hud.toast('爆弾は「着火具」（ホットバー3番）を持ってタップすると火が付く', 2600);
      return;
    }
    // クワ：草・土を耕して畑にする（21 の 3章）
    if (def?.tool?.type === 'hoe' && (hit.id === GRASS || hit.id === DIRT) && this.world.get(hit.x, hit.y + 1, hit.z) === AIR) {
      this.world.set(hit.x, hit.y, hit.z, FARMLAND);
      this.sfx.place();
      this.wearTool(1);
      return;
    }
    // 骨粉：作物にかけると一気に育つ（25 の 2章。本家と同じく 2〜5 段階）
    if (def?.key === 'bone_meal') {
      const cur = target?.crop;
      if (cur === undefined || cur >= 7) { this.hud.toast(t('bonemeal.hint'), 1800); return; }
      const [lo, hi] = B.bone.mealStages;
      const n = Math.min(7, cur + lo + Math.floor(Math.random() * (hi - lo + 1)));
      this.world.set(hit.x, hit.y, hit.z, blockId(`${target!.cropOf ?? 'wheat'}_${n}`));
      // 植えた時間を、育った分だけ前にずらす（このあとも普通に育つ）
      this.crops.set(bkey, this.time - n * B.farm.growTicks);
      this.effects.blockBreak(blockId('tall_grass'), hit.x, hit.y, hit.z);
      this.useOne();
      return;
    }
    // 種：畑の上に植える
    if (def?.plant) {
      if (hit.id === FARMLAND && hit.ny === 1 && this.world.get(hit.x, hit.y + 1, hit.z) === AIR) {
        this.world.set(hit.x, hit.y + 1, hit.z, blockId(def.plant));
        this.crops.set(`${hit.x},${hit.y + 1},${hit.z}`, this.time);
        this.useOne();
        this.sfx.place();
      } else this.hud.toast('種は、クワで耕した畑の上に植えられる', 2000);
      return;
    }
    // 食べ物：おなかが空いていれば食べる（21 の 1章）
    if (def?.food) { this.eat(def.key); return; }
    // ボート・トロッコ・レール（73 章）
    if (def?.key === 'boat' || def?.key === 'minecart' || def?.key === 'flying_carpet') { this.placeVehicle(def.key, hit, sx, sy); return; }
    if (def?.key === 'rail' || def?.key === 'gold_rail') { this.placeRail(def.key, hit); return; }
    if (def?.placeBlock && this.placeRedstone(def.placeBlock, hit)) return;
    if (def?.placeBlock) {
      const px = hit.x + hit.nx, py = hit.y + hit.ny, pz = hit.z + hit.nz;
      const cur = this.world.get(px, py, pz);
      if (cur !== AIR && !isLiquid(cur) && !isPlant(cur)) return; // 草は置きかえられる
      if (this.player.overlapsBlock(px, py, pz) && block(blockId(def.placeBlock))?.solid) return; // 自分の体と重なる場所には置けない
      // たいまつは、固いブロックの上にだけ置ける（22 の 2章）
      if (def.placeBlock === 'torch' && !isSolid(this.world.get(px, py - 1, pz))) { this.hud.toast(t('torch.floor'), 1800); return; }
      this.world.set(px, py, pz, blockId(def.placeBlock));
      if (block(blockId(def.placeBlock))?.sponge) this.absorb(px, py, pz); // スポンジは まわりの水を吸う（87 章）
      this.afterPlaced(px, py, pz, def.placeBlock);
      const box = this.slots[this.selected]?.box;
      if (def.placeBlock === 'shulker_box' && box) this.chests.set(this.pk(px, py, pz), decodeSlots(JSON.parse(box))); // 中身ごと置く（77 章）
      this.sfx.place();
      this.useOne(); // サバイバルでは置いた分だけ減る（19 の 1章）
      this.achieve(this.ach.add('placed'));
    }
  }

  /** 指の先で、最初に当たる液体か固いブロックを探す（バケツ用。51 の 6章） */
  private pickFluid(sx: number, sy: number): { x: number; y: number; z: number; id: number; prev: [number, number, number] | null } | null {
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const d = this.raycaster.ray.direction, o = this.renderer.camera.position, p = this.player;
    let prev: [number, number, number] | null = null;
    for (let t = 0; t < 12; t += 0.1) {
      const x = Math.floor(o.x + d.x * t), y = Math.floor(o.y + d.y * t), z = Math.floor(o.z + d.z * t);
      if (Math.hypot(x + 0.5 - p.eyeX(), y + 0.5 - p.eyeY(), z + 0.5 - p.eyeZ()) > B.player.reach + 0.87) {
        if (t > 3) break; else continue;
      }
      const id = this.world.get(x, y, z);
      if (id !== AIR && (isLiquid(id) || isLava(id) || isSolid(id))) return { x, y, z, id, prev };
      if (!prev || prev[0] !== x || prev[1] !== y || prev[2] !== z) prev = [x, y, z];
    }
    return null;
  }

  /** バケツを使う。使えたら true */
  private useBucket(sx: number, sy: number, held: string): boolean {
    const f = this.pickFluid(sx, sy);
    if (!f) return false;
    const sl = this.slots[this.selected];
    if (held === 'bucket') {
      const got = f.id === SOURCE_WATER ? 'water_bucket' : f.id === LAVA ? 'lava_bucket' : null;
      if (!got) return false; // 流れている所はくめない（本家と同じ）
      this.world.set(f.x, f.y, f.z, AIR);
      if (!this.creative) {
        if (sl.count <= 1) this.slots[this.selected] = { key: got, count: 1 };
        else { this.useOne(); const left = addItem(this.allSlots(), got, 1); if (left) this.entities.dropItem(got, left, this.player.x, this.player.y + 1, this.player.z, 0.3); }
      }
      this.hud.renderHotbar();
      this.sfx.place();
      this.hud.toast(t(got === 'water_bucket' ? 'lava.scoopWater' : 'lava.scoop'), 1200);
      return true;
    }
    // 流す：液体のマスならそこに、固いブロックなら手前のマスに
    const at = isSolid(f.id) ? f.prev : [f.x, f.y, f.z] as [number, number, number];
    if (!at) return false;
    const cur = this.world.get(at[0], at[1], at[2]);
    if (cur !== AIR && !isLiquid(cur) && !isLava(cur) && !isPlant(cur)) return false;
    // ネザーでは 水は すぐ蒸発する（本家と同じ。75 章）
    if (held === 'water_bucket' && this.dim === 'nether') { this.slots[this.selected] = { key: 'bucket', count: 1 }; this.effects.poof(at[0] + 0.5, at[1] + 0.5, at[2] + 0.5, 0xffffff); this.hud.toast(t('nether.steam'), 1600); this.hud.renderHotbar(); return true; }
    this.world.set(at[0], at[1], at[2], held === 'water_bucket' ? SOURCE_WATER : LAVA);
    if (!this.infinite) this.slots[this.selected] = { key: 'bucket', count: 1 };
    this.hud.renderHotbar();
    this.sfx.place();
    this.hud.toast(t(held === 'water_bucket' ? 'lava.pourWater' : 'lava.pour'), 1200);
    return true;
  }

  /** 足場を横にのばす（47 章）。置けたら true */
  private tryBridge(sx: number, sy: number): boolean {
    const def = this.heldKey() ? item(this.heldKey()!) : undefined;
    if (!def?.placeBlock || !block(blockId(def.placeBlock))?.solid) return false;
    const p = this.player;
    if (!p.onGround) return false;
    // 足の下のブロック：まん中の下。はしに立っていて空中なら、体の角の下にあるブロック
    const fy = Math.floor(p.y) - 1;
    const under = [[0, 0], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([dx, dz]) => [Math.floor(p.x + dx), Math.floor(p.z + dz)]);
    const f0 = under.find(([x, z]) => isSolid(this.world.get(x, fy, z)));
    if (!f0) return false;
    const feet: [number, number, number] = [f0[0], fy, f0[1]];
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const o = this.renderer.camera.position, d = this.raycaster.ray.direction;
    const free = (x: number, y: number, z: number) => { const c = this.world.get(x, y, z); return c === AIR || isLiquid(c) || isPlant(c); };
    const spot = bridgeSpot((x, y, z) => isSolid(this.world.get(x, y, z)), free, [o.x, o.y, o.z], [d.x, d.y, d.z], feet, B.bridge.reach);
    if (!spot) return false;
    this.world.set(spot.x, spot.y, spot.z, blockId(def.placeBlock));
    this.swing = 0.01;
    this.sfx.place();
    this.useOne();
    return true;
  }

  private wearTool(n: number) {
    if (this.baby) return; // おちびは 道具が いたまない（98 章）
    if (this.creative) return;
    const s = this.slots[this.selected];
    if (s.dur === undefined || s.broken) return;
    if (!shouldWear(s, Math.random)) return; // 長持ちの強化（27 の 2章）
    if (Math.random() < craftSave(this.skillLv('craft'))) return; // 工作レベル（36 の 1章）
    s.dur = Math.max(0, s.dur - n);
    if (s.dur <= 0) {
      // 壊れても消えず、修理台か修理キットで直せる（02 の 8.1）
      s.broken = true;
      this.hud.toast(`${item(s.key)?.name ?? s.key} が壊れた。修理台で直せる`, 2600);
    }
    this.hud.renderHotbar();
  }

  /** 修理台をタップ：持っている道具を材料と引きかえに直す（02 の 8.1） */
  private repairAtTable() {
    const s = this.slots[this.selected];
    const def = item(s.key);
    if (!def?.tool || s.dur === undefined) { this.repairArmorAtTable(s); return; } // 110 章：防具も 直す
    const max = def.tool.durability;
    if (s.dur >= max) { this.hud.toast(`${def.name}は傷んでいない`); return; }
    const cost = (B.repair as unknown as Record<string, { item: string; count: number; restore: number }>)[def.tool.tier];
    const have = this.creative ? cost.count : countOf(this.allSlots(), cost.item);
    const need = item(cost.item)?.name ?? cost.item;
    if (have < cost.count) { this.hud.toast(`${need}が ${cost.count}個 いる（今 ${have}個）`, 2600); return; }
    if (!this.creative) removeItem(this.allSlots(), cost.item, cost.count);
    this.restoreTool(s, cost.restore);
    this.hud.toast(`${def.name}を直した（${need}を ${cost.count}個 使った）`, 2200);
  }

  /** 直せる 防具：手に 持っている 防具か、着ている 防具の うち 傷んでいる 物（110 章） */
  private damagedArmor(held: Slot): Slot[] {
    const hurt = (x: Slot) => !isEmpty(x) && !!item(x.key)?.armor && x.dur !== undefined && x.dur < maxDur(x.key);
    if (hurt(held)) return [held];
    return this.armor.filter(hurt);
  }
  /** 修理台で 防具を 直す：作った 材料（鉄の防具なら 鉄インゴット）を 1つずつ 使う（110 章） */
  private repairArmorAtTable(held: Slot) {
    const list = this.damagedArmor(held);
    if (!list.length) { this.hud.toast(t('repair.pick'), 2400); return; }
    const C = B.repair.armor, done: string[] = [];
    let lack = '';
    for (const a of list) {
      const mat = repairMaterial(a.key); if (!mat) continue;
      const mn = item(mat)?.name ?? mat;
      if (!this.creative && countOf(this.allSlots(), mat) < C.count) { lack ||= t('repair.need', { mat: mn, n: C.count }); continue; }
      if (!this.creative) removeItem(this.allSlots(), mat, C.count);
      a.dur = Math.min(maxDur(a.key), (a.dur ?? 0) + Math.ceil(maxDur(a.key) * C.restore)); a.broken = false;
      done.push(item(a.key)?.name ?? a.key);
    }
    if (done.length) { this.sfx.place(); this.hud.toast(t('repair.armorDone', { list: done.join('・') }) + (lack ? ' ' + lack : ''), 2600); this.hud.renderStatus(); this.hud.renderHotbar(); }
    else this.hud.toast(lack || t('repair.pick'), 2600);
  }

  /** 修理キットを使う：選んでいる道具を直す（敵が落とす・宝箱に入っている） */
  /** 場所に合わせて BGM を変える（38 の 7章） */
  private updateMusic() {
    if (!this.bgm) return;
    const p = this.player;
    const site = towerNear(this.world.gen, p.x, p.y, p.z) ? 'tower' : siteAround(this.world.gen, p.x, p.y, p.z)?.kind ?? null;
    const jk = this.juke ? this.juke.key.split(',').map(Number) : null;
    this.bgm.play(jk && Math.hypot(jk[0] - p.x, jk[2] - p.z) < 24 ? (['day', 'night', 'cave', 'city'] as const)[(item(this.juke!.disc)?.disc ?? 1) - 1] : pickScene({ creative: this.creative, site, y: p.y, inWater: p.inWater, night: isNight(this.time), sea: SEA }));
    this.bgm.duck(this.paused || this.dead);
  }

  /** 地図：まわりの円を描く（38 の 1章）。地下・ネザーは 今の 高さの 断面、宇宙は 行った 区画（109 章） */
  private revealMap() {
    const p = this.player;
    this.mapPalette ??= buildMapPalette(this.renderer.atlasCanvas);
    const pal = this.mapPalette;
    const loaded = (x: number, z: number) => !!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK));
    if (this.dim === 'space') {
      if (this.tickCount % 20 === 0) { const R = B.space.region, k = Math.floor(p.x / R) + ':' + Math.floor(p.z / R); if (!this.spaceSeen.includes(k)) this.spaceSeen.push(k); }
      return;
    }
    if (this.dim !== 'over' && this.dim !== 'nether') return; // エンドは 地図なし
    const slice = (kind: 'cave' | 'nether', radius: number) => {
      const band = bandOf(p.y + 0.5);
      const get = (x: number, y: number, z: number) => this.world.get(x, y, z);
      this.mapFor(layerKey({ kind, band })).reveal(p.x, p.z, (x, z) => loaded(x, z)
        ? sliceSample(get, x, z, band, (id) => id === AIR || isPlant(id) || isLiquid(id) || !isSolid(id), (id) => isSolid(id), (id) => pal.get(id) ?? null)
        : null, radius);
    };
    if (this.dim === 'nether') { slice('nether', B.map.netherRadius); return; }
    if (underground(this.world.surfaceY(Math.floor(p.x), Math.floor(p.z)), p.y)) slice('cave', B.map.caveRadius);
    const top = p.y < B.map.skyPlayerBelow ? B.map.skyAbove - 1 : HEIGHT - 1;
    this.map.reveal(p.x, p.z, (x, z) => {
      if (!loaded(x, z)) return null;
      for (let y = top; y > 0; y--) {
        const id = this.world.get(x, y, z);
        if (id === AIR || isPlant(id) || (!isSolid(id) && !isLiquid(id))) continue;
        const c = pal.get(id);
        if (!c) continue;
        return { r: c[0], g: c[1], b: c[2], h: y };
      }
      return { r: 0, g: 0, b: 0, h: 0 };
    });
  }
  /** 掘った・置いた：その 場所の 地図を 描き直す（109 章） */
  private mapTouched(dim: string, x: number, y: number, z: number) {
    if (dim === 'over') { this.map.forget(x, z); for (const b of [bandOf(y), bandOf(y + 1)]) this.layerMaps.get(layerKey({ kind: 'cave', band: b }))?.forget(x, z); }
    else if (dim === 'nether') for (const b of [bandOf(y), bandOf(y + 1)]) this.layerMaps.get(layerKey({ kind: 'nether', band: b }))?.forget(x, z);
  }

  /** 捨てる：その枠の物を全部、前に投げる（38 の 3章）。i は allSlots の番号 */
  throwSlot(i: number) {
    const all = this.allSlots();
    const s = all[i];
    if (!s || isEmpty(s)) return;
    const p = this.player;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    const sp = B.drop.throwSpeed;
    this.entities.dropItem(s.key, s.count, p.x + fx * 0.6, p.y + 1.3, p.z + fz * 0.6, 1, {
      extra: { dur: s.dur, broken: s.broken, ench: s.ench }, vel: [fx * sp, B.drop.throwUp, fz * sp], delay: B.drop.pickupDelayTicks,
    });
    this.hud.toast(t('drop.thrown', { name: item(s.key)?.name ?? s.key, count: s.count }), 1400);
    Object.assign(s, { key: '', count: 0 });
    delete s.dur; delete s.broken; delete s.ench;
    this.hud.renderHotbar();
  }

  /** バラす（38 の 2章）。i は allSlots の番号 */
  disassembleSlot(i: number) {
    const all = this.allSlots();
    const s = all[i];
    if (!s || isEmpty(s)) return;
    const name = item(s.key)?.name ?? s.key;
    const r = undoRecipeOf(s.key);
    if (!r) { this.hud.toast(t('undo.cannot', { name }), 1600); return; }
    const y = undoYield(s);
    if (s.broken || (y && y.size === 0)) { this.hud.toast(t('undo.worn', { name }), 1600); return; }
    if (s.count < r.result.count) { this.hud.toast(t('undo.need', { name, n: r.result.count }), 1600); return; }
    const res = disassemble(all, i);
    if (!res) return;
    const p = this.player;
    for (const [k, n] of res.left) this.entities.dropItem(k, n, p.x, p.y + 1, p.z, 0.3);
    const list = [...res.got].map(([k, n]) => `${item(k)?.name ?? k}×${n}`).join('・');
    this.hud.toast(t('undo.done', { name, list }), 2000);
    this.hud.renderHotbar();
  }

  useRepairKit() {
    const s = this.slots[this.selected];
    const def = item(s.key);
    if (!def?.tool || s.dur === undefined) {
      // 110 章：道具で なければ 防具（持っている 防具か、着ている 中で いちばん 傷んだ 物）を 直す
      const list = this.damagedArmor(s).sort((a, b) => (a.dur ?? 0) / maxDur(a.key) - (b.dur ?? 0) / maxDur(b.key));
      if (!list.length) { this.hud.toast(t('repair.pick'), 2400); return; }
      if (!this.creative && !removeItem(this.allSlots(), 'repair_kit', 1)) { this.hud.toast('修理キットを持っていない'); return; }
      const a = list[0]; a.dur = maxDur(a.key); a.broken = false; this.sfx.place();
      this.hud.toast(t('repair.kitArmor', { name: item(a.key)?.name ?? a.key }), 2200); this.hud.renderStatus(); this.hud.renderHotbar();
      return;
    }
    if (s.dur >= def.tool.durability) { this.hud.toast(`${def.name}は傷んでいない`); return; }
    if (!this.creative && !removeItem(this.allSlots(), 'repair_kit', 1)) { this.hud.toast('修理キットを持っていない'); return; }
    this.restoreTool(s, B.repair.kitRestore);
    this.hud.toast(`修理キットで${def.name}を直した`);
  }

  private restoreTool(s: Slot, ratio: number) {
    const max = item(s.key)!.tool!.durability;
    s.dur = Math.min(max, (s.dur ?? 0) + Math.ceil(max * ratio));
    s.broken = false;
    this.sfx.place();
    this.hud.renderHotbar();
    this.hud.inv.refresh();
  }

  /** 1個（ハンマーなら 3×3）壊す。落とし物を出し、まわりへの影響を処理する（13 の 2.3） */
  private breakAt(x: number, y: number, z: number, nx: number, ny: number, nz: number) {
    const key = this.heldKey();
    const def = key ? item(key) : undefined;
    const center = this.world.get(x, y, z);
    const cdef = block(center);
    if (!cdef) return;
    const cells: [number, number, number][] = [[x, y, z]];
    if (def?.tool?.area && !this.player.sneaking) {
      // 狙った面に平行な 3×3。狙った1マスより硬いものは壊さない
      cells.length = 0;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const p: [number, number, number] = nx !== 0 ? [x, y + a, z + b] : ny !== 0 ? [x + a, y, z + b] : [x + a, y + b, z];
          const id = this.world.get(p[0], p[1], p[2]);
          const d = block(id);
          if (id === AIR || !d || d.hardness < 0 || d.hardness > cdef.hardness || isLiquid(id)) continue;
          cells.push(p);
        }
    }
    let broken = 0;
    for (const [bx, by, bz] of cells) {
      const id = this.world.get(bx, by, bz);
      const d = block(id);
      if (!d || id === AIR) continue;
      const partner = d.door ? this.doorPartner(bx, by, bz) : null;
      // ピストン（74 章）：頭をこわすと台もこわれる。のびた台をこわすと頭も消える
      if (d.rs === 'head' || (d.rs === 'piston' && d.extended)) { const [fx, fy, fz] = FV[d.facing as Face]; const s = d.rs === 'head' ? -1 : 1; const ox = bx + fx * s, oy = by + fy * s, oz = bz + fz * s; if (block(this.world.get(ox, oy, oz))?.rs === (d.rs === 'head' ? 'piston' : 'head')) this.world.set(ox, oy, oz, AIR); }
      // 氷は こわすと水になる（下が空でなければ。本家と同じ。62 章）
      this.world.set(bx, by, bz, (d.ice && !this.creative && this.world.get(bx, by - 1, bz) !== AIR) || d.waterlogged ? blockId('water') : AIR); // コンブ・サンゴは水が残る（87 章）
      if (partner !== null) this.world.set(bx, partner, bz, AIR); // ドアは上下いっしょに壊れる（落ちるのは1つ）
      this.effects.blockBreak(id, bx, by, bz);
      // サバイバル：合った道具でないと落ちない物がある（素手で石を壊しても何も出ない。本家と同じ）
      if (!this.creative && canHarvest(d, def)) {
        for (const drop of d.drops) { const k = rollDrop(drop, Math.random); if (k) this.entities.dropItem(k, drop.count, bx + 0.5, by + 0.5, bz + 0.5); }
        const bxp = (B.xp.block as Record<string, number>)[d.key] ?? 0;
        if (bxp) this.xpOrbs.spawn(bx + 0.5, by + 0.5, bz + 0.5, bxp); // 経験値のつぶ（67 章）
        this.achieve(this.ach.event('mine', d.key.replace(/^(birch_|spruce_)/, '')), this.ach.add('mined'));
        this.gainSkill('dig', B.skills.xp.dig + bxp);
        if (d.crop === 7) this.gainSkill('life', B.skills.xp.harvest); // 育ちきった作物の収穫（36 の 1章）
      }
      if (d.crystal) { this.explodeAt(bx + 0.5, by + 0.5, bz + 0.5, 6, t('end.crystalBoom'), true); broken++; continue; } // エンドクリスタルは こわすと 大ばくはつ（本家と同じ）
      if (d.key === 'shulker_box') { this.dropShulker(bx, by, bz); broken++; this.afterRemoved(bx, by, bz); continue; }
      this.dropContainer(bx, by, bz);
      broken++;
      this.afterRemoved(bx, by, bz);
    }
    if (broken) { this.sfx.breakBlock(); this.health.exhaust(B.food.exhaust.break * broken); }
    if (def?.tool && def.tool.type !== 'none') this.wearTool(broken);
  }

  /** ブロックが消えたあと：上の砂・砂利を落とす（試作版：一気に下まで落とす） */
  private afterRemoved(x: number, y: number, z: number) {
    // 足場（88 章）：下をこわすと、上の足場も いっしょに落ちる
    for (let yy = y + 1; block(this.world.get(x, yy, z))?.scaffold; yy++) { this.world.set(x, yy, z, AIR); if (!this.creative) this.entities.dropItem('scaffolding', 1, x + 0.5, yy + 0.3, z + 0.5, 0.2); }
    // 上に草や作物が載っていたら、一緒に消える（種などを落とす。21 の 3章）
    const above = this.world.get(x, y + 1, z);
    if (isPlant(above)) {
      const pd = block(above)!;
      this.world.set(x, y + 1, z, pd.waterlogged ? blockId('water') : AIR);
      if (pd.kelp) this.afterRemoved(x, y + 1, z); // コンブは上まで まとめて取れる
      this.crops.delete(`${x},${y + 1},${z}`);
      if (!this.creative) for (const drop of pd.drops) if (drop.chance === undefined || Math.random() < drop.chance) this.entities.dropItem(drop.item, drop.count, x + 0.5, y + 1.3, z + 0.5);
    }
    let yy = y + 1;
    while (true) {
      const id = this.world.get(x, yy, z);
      if (id !== SAND && id !== GRAVEL && !block(id)?.powderOf) break;
      let ty = yy - 1;
      while (ty > 0 && (this.world.get(x, ty - 1, z) === AIR || isLiquid(this.world.get(x, ty - 1, z)))) ty--;
      if (this.world.get(x, ty, z) !== AIR && !isLiquid(this.world.get(x, ty, z))) break;
      this.world.set(x, yy, z, AIR);
      this.world.set(x, ty, z, id);
      yy++;
    }
  }

  private explode(b: PrimedBomb) {
    this.explodeAt(b.x, b.y + 0.5, b.z, b.power, '爆弾の爆発', true);
  }

  /** 爆発（13 の 4章）。地形を壊し、プレイヤーと敵にダメージを与え、吹き飛ばす（16 の 2章） */
  explodeAt(x: number, cy: number, z: number, power: number, cause: string, breakTerrain: boolean) {
    if (breakTerrain) {
      const r = rngFor(this.seed, 'boom', this.tickCount, Math.floor(x), Math.floor(cy), Math.floor(z));
      const blocks = computeExplosion(this.world, x, cy, z, power, r, WATER);
      this.blasts.push({ blocks, power, cx: x, cy, cz: z, done: 0, broken: [] });
    }
    const p = this.player;
    const dist = Math.hypot(p.x - x, p.y + 0.9 - cy, p.z - z);
    this.sfx.explosion(power, dist);
    this.effects.explosion(x, cy, z, power, dist);
    const radius = power * 2;
    if (dist < radius) {
      const f = (1 - dist / radius) * power * 3 * B.explosion.knockback;
      const l = dist || 1;
      p.push(((p.x - x) / l) * f, Math.max(2, ((p.y + 0.9 - cy) / l) * f + 3), ((p.z - z) / l) * f);
      this.hurtPlayer(explosionDamage(Math.hypot(p.x - x, p.y - cy, p.z - z), power), cause);
    }
    // 敵にもダメージ（爆弾で敵を倒せる）
    for (const m of [...this.mobs.list]) {
      const d = Math.hypot(m.x - x, m.y - cy, m.z - z);
      if (d >= radius) continue;
      m.invuln = 0;
      if (this.mobs.hurt(m, explosionDamage(d, power), x, z, (1 - d / radius) * power * 3)) this.killMob(m);
    }
    // 近くの落とし物も飛ばす
    for (const it of this.entities.items) {
      const d = Math.hypot(it.x - x, it.y - cy, it.z - z);
      if (d < radius) { const f = (1 - d / radius) * 8; it.vx += ((it.x - x) / (d || 1)) * f; it.vy += f * 0.6; it.vz += ((it.z - z) / (d || 1)) * f; }
    }
  }

  /** プレイヤーがダメージを受ける（16 の 2章） */
  /** 溶岩と火（51 の 4章）。溶岩の中は 0.5秒ごとに 4、出たあとも 15秒燃えて 1秒ごとに 1。水に入れば消える */
  private lavaTick() {
    const p = this.player;
    const L = B.lava;
    const inLava = [0.1, 1.0].some((dy) => isLava(this.world.get(Math.floor(p.x), Math.floor(p.y + dy), Math.floor(p.z))));
    p.inLava = inLava;
    // 火のマスに入ると燃える（87 章）
    if (!inLava && [0.1, 1.0].some((dy) => block(this.world.get(Math.floor(p.x), Math.floor(p.y + dy), Math.floor(p.z)))?.fire)) {
      this.fireTicks = Math.max(this.fireTicks, B.fire.burnTicks);
      if (this.tickCount % 10 === 0 && !this.fireRes()) this.hurtPlayer(B.fire.damage, t('fire.burn'));
    }
    if (inLava) {
      this.fireTicks = L.fireTicks;
      if (this.tickCount % L.damageEveryTicks === 0 && !this.fireRes()) this.hurtPlayer(L.damage, t('lava.burn'));
    } else if (this.fireTicks > 0) {
      if (p.inWater) { this.fireTicks = 0; this.hud.setBurning(false); return; }
      this.fireTicks--;
      if (this.tickCount % L.fireDamageEveryTicks === 0 && !this.fireRes()) this.hurtPlayer(1, t('lava.fire'));
    }
    this.hud.setBurning(this.fireTicks > 0);
  }

  hurtPlayer(n: number, cause: string, bypassArmor = false) {
    if (this.creative || this.spectator) return; // クリエイティブはダメージなし（02 の 12章）
    // おちび（98 章）：敵の こうげきだけ 1。落ちる・やけど・爆発などは 0。体力は minHp より へらない
    const fromEnemy = this.enemyHit; this.enemyHit = false;
    if (this.baby) { if (!fromEnemy) return; n = Math.min(n, B.baby.hit, Math.max(0, this.health.hp - B.baby.minHp)); if (n <= 0) return; }
    const raw = n;
    // 防具で減らす（落下は減らない。本家と同じ）
    if (!bypassArmor) n = armoredDamage(n, this.armorPoints(), this.armorToughness());
    n *= this.pfx.damageMul(); // 耐性（ビーコン。88 章）
    if (this.dead || !this.health.damage(n, cause)) return;
    if (!bypassArmor) this.wearArmor(raw);
    this.health.exhaust(B.food.exhaust.damage);
    this.sfx.hurt();
    this.hud.hurt();
    if (this.health.dead && this.useTotem()) return;
    if (this.health.dead) this.die();
  }

  /** 攻撃を受けると防具が傷む：1つにつき max(1, ダメージ/4)。0 になると壊れて消える */
  private wearArmor(dmg: number) {
    if (this.baby) return;
    const w = Math.max(1, Math.floor(dmg / 4));
    this.armor.forEach((s, k) => {
      if (isEmpty(s) || s.dur === undefined) return;
      if (!shouldWear(s, Math.random)) return; // 長持ち
      s.dur -= w;
      if (s.dur <= 0) { this.hud.toast(t('armor.broke', { name: item(s.key)?.name ?? s.key }), 2000); this.armor[k] = empty(); }
    });
    this.hud.renderStatus();
  }

  private die() {
    this.dead = true;
    this.input.releaseAll();
    this.hold = null;
    this.breakBtn = false;
    this.breaking = null;
    this.ach.add('deaths');
    if (this.hardcore) { this.info.hardcoreOver = true; void this.saveNow(); } // ハードコアは1回きり（68 章）
    this.hud.showDeath(this.health.cause, this.hardcore);
  }

  /** ハードコアで倒れたあと：その場で見て回る（68 章） */
  spectate() {
    this.spectator = true;
    this.health.reset();
    this.dead = false;
    this.hud.hideDeath();
    this.hud.renderStatus();
    this.hud.toast(t('hc.spectate'), 4000);
  }

  /** リスポーン：小屋の前に戻る。試作版は持ち物をそのまま持って戻る（16 の 2章） */
  respawn() {
    if (this.hardcore) { this.spectate(); return; }
    const an = this.info.anchor;
    const anchorOk = !!an && (this.dim === 'nether' || true);
    if (anchorOk && an) { if (this.dim !== 'nether') this.travel('nether'); }
    else if (this.dim !== 'over') this.travel('over'); // ほかの世界で たおれたら 地上へ もどる（本家と同じ）
    const p = this.player;
    const s = anchorOk && an ? { x: an[0] + 0.5, y: an[1] + 1, z: an[2] + 0.5, yaw: p.yaw } : this.spawnPoint;
    if (an) { an[3] = Math.max(0, an[3] - 1); if (this.world.getChunk(Math.floor(an[0] / CHUNK), Math.floor(an[2] / CHUNK))) this.world.set(an[0], an[1], an[2], blockId(`respawn_anchor_${an[3]}`)); if (!an[3]) this.info.anchor = undefined; } // 1回ごとに 充電が へる
    p.x = s.x; p.y = s.y; p.z = s.z; p.yaw = s.yaw; p.pitch = -0.15;
    p.vx = p.vy = p.vz = 0; p.fallDistance = 0; p.landedFall = 0;
    // 遠くの 拠点で 地面が まだ 読みこまれていなければ、できるまで その高さで まつ（100 章）
    if (!this.world.getChunk(Math.floor(s.x / CHUNK), Math.floor(s.z / CHUNK))) { this.tpY = s.y - 1; this.tpExactY = s.y; this.tpHold = 200; }
    this.health.reset();
    this.restTicks = 0; this.slowLeft = 0; p.effectMul = 1; this.pfx.clear();
    // 戻った場所のすぐ近くの敵は消す（戻った瞬間にまたやられないように）
    for (const m of [...this.mobs.list]) if (Math.hypot(m.x - s.x, m.z - s.z) < 16) this.mobs.remove(m);
    this.dead = false;
    this.hud.hideDeath();
    this.hud.renderStatus();
    this.hud.mquiz.show('respawn'); // 復活のクイズ（48 章）
  }

  /** 図鑑に見つけた物を足す（32 の 5〜6章）。初めてなら豆知識を出す。full＝説明を全部出す（実験） */
  discover(key: string, full = false) {
    if (this.discovered.has(key)) return;
    const z = entry(key);
    if (!z) return;
    this.discovered.add(key);
    this.gainSkill('life', B.skills.xp.discover);
    const text = z.text[learnLevel()];
    this.tips.push({ kind: z.cat, label: t('tip.zukan', { cat: t('zukan.cat.' + z.cat) }), title: z.name, body: full ? text : firstSentence(text) });
  }

  /** 持ち物と近くの生き物を調べて、図鑑に足す */
  private checkDiscoveries() {
    for (const s of this.allSlots()) if (!isEmpty(s)) { const k = entryForItem(s.key); if (k) this.discover(k); }
    const p = this.player, D = B.learn.discoverDist;
    for (const m of this.mobs.list) if (Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z) < D) this.discover(m.kind);
    const story = storyNear(this.world.gen, p.x, p.y, p.z); // おはなし（37 の 4章）
    if (story) this.discover(story, true);
    // 豆知識は1つずつ、前のが消えてから出す
    if (!this.hud.tipBusy) { const tip = this.tips.shift(); if (tip) this.hud.showTip(tip); }
  }

  /** クイズに答える（32 の 7章）。正解なら true。初めての正解だけコインがもらえる */
  answerQuiz(id: string, choice: number): boolean {
    const qz = quizById(id);
    if (!qz) return false;
    const ok = qz.answer === choice;
    if (ok) {
      const first = !this.quizSolved.has(id);
      if (!isMadeQuiz(id)) this.quizSolved.add(id); // 学校の問題は 毎回 新しいので 覚えない（85 章）
      const qx = first ? B.learn.quizXp : B.learn.quizRepeatXp;
      if (first) addItem(this.allSlots(), 'ruin_coin', B.learn.quizCoin);
      this.gainXp(qx);
      this.gainSkill('life', qx);
      this.hud.renderHotbar();
    }
    return ok;
  }

  /** 遺跡コンパスの表示（31 の 4章）：一番近い地上の遺跡と地底都市の、向き（自分の向きから見た矢印）と距離 */
  compassLines(): string[] {
    const p = this.player;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = -fz, rz = fx;
    const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
    return (['ruin', 'city', 'mine', 'sea', 'sky'] as const).map((kind) => {
      const name = t('site.' + kind);
      const s: Site | undefined = sitesNear(this.world.gen, kind, p.x, p.z)[0];
      if (!s) return t('compass.none').replace('{name}', name);
      const dx = s.x - p.x, dz = s.z - p.z, dist = Math.round(Math.hypot(dx, dz));
      const rel = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
      const arrow = dist < 3 ? '●' : arrows[((Math.round(rel / (Math.PI / 4)) % 8) + 8) % 8];
      const line = t('compass.line').replace('{name}', name).replace('{arrow}', arrow).replace('{dist}', String(dist));
      return kind === 'sky' ? line + t('compass.height').replace('{y}', String(s.y)) : kind === 'sea' ? line + t('compass.seabed').replace('{y}', String(s.y + 1)) : kind !== 'ruin' ? line + t('compass.depth').replace('{y}', String(s.y + 1)) : line;
    });
  }

  /** 動物へのはたらきかけ（35 章）。何かしたら true（攻撃しない） */
  private interactAnimal(m: Mob): boolean {
    const PE = B.pets, key = this.heldKey();
    // 八塩折の酒（96 章）：ヤマタノオロチが よっぱらって しばらく 動けない（神話と同じ）
    if (key === 'yashiori_sake' && m.kind === 'yamata_orochi') { const D = B.orochi.drunkTicks; m.freeze = D; m.cooldown = D; m.drunk = this.time + D; this.useOne(); this.hud.toast(t('orochi.drunk'), 2400); this.effects.poof(m.x, m.y + 3, m.z, 0xf0e0a0); return true; }
    // ゾンビ村人（89 章）：金のリンゴで 治る
    if (ANIMAL_DEFS[m.kind]?.cure && key === 'golden_apple' && m.curing === undefined) { m.curing = B.mobs2.cureTicks; this.useOne(); this.hud.toast(t('mob.curing'), 1800); this.effects.poof(m.x, m.y + 1, m.z, 0xffd84a); return true; }
    // イノシシ兵：金の延べ棒をわたすと 何かと交換（本家と同じ。75 章）
    if (ANIMAL_DEFS[m.kind]?.barter && key === 'gold_ingot' && m.angry <= 0) { this.useOne(); for (const l of rollLoot(B.loot.barter as LootEntry[], Math.random).slice(0, 1)) this.entities.dropItem(l.item, l.count, m.x, m.y + 1, m.z, 0.4); this.hud.toast(t('nether.barter'), 1600); this.hud.renderHotbar(); return true; }
    // 名札（71 章）：名前を書いて付ける。名前のある生き物は 遠くても消えない
    if (key === 'name_tag') { this.nameMob(m); return true; }
    // リード（71 章）：つなぐと ついてくる。もう一度さわると外れる（リードはもどる）
    if (m.leash) { m.leash = false; this.give('lead', 1); this.hud.toast(t('lead.off'), 1400); return true; }
    if (key === 'lead' && isAnimal(m.kind) && !isMonster(m)) { m.leash = true; this.useOne(); this.hud.toast(t('lead.on', { name: m.name ?? MOB_NAMES[m.kind] ?? '' }), 1400); return true; }
    const ride = (PE.ride as Record<string, { speed: number; jump: number; seat: number }>)[m.kind];
    const say = (k: string, name?: string) => this.hud.toast(t(k).replace('{name}', name ?? MOB_NAMES[m.kind] ?? m.kind), 1600);
    if (ride && key === 'kura' && !m.saddled) { m.saddled = true; this.useOne(); say('pet.saddle'); return true; }
    if (ride && m.saddled && !this.player.sneaking && !this.riding) { this.mount(m); return true; }
    const food = (PE.tame as Record<string, string>)[m.kind];
    if (food && !m.tamed && key === food) {
      this.useOne();
      if (Math.random() < PE.tameChance + tameBonus(this.skillLv('life'))) { m.tamed = true; this.gainSkill('life', B.skills.xp.tame); this.achieve(this.ach.event('tame')); m.angry = 0; m.flee = 0; this.effects.poof(m.x, m.y + 1, m.z, 0xff6a8a); say('pet.tamed'); }
      else say('pet.tameTry');
      return true;
    }
    const milk = (PE.milk as Record<string, string>)[m.kind];
    if (milk && key === 'bucket') { this.useOne(); const left = addItem(this.allSlots(), milk, 1); if (left) this.entities.dropItem(milk, left, m.x, m.y + 1, m.z, 1); this.hud.renderHotbar(); this.gainSkill('life', B.skills.xp.milk); say('pet.milk'); return true; }
    const wool = (PE.shear as Record<string, string>)[m.kind];
    if (wool && key === 'hasami') {
      if (m.sheared) { say('pet.shearWait'); return true; }
      const [a, b] = PE.shearCount;
      this.entities.dropItem(wool, a + Math.floor(Math.random() * (b - a + 1)), m.x, m.y + 1, m.z, 1);
      this.mobs.setSheared(m, true);
      this.wearTool(1);
      this.gainSkill('life', B.skills.xp.shear);
      say('pet.sheared');
      return true;
    }
    return false;
  }

  /** 乗る（35 の 1章） */
  private mount(m: Mob) {
    const r = (B.pets.ride as Record<string, { speed: number; jump: number; seat: number }>)[m.kind];
    const p = this.player;
    this.riding = m;
    this.achieve(this.ach.event('ride'));
    m.ridden = true;
    p.x = m.x; p.z = m.z; p.y = m.y;
    p.speedMul = r.speed; p.jumpMul = r.jump; p.seat = r.seat;
    this.hud.toast(t('pet.ride').replace('{name}', MOB_NAMES[m.kind] ?? m.kind), 2200);
  }
  /** 降りる */
  dismount() {
    const m = this.riding, p = this.player;
    if (!m) return;
    this.riding = null;
    m.ridden = false;
    p.speedMul = 1; p.seat = 0;
    p.jumpMul = this.armor[3]?.key === 'pyon_boots' ? B.pets.pyonJump : 1;
    m.x = p.x + Math.cos(p.yaw) * 1.2; m.z = p.z - Math.sin(p.yaw) * 1.2;
    if (this.mobs.collides(this.world, m.kind, m.x, m.y, m.z)) { m.x = p.x; m.z = p.z; }
  }

  /** 保存してあったペットを、プレイヤーのそばに戻す（35 の 2章） */
  private restorePets() {
    if (!this.pendingPets.length) return;
    const p = this.player;
    if (!this.world.getChunk(Math.floor(p.x / CHUNK), Math.floor(p.z / CHUNK))) return;
    for (const pet of this.pendingPets.splice(0)) {
      const m = this.mobs.add(pet.kind, p.x + 1.5, p.y + 0.2, p.z + 1.5);
      m.saddled = pet.saddled; m.tamed = pet.tamed;
    }
  }

  /** 理科のはかせ（32 の 7章）：スポーンの小屋の近くにいれば、小屋の前に1人置く */
  private spawnHakase() {
    const [cx, cz] = this.world.gen.spawnChunk();
    const h = hutOrigins.get(cx + ',' + cz);
    if (!h) return;
    const hx = h[0] - 1.5, hz = h[2] + 3.5, p = this.player; // 小屋の横（スポーン地点の小屋の前とは別の所）
    if (Math.hypot(p.x - hx, p.z - hz) > B.learn.hakaseDist) return;
    if (this.mobs.list.some((m) => m.kind === 'hakase')) return;
    if (Math.hypot(p.x - hx, p.z - hz) < 1.5) return; // 重ならないように
    const y = this.world.surfaceY(Math.floor(hx), Math.floor(hz)) + 1;
    const m = this.mobs.add('hakase', hx, y, hz);
    m.home = { x: hx, z: hz };
  }

  /** 村人・見張りの塔のボウガン兵・沼の小屋のクスリマジョ（72 章） */
  private spawnStructMobs() {
    const p = this.player, g = this.world.gen, VD = B.villages.villagerDist;
    const JOB: Record<string, string> = { farmer: 'mura_noufu', librarian: 'mura_shisho', smith: 'mura_kaji', fisher: 'mura_ryoushi', shepherd: 'mura_hitsujikai' };
    for (const v of structsNear(g, 'village', p.x, p.z, 1)) {
      if (Math.hypot(v.x - p.x, v.z - p.z) > VD) continue;
      for (const h of planOf(g, v).houses) {
        const kind = JOB[h.job];
        if (this.mobs.list.some((m) => m.kind === kind && m.home && Math.hypot(m.home.x - h.x, m.home.z - h.z) < 1)) continue;
        if (Math.hypot(p.x - h.x, p.z - h.z) < 2) continue;
        const y = this.world.surfaceY(Math.floor(h.x), Math.floor(h.z)) + 1;
        if (y <= 1) continue;
        const m = this.mobs.add(kind, h.x, y, h.z);
        m.home = { x: h.x, z: h.z };
      }
    }
    // 日本列島の都市の 住む人（96 章）
    for (const c of CITIES) {
      if (Math.hypot(c.x - p.x, c.z - p.z) > B.japan.residentDist) continue;
      for (const h of cityPlan(g, c).houses) {
        const kind = JOB[h.job];
        if (this.mobs.list.some((m) => m.kind === kind && m.home && Math.hypot(m.home.x - h.x, m.home.z - h.z) < 1)) continue;
        if (Math.hypot(p.x - h.x, p.z - h.z) < 2) continue;
        const y = this.world.surfaceY(Math.floor(h.x), Math.floor(h.z)) + 1;
        if (y <= 1) continue;
        const m = this.mobs.add(kind, h.x, y, h.z);
        m.home = { x: h.x, z: h.z };
      }
    }
    // 富士山の 山小屋の人と 神主さん（105 章）
    if (this.dim === 'over' && Math.hypot(FUJI.x - p.x, FUJI.z - p.z) < B.fuji.radius + B.fuji.residentDist) {
      for (const h of fujiPlan(g).houses) {
        if (this.mobs.list.some((m) => m.kind === h.job && m.home && Math.hypot(m.home.x - h.x, m.home.z - h.z) < 1)) continue;
        if (Math.hypot(p.x - h.x, p.z - h.z) > B.fuji.residentDist || !this.world.getChunk(Math.floor(h.x / CHUNK), Math.floor(h.z / CHUNK))) continue;
        const m = this.mobs.add(h.job, h.x, h.y, h.z);
        m.home = { x: h.x, z: h.z };
      }
    }
    // テツノマモリ（89 章）：村に1体
    for (const v of structsNear(g, 'village', p.x, p.z, 1)) {
      if (Math.hypot(v.x - p.x, v.z - p.z) > B.mobs2.golemVillageDist) continue;
      if (this.mobs.list.filter((m) => m.kind === 'tetsu_mamori' && Math.hypot(m.x - v.x, m.z - v.z) < 40).length >= B.mobs2.golemKeep) continue;
      const y = this.world.surfaceY(v.x, v.z) + 1;
      if (y > 1 && Math.hypot(v.x - p.x, v.z - p.z) > 6) this.mobs.add('tetsu_mamori', v.x + 0.5, y, v.z + 0.5).home = { x: v.x, z: v.z };
    }
    if (this.peaceful) return;
    this.spawnSiteMobs();
    for (const o of structsNear(g, 'outpost', p.x, p.z, 1)) {
      const d = Math.hypot(o.x - p.x, o.z - p.z);
      if (d > 64 || d < 10) continue;
      const n = this.mobs.list.filter((m) => m.kind === 'bowgan' && Math.hypot(m.x - o.x, m.z - o.z) < 32).length;
      if (n >= B.villages.outpost.keep) continue;
      const a = Math.random() * Math.PI * 2, x = o.x + Math.cos(a) * 7, z = o.z + Math.sin(a) * 7;
      const y = this.world.surfaceY(Math.floor(x), Math.floor(z)) + 1;
      if (y > 1) { const b = this.mobs.add('bowgan', x, y, z); if (!this.mobs.list.some((m) => m.captain && Math.hypot(m.x - o.x, m.z - o.z) < 40)) { b.captain = true; this.hud.toast(t('raid.captainNear'), 1600); } }
    }
    for (const h of structsNear(g, 'hut', p.x, p.z, 1)) {
      const d = Math.hypot(h.x - p.x, h.z - p.z);
      if (d > 64 || d < 6 || this.mobs.list.some((m) => m.kind === 'kusurimajo' && Math.hypot(m.x - h.x, m.z - h.z) < 12)) continue;
      const y = this.world.surfaceY(h.x, h.z) + 1;
      const m = this.mobs.add('kusurimajo', h.x + 0.5, y, h.z + 0.5);
      m.home = { x: h.x + 0.5, z: h.z + 0.5 };
    }
  }

  /** NPC との交換（31 の 5章）。交換できたら true */
  trade(npcKey: string, index: number): boolean {
    const tr = (NPCS as NpcDef[]).find((n) => n.key === npcKey)?.trades[index];
    if (!tr) return false;
    const all = this.allSlots();
    if (!this.creative && tr.give.some((g) => countOf(all, g.item) < g.count)) return false;
    if (!this.creative) for (const g of tr.give) removeItem(all, g.item, g.count);
    const left = addItem(all, tr.get.item, tr.get.count);
    if (left > 0) this.entities.dropItem(tr.get.item, left, this.player.x, this.player.y + 1, this.player.z, 1);
    this.hud.toast(t('trade.done').replace('{name}', item(tr.get.item)?.name ?? tr.get.item), 1400);
    this.achieve(this.ach.event('trade'));
    this.hud.renderHotbar();
    return true;
  }

  /** 画面の点の先に敵がいれば攻撃する（16 の 5章）。攻撃したら true */
  private tryAttack(sx: number, sy: number): boolean {
    if (this.paused || this.dead || this.spectator) return false;
    if (this.breakVehicle(sx, sy)) return true; // ボート・トロッコをこわす（73 章）
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const d = this.raycaster.ray.direction, o = this.renderer.camera.position;
    const p = this.player;
    const camDist = Math.hypot(o.x - p.eyeX(), o.y - p.eyeY(), o.z - p.eyeZ());
    const got = this.mobs.pick(o.x, o.y, o.z, d.x, d.y, d.z, B.mobs.attackReach + camDist + 4);
    if (!got) return false;
    const m = got.mob;
    const block = this.world.raycast(o.x, o.y, o.z, d.x, d.y, d.z, got.dist);
    if (block) return false; // 壁の向こうは叩けない
    // NPC：叩かずに「話す・交換」の画面を開く（31 の 5章）
    if (ANIMAL_DEFS[m.kind]?.npc) {
      if (Math.hypot(m.x - p.x, m.z - p.z) > B.mobs.attackReach + 1.5) return true;
      if (m.kind === 'kannushi') { this.kannushiTalk(); return true; } // 富士山（105 章）
      if (m.kind === 'kaguyahime') { this.kaguyaTalk(); return true; } // 月の都（107 章）
      if (m.kind === 'tsuki_usagi') { this.usagiTalk(); return true; }
      if (m.kind === 'koyaban') { this.koyabanTalk(m); return true; }
      if (!this.hud.inv.isOpen) this.hud.inv.open('trade', m.kind);
      return true;
    }
    // 動物と暮らす（35 章）：くら・乗る・手なずける・乳しぼり・毛刈り
    if (Math.hypot(m.x - p.x, m.z - p.z) < B.mobs.attackReach + 1 && this.interactAnimal(m)) return true;
    const key = this.heldKey();
    const weapon = key ? item(key)?.weapon : undefined;
    // 遠すぎる敵：当たらないが、うっかりブロックを置いたり壊したりしないように操作は使い切る
    // 槍は遠くまで、短剣は近くだけ届く（52 の 1章）
    if (Math.hypot(m.x - p.eyeX(), m.y + 0.9 - p.eyeY(), m.z - p.eyeZ()) > B.mobs.attackReach + (weapon?.reach ?? 0) + 0.6) return true;
    if (this.attackCd > 0) return true; // 振ったばかり（大剣・戦鎚は間が長い）
    if (this.guardTicks > 0) return true; // 盾を構えている間は攻撃できない（本家と同じ）
    this.swing = 0.01;
    const dmgTable = B.mobs.attackDamage as Record<string, number>;
    let dmg = (weapon?.damage ?? (key ? dmgTable[key] : undefined) ?? dmgTable.none) + sharpBonus(this.slots[this.selected]) + attackBonus(this.skillLv('attack')) + this.armorAttack();
    dmg = Math.max(0, dmg + this.pfx.attackAdd()); // 力・弱さのくすり（76 章）
    // メイス（90 章）：落ちながら たたくと、落ちた高さで強くなる。落ちたダメージは受けない
    if (key === 'mace' && p.fallDistance > B.mace.minFall) { dmg += maceBonus(p.fallDistance); p.fallDistance = 0; p.vy = Math.max(p.vy, 4); this.sfx.explosion(0.5, 0); this.effects.blockBreak(blockId('stone'), m.x - 0.5, m.y, m.z - 0.5); }
    if (m.invuln > 0) return true;
    this.attackCd = weapon?.cooldownTicks ?? 0;
    // クレリアの剣：魔物（襲ってくる敵）には威力が上がる（52 の 3章）
    if (weapon?.holyBonus && isMonster(m)) dmg += weapon.holyBonus;
    if (key === 'trident' && isAquatic(m)) dmg += impalingRank(this.slots[this.selected]) * B.trident.impalingPerLevel; // 串刺し（55 の 2章）
    // 会心（短剣・刀・レイピア）
    if (weapon?.crit && Math.random() < weapon.crit.chance) {
      dmg *= weapon.crit.mul;
      this.hud.toast(t('weapon.crit'), 600);
      this.effects.blockBreak(blockId('gold_ore'), m.x - 0.5, m.y + 0.6, m.z - 0.5);
    }
    this.sfx.hit();
    this.health.exhaust(B.food.exhaust.attack);
    const el = weapon?.element;
    const dead = this.mobs.hurt(m, dmg, p.x, p.z, B.mobs.knockback * (weapon?.knockMul ?? 1) * (el === 'wind' ? B.element.wind.knockMul : 1));
    if (el) this.elementHit(m, el);
    // 剣のなぎ払い：当てた敵の周りの敵にも（17 の 6章）
    if (weapon?.sweep) {
      for (const o of [...this.mobs.list]) {
        if (o === m || Math.hypot(o.x - m.x, o.z - m.z) > (weapon.sweepRadius ?? 1.5)) continue;
        if (this.mobs.hurt(o, weapon.sweep, p.x, p.z, B.mobs.knockback * 0.5)) this.killMob(o);
      }
    }
    if (key && item(key)?.tool && item(key)!.tool!.type !== 'none') this.wearTool(weapon ? B.mobs.weaponWear : B.mobs.toolWear);
    if (dead) this.killMob(m);
    return true;
  }

  /** 属性の剣（53 章）：当てた敵と、まわりの敵に効く。見た目のかけらも出す */
  private elementHit(m: Mob, el: 'flame' | 'ice' | 'wind') {
    const E = B.element, p = this.player;
    const near = (r: number) => this.mobs.list.filter((o) => o !== m && Math.hypot(o.x - m.x, o.z - m.z) <= r && Math.abs(o.y - m.y) < 3);
    const burst = (key: string, x: number, y: number, z: number, n: number) => { for (let i = 0; i < n; i++) this.effects.blockBreak(blockId(key), x - 0.5 + (Math.random() - 0.5) * 1.5, y + Math.random() * 1.2, z - 0.5 + (Math.random() - 0.5) * 1.5); };
    if (el === 'flame') {
      this.mobs.addStatus(m, 'burn', E.flame.burnTicks);
      for (const o of near(E.flame.areaRadius)) { this.mobs.addStatus(o, 'burn', E.flame.areaBurnTicks); burst('lava', o.x, o.y, o.z, 1); }
      burst('lava', m.x, m.y, m.z, 3);
      this.hud.toast(t('element.flame'), 700);
    } else if (el === 'ice') {
      this.mobs.addStatus(m, 'freeze', E.ice.freezeTicks);
      this.mobs.addStatus(m, 'slow', E.ice.slowTicks);
      for (const o of near(E.ice.areaRadius)) { this.mobs.addStatus(o, 'slow', E.ice.areaSlowTicks); burst('glass', o.x, o.y, o.z, 1); }
      burst('glass', m.x, m.y, m.z, 3);
      this.hud.toast(t('element.ice'), 700);
    } else {
      if (m.kind !== 'giant') m.vy = Math.max(m.vy, E.wind.lift);
      for (const o of near(E.wind.areaRadius)) {
        if (o.tamed || o.ridden || ANIMAL_DEFS[o.kind]?.npc || o.kind === 'tomaragon' || o.kind === 'leviathan') continue;
        const dx = o.x - p.x, dz = o.z - p.z, l = Math.hypot(dx, dz) || 1;
        const k = o.kind === 'giant' ? B.mobs.giant.knockbackTaken : 1;
        o.vx += (dx / l) * E.wind.areaKnock * k; o.vz += (dz / l) * E.wind.areaKnock * k;
        if (o.kind !== 'giant') { o.vy = Math.max(o.vy, E.wind.areaLift); o.onGround = false; }
        o.invuln = Math.max(o.invuln, B.mobs.invulnTicks); // 飛ばされている間は歩けない（0.5秒）
        burst('leaves', o.x, o.y, o.z, 1);
      }
      burst('leaves', m.x, m.y, m.z, 3);
      this.hud.toast(t('element.wind'), 700);
    }
  }

  /** 弓を持っているなら、画面の点の方向へ矢を撃つ（17 の 6章）。撃とうとしたら true */
  private tryShoot(sx: number, sy: number): boolean {
    const key = this.heldKey();
    // 骨を持ってタップ → 投げる（25 の 1章）。ブロックや敵を狙ったところへ山なりに飛ぶ
    if (key === 'bone') {
      if (this.bowCooldown > 0) return true;
      this.bowCooldown = B.bone.cooldownTicks;
      const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.renderer.camera);
      const d = this.raycaster.ray.direction;
      const p = this.player;
      this.arrows.throwBone(p.eyeX() + d.x * 0.5, p.eyeY() - 0.1 + d.y * 0.5, p.eyeZ() + d.z * 0.5, d.x, d.y, d.z, B.bone.speed, B.bone.damage);
      this.swing = 0.01;
      this.useOne();
      return true;
    }
    const w = key ? item(key)?.weapon : undefined;
    if (key === 'trident' && w?.thrown) return this.throwTrident(sx, sy, w);
    if (key === 'fishing_rod') return this.useRod(sx, sy);
    if (key === 'rocket') {
      // ロケット花火（73 章）：エリトラで飛んでいる間だけ、1秒 前へおされる
      if (!this.player.gliding) { this.hud.toast(t('veh.rocketGlide'), 1600); return true; }
      this.player.boost = B.elytra.rocketTicks;
      if (!this.creative) { this.useOne(); this.hud.renderHotbar(); }
      this.effects.poof(this.player.x, this.player.y, this.player.z, 0xffa040);
      this.sfx.fuse();
      return true;
    }
    if (key === 'ender_eye') { this.throwEye(); return true; }
    if (key === 'treasure_map') { this.readMap(); return true; }
    if (key && this.useExtraItem(key, sx, sy)) return true; // 88〜90 章：望遠鏡・まとめ袋・風の玉
    if (key === 'warp_dama') {
      // ワープだま（69 章）：投げて、落ちた所へワープする
      if (this.bowCooldown > 0) return true;
      this.bowCooldown = B.snowball.cooldownTicks;
      const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.renderer.camera);
      const d = this.raycaster.ray.direction, p = this.player;
      this.arrows.throwSnowball(p.eyeX() + d.x * 0.5, p.eyeY() - 0.1 + d.y * 0.5, p.eyeZ() + d.z * 0.5, d.x, d.y, d.z, B.warpDama.speed, true);
      if (!this.creative) { this.useOne(); this.hud.renderHotbar(); }
      this.swing = 0.01;
      return true;
    }
    if (key === 'snowball') {
      // 雪玉を投げる（63 章）：1つ使う
      if (this.bowCooldown > 0) return true;
      this.bowCooldown = B.snowball.cooldownTicks;
      const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.renderer.camera);
      const d = this.raycaster.ray.direction, p = this.player;
      this.arrows.throwSnowball(p.eyeX() + d.x * 0.5, p.eyeY() - 0.1 + d.y * 0.5, p.eyeZ() + d.z * 0.5, d.x, d.y, d.z, B.snowball.speed);
      if (!this.creative) { this.useOne(); this.hud.renderHotbar(); }
      this.swing = 0.01;
      return true;
    }
    if (!w?.arrow) return false;
    if (this.guardTicks > 0) return true; // 盾を構えている間は撃てない（本家と同じ）
    if (this.bowCooldown > 0) return true;
    // 矢を1本使う（54 章）。クリエイティブは減らない
    if (!this.creative && !this.easy && !takeAmmo(this.allSlots())) { this.hud.toast(t('ammo.none'), 1400); this.bowCooldown = 10; return true; }
    this.hud.renderHotbar();
    this.bowCooldown = w.cooldownTicks ?? 12;
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const d = this.raycaster.ray.direction;
    const p = this.player;
    this.arrows.shoot(p.eyeX() + d.x * 0.5, p.eyeY() - 0.1 + d.y * 0.5, p.eyeZ() + d.z * 0.5, d.x, d.y, d.z, w.speed ?? 30, (w.arrow ?? 6) * powerMultiplier(this.slots[this.selected]), !this.creative && !this.easy);
    this.swing = 0.01;
    this.sfx.hit();
    this.wearTool(1);
    return true;
  }

  /** トライデントを投げる（54 章）。指の先に届く敵がいれば、投げずに突く（false を返して近接へ） */
  private throwTrident(sx: number, sy: number, w: NonNullable<ItemDef['weapon']>): boolean {
    if (this.guardTicks > 0) return true;
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const d = this.raycaster.ray.direction, o = this.renderer.camera.position, p = this.player;
    const camDist = Math.hypot(o.x - p.eyeX(), o.y - p.eyeY(), o.z - p.eyeZ());
    const got = this.mobs.pick(o.x, o.y, o.z, d.x, d.y, d.z, B.mobs.attackReach + camDist + 0.6);
    if (got && Math.hypot(got.mob.x - p.eyeX(), got.mob.y + 0.9 - p.eyeY(), got.mob.z - p.eyeZ()) <= B.mobs.attackReach + 0.6) return false;
    if (this.bowCooldown > 0) return true;
    const sl = this.slots[this.selected];
    if (sl.broken || (sl.dur !== undefined && sl.dur <= 1)) { this.hud.toast(t('trident.worn'), 1600); return true; } // 本家：残り1では投げられない
    // 激流（55 の 2章）：投げずに自分が飛び出す。水の中か雨の中だけ（本家と同じ）
    const rip = riptideRank(sl);
    if (rip > 0) {
      const sky = this.world.surfaceY(Math.floor(p.x), Math.floor(p.z)) <= p.y;
      const under = p.inWater && isLiquid(this.world.get(Math.floor(p.x), Math.floor(p.eyeY()), Math.floor(p.z)));
      if (!p.inWater && !(this.weather.raining && sky)) { this.hud.toast(t('trident.riptideDry'), 1600); return true; }
      const T = B.trident, dist = riptideDistance(rip, under), sp = dist / (T.riptideDashTicks / 20);
      p.dash = { vx: d.x * sp, vy: d.y * sp, vz: d.z * sp, t: T.riptideDashTicks / 20 };
      this.bowCooldown = w.throwCooldownTicks ?? 10;
      this.wearTool(1);
      this.swing = 0.01;
      this.sfx.hit();
      this.effects.blockBreak(blockId('water'), p.x - 0.5, p.y, p.z - 0.5);
      return true;
    }
    this.bowCooldown = w.throwCooldownTicks ?? 10;
    const extra = { dur: sl.dur !== undefined ? sl.dur - 1 : undefined, ench: sl.ench };
    if (!this.infinite) { this.slots[this.selected] = { key: '', count: 0 }; this.hud.renderHotbar(); }
    this.arrows.throwTrident(p.eyeX() + d.x * 0.5, p.eyeY() - 0.1 + d.y * 0.5, p.eyeZ() + d.z * 0.5, d.x, d.y, d.z, w.throwSpeed ?? 25, w.thrown ?? 8, extra, { loyal: loyaltyRank(sl), channel: channelingRank(sl) > 0, impale: impalingRank(sl) });
    this.swing = 0.01;
    this.sfx.hit();
    return true;
  }

  /** やさしいルール（56 章）。設定で切りかえる。はじめは やさしい */
  /** 今の難しさ。ハードコアは いつも むずかしい（68 章） */
  get diff(): Difficulty { return this.hardcore ? 'hard' : this.settings.rules; }
  get easy(): boolean { return kidRules(this.diff); }
  get peaceful(): boolean { return this.diff === 'peaceful'; }
  /** おちび（98 章）：3さいでも遊べる */
  get baby(): boolean { return this.diff === 'baby'; }
  /** 物が へらない：クリエイティブと おちび */
  get infinite(): boolean { return this.creative || this.baby; }
  /** 敵から受けた ダメージか（おちびは 敵の ダメージ だけ うける） */
  private enemyHit = false;
  /** 敵から受けるダメージ：難しさで変わる（本家と同じ。67 章） */
  private enemyDmg(n: number): number { this.enemyHit = true; return mobDamage(this.diff, n); }
  setRules(r: Difficulty) {
    if (this.hardcore) return; // ハードコアは変えられない（68 章）
    this.settings.rules = r;
    saveSettings(this.settings);
    this.applyRules();
  }
  /** 難しさを今の世界に当てはめる。ピースにしたら、いる敵は消える（本家と同じ） */
  private applyRules() {
    const r = this.diff;
    this.player.noKnockback = kidRules(r);
    this.mobs.easy = kidRules(r);
    this.mobs.hard = r === 'hard';
    this.health.starveFloor = starveFloor(r);
    this.health.peaceful = r === 'peaceful' || r === 'baby';
    this.mobs.baby = r === 'baby';
    this.player.babyFly = r === 'baby';
    if (r === 'peaceful') for (const m of [...this.mobs.list]) if (isMonster(m) && !ANIMAL_DEFS[m.kind]?.npc) this.mobs.remove(m);
  }

  /** 釣り竿（66 章）：水へ うきを投げる。うきが しずんだ時にタップすると釣れる。それ以外でタップすると引きあげるだけ */
  private useRod(sx: number, sy: number): boolean {
    if (this.fish) {
      const f = this.fish;
      if (f.bite > 0) {
        const got = rollCatch(Math.random);
        const left = addItem(this.allSlots(), got.item, 1);
        if (left) this.entities.dropItem(got.item, left, this.player.x, this.player.y + 1, this.player.z, 0.2);
        this.wearTool(1);
        this.gainSkill('life', B.skills.xp.milk);
        if (got.kind === 'fish') this.achieve(this.ach.event('fish'), this.ach.add('fished'));
        this.hud.toast(t(got.kind === 'fish' ? 'fish.got' : got.kind === 'treasure' ? 'fish.treasure' : 'fish.junk', { name: item(got.item)!.name }), 1800);
        this.sfx.place();
        this.hud.renderHotbar();
      }
      this.endFishing();
      return true;
    }
    const w = this.pickFluid(sx, sy);
    if (!w || !isLiquid(w.id) || Math.hypot(w.x + 0.5 - this.player.x, w.z + 0.5 - this.player.z) > B.fishing.reach) { this.hud.toast(t('fish.water'), 1600); return true; }
    let y = w.y;
    while (isLiquid(this.world.get(w.x, y + 1, w.z))) y++; // 水面まで
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshLambertMaterial({ color: 0xe03030 }));
    mesh.position.set(w.x + 0.5, y + 0.95, w.z + 0.5);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xdddddd }));
    this.renderer.scene.add(mesh, line);
    this.fish = { x: w.x + 0.5, y: y + 0.95, z: w.z + 0.5, wait: waitTicks(Math.random), bite: 0, mesh, line };
    this.swing = 0.01;
    return true;
  }

  private endFishing() {
    const f = this.fish;
    if (!f) return;
    this.renderer.scene.remove(f.mesh, f.line);
    f.mesh.geometry.dispose(); (f.mesh.material as THREE.Material).dispose();
    f.line.geometry.dispose(); (f.line.material as THREE.Material).dispose();
    this.fish = null;
  }

  /** うきの様子（毎ティック）：待つ → しずむ（かかった）→ 時間切れで また待つ */
  private fishTick() {
    const f = this.fish;
    if (!f) return;
    const p = this.player;
    if (this.heldKey() !== 'fishing_rod' || Math.hypot(f.x - p.x, f.z - p.z) > B.fishing.reach + 4) { this.endFishing(); return; }
    if (f.bite > 0) {
      if (--f.bite === 0) f.wait = waitTicks(Math.random); // にげられた
    } else if (--f.wait <= 0) {
      f.bite = this.easy ? B.fishing.biteTicksEasy : B.fishing.biteTicks;
      this.hud.toast(t('fish.bite'), 900);
      this.sfx.hit();
      this.effects.blockBreak(blockId('water'), f.x - 0.5, f.y - 0.8, f.z - 0.5);
    }
    f.mesh.position.y = f.y + (f.bite > 0 ? -0.25 : Math.sin(this.tickCount * 0.2) * 0.03);
    const pos = f.line.geometry.getAttribute('position') as THREE.BufferAttribute;
    pos.setXYZ(0, p.x, p.eyeY() - 0.3, p.z);
    pos.setXYZ(1, f.mesh.position.x, f.mesh.position.y + 0.08, f.mesh.position.z);
    pos.needsUpdate = true;
  }

  /** 87 章：雷雨の雷・火・自然の育ち（毎ティック） */
  private natureTick() {
    if (this.dim !== 'over') return;
    if (this.boltLeft > 0 && --this.boltLeft === 0) this.effects.clearBolt();
    if (this.weather.strike(Math.random)) this.thunderStrike();
    if (this.tickCount % B.fire.every === 0 && this.fires.size) this.fireTick();
    if (this.tickCount % B.nature.randomEvery === 0) this.randomTicks();
    if (this.tickCount % 100 === 0) this.scanBushes();
  }

  /** 雷が落ちる：プレイヤーの近くの地面。近くの敵とプレイヤーにダメージ、燃える物があれば火（やさしいモードは火がつかない） */
  thunderStrike(x?: number, z?: number) {
    const T = B.thunder, p = this.player;
    if (x === undefined || z === undefined) { const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * T.radius; x = Math.floor(p.x + Math.cos(a) * d); z = Math.floor(p.z + Math.sin(a) * d); }
    if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) return;
    const y = this.world.surfaceY(x, z);
    const dist = Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z);
    this.effects.bolt(x + 0.5, y + 1, z + 0.5);
    this.boltLeft = T.boltTicks;
    const fl = document.getElementById('flash');
    if (fl) { fl.style.transition = 'none'; fl.style.opacity = String(Math.max(0.25, 0.8 - dist / 80)); requestAnimationFrame(() => { fl.style.transition = 'opacity .5s'; fl.style.opacity = '0'; }); }
    this.sfx.explosion(0.9, dist);
    for (const m of [...this.mobs.list]) if (Math.hypot(m.x - x - 0.5, m.z - z - 0.5) < 3 && Math.abs(m.y - y) < 4) this.lightning(m, false);
    if (dist < 2.5 && Math.abs(p.y - y - 1) < 3 && !this.easy) { this.hurtPlayer(T.damage, t('thunder.hit')); this.fireTicks = Math.max(this.fireTicks, B.fire.burnTicks); }
    if (T.fireOnStrike && !this.easy && canHoldFire((a, b, c) => this.world.get(a, b, c), x, y + 1, z) && block(this.world.get(x, y, z))?.solid) this.setFire(x, y + 1, z);
  }

  /** 火を置く（場所を覚えて、年れいを数える） */
  setFire(x: number, y: number, z: number) {
    this.world.set(x, y, z, blockId('fire'));
    this.fires.set(`${x},${y},${z}`, 0);
  }

  private fireTick() {
    const get = (a: number, b: number, c: number) => this.world.get(a, b, c);
    for (const [k, age] of [...this.fires]) {
      const [x, y, z] = k.split(',').map(Number);
      if (!block(get(x, y, z))?.fire) { this.fires.delete(k); continue; }
      const wet = this.weather.raining && this.world.surfaceY(x, z) < y;
      const st = fireStep(get, x, y, z, age, wet, !this.easy, Math.random);
      if (st.out) { this.world.set(x, y, z, AIR); this.fires.delete(k); continue; }
      this.fires.set(k, age + 1);
      for (const [bx, by, bz] of st.burn) { const id = get(bx, by, bz); this.decor.remove(this.pk(bx, by, bz)); this.world.set(bx, by, bz, AIR); if (Math.random() < 0.5 && canHoldFire(get, bx, by, bz)) this.setFire(bx, by, bz); this.effects.blockBreak(id, bx, by, bz); }
      for (const [fx, fy, fz] of st.spread) if (this.fires.size < 400) this.setFire(fx, fy, fz);
    }
  }

  /** ランダムな場所を調べて、ゆっくり変わる物を動かす（本家の「ランダムティック」と同じ考え） */
  private randomTicks() {
    const N = B.nature, p = this.player, R = N.randomRadius, r = Math.random;
    const get = (a: number, b: number, c: number) => this.world.get(a, b, c);
    for (let i = 0; i < N.randomTicks; i++) {
      const x = Math.floor(p.x + (r() * 2 - 1) * R), z = Math.floor(p.z + (r() * 2 - 1) * R), y = Math.max(1, Math.min(126, Math.floor(p.y + (r() * 2 - 1) * 32)));
      const id = get(x, y, z);
      if (id === AIR) continue;
      const d = block(id);
      if (!d) continue;
      if (d.fire) { if (!this.fires.has(`${x},${y},${z}`)) this.fires.set(`${x},${y},${z}`, 0); continue; }
      if (d.powderOf) { this.concreteCheck(x, y, z); continue; }
      // 大釜：雨の空の下で ときどき水がたまる（88 章）
      if (d.key === 'cauldron' && this.weather.raining && this.world.surfaceY(x, z) <= y && r() < 0.3) { this.world.set(x, y, z, blockId('cauldron_water')); continue; }
      if (d.budding && r() < N.buddingChance) {
        const [dx, dy, dz] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][Math.floor(r() * 6)];
        if (get(x + dx, y + dy, z + dz) === AIR) this.world.set(x + dx, y + dy, z + dz, blockId('amethyst_cluster'));
        continue;
      }
      if ((d.bamboo || d.kelp) && r() < (d.bamboo ? N.bambooGrow : N.kelpGrow)) {
        let top = y; while (get(x, top + 1, z) === id) top++;
        let bot = y; while (get(x, bot - 1, z) === id) bot--;
        const above = get(x, top + 1, z);
        const ok = d.bamboo ? above === AIR && top - bot + 1 < N.bambooMax : isLiquid(above) && isLiquid(get(x, top + 2, z)) && top - bot + 1 < N.kelpMaxH;
        if (ok) this.world.set(x, top + 1, z, id);
        continue;
      }
      if (d.lava && !this.easy && r() < B.fire.lavaIgnite) {
        const tx = x + Math.floor(r() * 3) - 1, ty = y + 1 + Math.floor(r() * 2), tz = z + Math.floor(r() * 3) - 1;
        if (get(tx, ty, tz) === AIR && nearFuel(get, tx, ty, tz)) this.setFire(tx, ty, tz);
      }
    }
  }

  /** ホタルの茂みをさがして、夜にホタルを飛ばす */
  private scanBushes() {
    const p = this.player, list: [number, number, number][] = [];
    const bush = blockId('firefly_bush');
    for (let dz = -16; dz <= 16; dz++) for (let dx = -16; dx <= 16; dx++) {
      const x = Math.floor(p.x) + dx, z = Math.floor(p.z) + dz, y = this.world.surfaceY(x, z);
      for (let yy = y; yy <= y + 2; yy++) if (this.world.get(x, yy, z) === bush) { list.push([x, yy, z]); break; }
    }
    this.ambient.bushes = list;
  }

  /** スポンジ：まわり（7マス以内・65こまで）の水を吸って、ぬれたスポンジになる（本家と同じ数） */
  private absorb(x: number, y: number, z: number) {
    const N = B.nature;
    const q: [number, number, number, number][] = [[x, y, z, 0]], seen = new Set<string>([`${x},${y},${z}`]);
    let n = 0;
    while (q.length && n < N.spongeMax) {
      const [cx, cy, cz, dd] = q.shift()!;
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const nx = cx + dx, ny = cy + dy, nz = cz + dz, k = `${nx},${ny},${nz}`;
        if (seen.has(k) || dd + 1 > N.spongeRadius) continue;
        seen.add(k);
        const id = this.world.get(nx, ny, nz);
        if (!isLiquid(id) && !block(id)?.waterlogged) continue;
        this.world.set(nx, ny, nz, AIR);
        n++;
        q.push([nx, ny, nz, dd + 1]);
        if (n >= N.spongeMax) break;
      }
    }
    if (n) { this.world.set(x, y, z, blockId('wet_sponge')); this.hud.toast(t('sponge.absorb', { n }), 1400); }
  }

  // ================= 88〜90 章：作業台・道具・生き物・建物 =================

  /** 毎ティック */
  private extrasTick() {
    const p = this.player;
    if (this.tickCount % B.stations.beaconEvery === 0) this.beaconTick();
    if (this.dim === 'over') {
      if (this.tickCount % 20 === 0) { this.trialTick(); this.raidTick(); }
      if (this.tickCount % B.mobs2.fatigueEvery === 0) for (const m of this.mobs.list) if (ANIMAL_DEFS[m.kind]?.fatigue && Math.hypot(m.x - p.x, m.y - p.y, m.z - p.z) < B.mobs2.fatigueRange && !this.creative) { this.pfx.add('fatigue', this.easy ? 1 : 3, B.mobs2.fatigueTicks); this.hud.toast(t('mob.fatigue'), 2200); break; }
      // 凶兆の時間切れ
      if (this.info.omen && this.time > this.info.omen) this.info.omen = undefined;
      // 大釜：雨の空の下で たまに水がたまる・とがった鍾乳石の下でも（本家と同じ考え）
    }
    this.japanTick();
    // 望遠鏡：持っている間だけ ズーム
    if (this.zoom && this.heldKey() !== 'spyglass') this.setZoom(false);
  }

  private setZoom(on: boolean) {
    this.zoom = on;
    this.renderer.camera.fov = on ? B.stations.spyglassFov : 70;
    this.renderer.camera.updateProjectionMatrix();
    document.getElementById('vignette')?.classList.toggle('spy', on);
  }

  /** 作業台・道具をタップ。使ったら true */
  private tapStation(hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number; id: number }, def: ItemDef | undefined, target: ReturnType<typeof block>, bkey: string): boolean {
    const st = target?.station, key = def?.key ?? '';
    const set = (k: string) => this.world.set(hit.x, hit.y, hit.z, blockId(k));
    // 富士山頂の 郵便局の ポスト（105 章）
    if (this.dim === 'over' && hit.id === blockId('concrete_red') && Math.hypot(hit.x - FUJI.x, hit.z - FUJI.z) < 20 && isPostBox(fujiPlan(this.world.gen), hit.x, hit.y, hit.z)) { this.postTalk(); return true; }
    // あやしい砂・砂利：はけで ほる
    if (target?.suspicious) {
      if (!def?.brush) { this.hud.toast(t('brush.need'), 1600); return true; }
      const n = (this.brushing.get(bkey) ?? 0) + 1;
      this.effects.blockBreak(hit.id, hit.x, hit.y, hit.z);
      this.sfx.place();
      if (n < B.stations.brushTaps) { this.brushing.set(bkey, n); return true; }
      this.brushing.delete(bkey);
      set(target.suspicious);
      const got = rollLoot(B.loot.archaeology as LootEntry[], Math.random)[0] ?? { item: 'pottery_sherd', count: 1 };
      this.entities.dropItem(got.item, got.count, hit.x + 0.5, hit.y + 1.1, hit.z + 0.5, 0.2);
      this.hud.toast(t('brush.found', { name: item(got.item)?.name ?? got.item }), 1800);
      this.wearTool(1);
      return true;
    }
    // ミツクビを呼ぶ：ソウルサンドの T 字の上に、黒い頭がい骨3つ
    if (key === 'wither_skull' && target?.key === 'soul_sand') {
      const cells = isWitherT((a, b, c) => this.world.get(a, b, c), hit.x, hit.y, hit.z);
      if (!cells) { this.hud.toast(t('wither.shape'), 2200); return true; }
      if (countOf(this.allSlots(), 'wither_skull') < 3 && !this.creative) { this.hud.toast(t('wither.need3'), 2200); return true; }
      if (this.peaceful) { this.hud.toast(t('wither.peaceful'), 2000); return true; }
      if (!this.creative) removeItem(this.allSlots(), 'wither_skull', 3);
      for (const [x, y, z] of cells) this.world.set(x, y, z, AIR);
      const m = this.mobs.add('mitsukubi', hit.x + 0.5, hit.y, hit.z + 0.5);
      m.angry = 999999;
      this.sfx.explosion(1, 0); this.hud.toast(t('wither.come'), 2600); this.hud.renderHotbar();
      return true;
    }
    if (!st) return false;
    switch (st) {
      case 'cauldron': {
        const full = target!.key === 'cauldron_water';
        if (!full && key === 'water_bucket') { set('cauldron_water'); if (!this.creative) { this.useOne(); this.give('bucket', 1); } this.sfx.place(); return true; }
        if (full && key === 'bucket') { set('cauldron'); if (!this.creative) { this.useOne(); this.give('water_bucket', 1); } this.sfx.place(); return true; }
        if (full && key === 'glass_bottle') { set('cauldron'); if (!this.creative) { this.useOne(); this.give('potion_water', 1); } this.sfx.place(); return true; }
        this.hud.toast(t(full ? 'cauldron.full' : 'cauldron.empty'), 1600);
        return true;
      }
      case 'composter': {
        if (target!.key === 'composter_ready') { set('composter'); this.composts.delete(bkey); this.entities.dropItem('bone_meal', 1, hit.x + 0.5, hit.y + 1.1, hit.z + 0.5, 0.2); this.sfx.place(); return true; }
        const ch = key ? compostChance(key) : 0;
        if (!ch) { this.hud.toast(t('compost.hint', { n: this.composts.get(bkey) ?? 0, m: B.stations.compost.max }), 1600); return true; }
        if (!this.creative) this.useOne();
        if (!this.composts.get(bkey) || Math.random() < ch) { // 空のコンポストに入れた1つめは かならず たまる（本家と同じ）
          const n = (this.composts.get(bkey) ?? 0) + 1;
          if (n >= B.stations.compost.max) { set('composter_ready'); this.composts.delete(bkey); this.hud.toast(t('compost.ready'), 1600); }
          else { this.composts.set(bkey, n); this.hud.toast(t('compost.level', { n, m: B.stations.compost.max }), 900); }
        }
        this.effects.blockBreak(blockId('dirt'), hit.x, hit.y + 0.5, hit.z);
        this.hud.renderHotbar();
        return true;
      }
      case 'stonecutter': case 'loom': this.hud.inv.open('station', st); return true;
      case 'smoker': case 'blast': { this.furnace(bkey).kind = st; this.hud.inv.open('furnace', bkey); return true; }
      case 'lectern': { if (key === 'book') this.hud.toast(t('lectern.book'), 1600); this.hud.zukan.open(); return true; }
      case 'bell': {
        this.sfx.bell?.(); this.hud.toast(t('bell.ring'), 1200);
        const raiders = this.mobs.list.filter((m) => m.raider && Math.hypot(m.x - hit.x, m.z - hit.z) < 48);
        for (const m of raiders) for (const mt of m.mats) mt.emissive?.setHex(0x665500);
        if (raiders.length) { this.hud.toast(t('bell.glow', { n: raiders.length }), 2000); setTimeout(() => { for (const m of raiders) for (const mt of m.mats) mt.emissive?.setHex(0); }, 10000); }
        return true;
      }
      case 'beacon': {
        const lv = beaconLevel((a, b, c) => this.world.get(a, b, c), hit.x, hit.y, hit.z);
        const list = B.stations.beaconEffects as Effect[];
        const usable = list.filter((_, i) => i < 2 + Math.max(0, lv - 1) * 2 || lv >= 4);
        if (!lv) { this.hud.toast(t('beacon.noBase'), 2200); return true; }
        const i = ((this.beacons.get(bkey) ?? -1) + 1) % usable.length;
        this.beacons.set(bkey, list.indexOf(usable[i]));
        this.hud.toast(t('beacon.set', { lv, name: EFFECT_NAME[usable[i]] }), 2000);
        return true;
      }
      case 'armor_stand': {
        const stand = this.stands.get(bkey) ?? [empty(), empty(), empty(), empty()];
        if (def?.armor) { const sl = def.armor.slot; const old = stand[sl]; stand[sl] = { ...this.slots[this.selected] }; this.slots[this.selected] = isEmpty(old) ? empty() : old; }
        else { for (let i = 0; i < 4; i++) { const a = this.armor[i]; this.armor[i] = stand[i]; stand[i] = a; } } // 素手：着ている防具と ぜんぶ 入れかえる
        this.stands.set(bkey, stand);
        this.hud.toast(t('stand.swap', { n: stand.filter((x) => !isEmpty(x)).length }), 1400);
        this.hud.renderHotbar(); this.hud.renderStatus();
        return true;
      }
      case 'anchor': {
        const lv = target!.anchor ?? 0;
        if (key === 'glowstone' && lv < B.stations.anchorMax) { set(`respawn_anchor_${lv + 1}`); if (!this.creative) this.useOne(); this.hud.toast(t('anchor.charge', { n: lv + 1 }), 1400); this.sfx.place(); return true; }
        if (this.dim !== 'nether') { if (lv > 0) { this.world.set(hit.x, hit.y, hit.z, AIR); this.explodeAt(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, B.stations.anchorPower, t('anchor.boom'), !this.easy); } else this.hud.toast(t('anchor.only'), 2000); return true; }
        if (lv === 0) { this.hud.toast(t('anchor.empty'), 1800); return true; }
        this.info.anchor = [hit.x, hit.y, hit.z, lv];
        this.hud.toast(t('anchor.set'), 2000);
        return true;
      }
      case 'note': {
        const n = ((this.notes.get(bkey) ?? -1) + 1) % B.stations.noteMax;
        this.notes.set(bkey, n);
        this.sfx.note?.(n);
        this.hud.toast(t('note.pitch', { n: n + 1 }), 700);
        return true;
      }
      case 'jukebox': {
        if (this.juke?.key === bkey) { this.entities.dropItem(this.juke.disc, 1, hit.x + 0.5, hit.y + 1.1, hit.z + 0.5, 0.2); this.juke = null; this.hud.toast(t('juke.stop'), 1200); return true; }
        if (def?.disc) { if (this.juke) this.entities.dropItem(this.juke.disc, 1, hit.x + 0.5, hit.y + 1.1, hit.z + 0.5, 0.2); this.juke = { key: bkey, disc: key }; this.useOne(); this.hud.toast(t('juke.play', { name: def.name }), 2000); return true; }
        this.hud.toast(t('juke.hint'), 1600);
        return true;
      }
      case 'pot': {
        if (target!.potted) { set('flower_pot'); this.give(target!.potted, 1); return true; }
        if (key) { try { const pk = blockId(`potted_${key}`); this.world.set(hit.x, hit.y, hit.z, pk); this.useOne(); this.sfx.place(); return true; } catch { /* 植えられない物 */ } }
        this.hud.toast(t('pot.hint'), 1400);
        return true;
      }
      case 'vault': {
        if (key !== 'trial_key') { this.hud.toast(t('vault.need'), 1600); return true; }
        const used = (this.info.vaults ??= []);
        if (used.includes(bkey)) { this.hud.toast(t('vault.used'), 1600); return true; }
        used.push(bkey);
        if (!this.creative) this.useOne();
        for (const l of rollLoot(B.loot.vault as LootEntry[], Math.random).slice(0, 3)) this.entities.dropItem(l.item, l.count, hit.x + 0.5, hit.y + 1.1, hit.z + 0.5, 0.3);
        this.hud.toast(t('vault.open'), 1800); this.sfx.place();
        return true;
      }
    }
    return false;
  }

  /** ブロックを置いたあと：ゴーレム・足場・コンクリート・ビーコン */
  private afterPlaced(x: number, y: number, z: number, key: string) {
    const get = (a: number, b: number, c: number) => this.world.get(a, b, c);
    if (key === 'pumpkin' || key === 'jack_o_lantern') {
      const g = isGolemT(get, x, y, z);
      if (g) { for (const [a, b, c] of g.cells) this.world.set(a, b, c, AIR); const m = this.mobs.add(g.kind, x + 0.5, y - 2, z + 0.5); m.home = { x: x + 0.5, z: z + 0.5 }; this.effects.poof(x + 0.5, y - 1, z + 0.5, 0xffffff); this.hud.toast(t('golem.made', { name: MOB_NAMES[g.kind] }), 2000); }
    }
    if (key === 'beacon') this.beacons.set(this.pk(x, y, z), 0);
    // 足場：足場の上に置くと、いちばん上に のびる
    if (key === 'scaffolding' && block(get(x, y - 1, z))?.scaffold) {
      let top = y; this.world.set(x, y, z, AIR);
      while (block(get(x, top - 1, z))?.scaffold && top > 1) top--;
      let yy = top; while (block(get(x, yy, z))?.scaffold) yy++;
      if (get(x, yy, z) === AIR) this.world.set(x, yy, z, blockId('scaffolding')); else this.world.set(x, y, z, blockId('scaffolding'));
    }
    this.concreteCheck(x, y, z);
  }

  /** コンクリートパウダーが水にふれると かたまる（本家と同じ） */
  private concreteCheck(x: number, y: number, z: number) {
    const d = block(this.world.get(x, y, z));
    if (!d?.powderOf) return;
    if ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([dx, dy, dz]) => isLiquid(this.world.get(x + dx, y + dy, z + dz)))) this.world.set(x, y, z, blockId(d.powderOf));
  }

  /** 持ち物を空に向けて使う：望遠鏡・まとめ袋・風の玉 */
  private useExtraItem(key: string, sx: number, sy: number): boolean {
    const d = item(key);
    if (d?.spyglass) { this.setZoom(!this.zoom); return true; }
    if (d?.bundle) {
      const sl = this.slots[this.selected];
      if (!sl.box) sl.box = `bundle:${this.time}:${Math.floor(Math.random() * 1e6)}`;
      this.chest(sl.box, B.stations.bundleSize);
      this.hud.inv.open('chest', sl.box);
      return true;
    }
    if (d?.throwWind) {
      if (this.bowCooldown > 0) return true;
      this.bowCooldown = B.snowball.cooldownTicks;
      const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
      this.raycaster.setFromCamera(ndc, this.renderer.camera);
      const dd = this.raycaster.ray.direction, p = this.player;
      this.arrows.throwWind(p.eyeX() + dd.x * 0.5, p.eyeY() - 0.1 + dd.y * 0.5, p.eyeZ() + dd.z * 0.5, dd.x, dd.y, dd.z, B.windCharge.speed);
      if (!this.creative) { this.useOne(); this.hud.renderHotbar(); }
      this.swing = 0.01;
      return true;
    }
    return false;
  }

  /** 風がはじける：近くの敵を ふっ飛ばし、近くのプレイヤーを 高く とばす（落ちたダメージは へる） */
  private windBurst(x: number, y: number, z: number) {
    const W = B.windCharge, p = this.player;
    this.effects.poof(x, y, z, 0xd8f4ff);
    this.sfx.explosion(0.3, Math.hypot(p.x - x, p.z - z));
    for (const m of [...this.mobs.list]) { const d = Math.hypot(m.x - x, m.y + 0.5 - y, m.z - z); if (d < W.radius) { const l = Math.hypot(m.x - x, m.z - z) || 1; m.vx += ((m.x - x) / l) * W.knock; m.vz += ((m.z - z) / l) * W.knock; m.vy = 8; if (this.mobs.hurt(m, 1, x, z, 0)) this.killMob(m); } }
    if (Math.hypot(p.x - x, p.y + 0.5 - y, p.z - z) < W.radius) { p.vy = W.launch; p.fallDistance = 0; p.onGround = false; }
  }

  /** 不死のお守り：ホットバーにあれば、たおれる時に 1つ使って 生きのこる */
  private useTotem(): boolean {
    const i = this.slots.findIndex((sl) => !isEmpty(sl) && sl.key === 'totem_of_undying');
    if (i < 0) return false;
    this.slots[i] = empty();
    this.health.hp = 1;
    this.pfx.clear();
    this.pfx.add('regen', 2, B.stations.totemRegen);
    this.pfx.add('fire_res', 1, B.stations.totemFireRes);
    this.effects.poof(this.player.x, this.player.y + 1, this.player.z, 0xf0d040);
    this.hud.toast(t('totem.used'), 2600);
    this.hud.renderHotbar(); this.hud.renderStatus();
    return true;
  }

  /** 特別な攻撃：仲間を呼ぶ・光線・風 */
  private specialAttack(m: Mob, kind: 'summon' | 'laser' | 'wind', dmg: number) {
    const p = this.player;
    if (kind === 'summon') {
      if (this.mobs.list.filter((o) => o.kind === 'chibioni').length >= 8) return;
      for (let i = 0; i < B.mobs2.vexCount; i++) { const v = this.mobs.add('chibioni', m.x + (Math.random() - 0.5) * 2, m.y + 1.2, m.z + (Math.random() - 0.5) * 2); v.angry = 999; if (m.raider) v.raider = true; }
      this.effects.poof(m.x, m.y + 1.5, m.z, 0xc8d8e8); this.hud.toast(t('mob.summon', { name: MOB_NAMES[m.kind] }), 1400);
      return;
    }
    if (kind === 'laser') {
      if (!this.seeLine(m.x, m.y + 0.6, m.z, p.eyeX(), p.eyeY(), p.eyeZ())) return;
      this.effects.beam(m.x, m.y + 0.6, m.z, p.x, p.y + 1, p.z);
      setTimeout(() => this.effects.clearBeam(), 600);
      this.hurtPlayer(this.enemyDmg(dmg), t('mob.laser', { name: MOB_NAMES[m.kind] }));
      return;
    }
    // 風：プレイヤーを 押しとばす
    if (!this.seeLine(m.x, m.y + 1.2, m.z, p.eyeX(), p.eyeY(), p.eyeZ())) return;
    const l = Math.hypot(p.x - m.x, p.z - m.z) || 1, W = B.mobs2.windPush;
    this.effects.poof(p.x, p.y + 1, p.z, 0xd8f4ff);
    if (this.tryBlock(m.x, m.z, dmg, m)) return;
    p.push(((p.x - m.x) / l) * W, 6, ((p.z - m.z) / l) * W);
    this.hurtPlayer(this.enemyDmg(dmg), t('mob.wind', { name: MOB_NAMES[m.kind] }));
  }

  /** 2点の間に 固いブロックが無いか */
  private seeLine(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): boolean {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0, z1 - z0) * 2);
    for (let i = 1; i < n; i++) { const k = i / n; if (isSolid(this.world.get(Math.floor(x0 + (x1 - x0) * k), Math.floor(y0 + (y1 - y0) * k), Math.floor(z0 + (z1 - z0) * k)))) return false; }
    return true;
  }

  /** 近くの大きな敵（ミツクビ・オオトゲウオ） */
  private bossNear(): Mob | undefined {
    const p = this.player;
    return this.mobs.list.find((m) => ANIMAL_DEFS[m.kind]?.boss && Math.hypot(m.x - p.x, m.z - p.z) < 48);
  }

  /** ビーコン：土台の段に合わせた広さの中の プレイヤーに 効き目（空が見えている時だけ。本家と同じ） */
  private beaconTick() {
    const p = this.player, get = (a: number, b: number, c: number) => this.world.get(a, b, c);
    for (const [k, ei] of this.beacons) {
      const [x, y, z] = k.split(',').map(Number);
      if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) continue;
      if (block(get(x, y, z))?.key !== 'beacon') { this.beacons.delete(k); continue; }
      const lv = beaconLevel(get, x, y, z);
      if (!lv || this.world.surfaceY(x, z) > y) continue;
      const range = 10 + 10 * lv;
      if (Math.abs(p.x - x) > range || Math.abs(p.z - z) > range) continue;
      const e = (B.stations.beaconEffects as Effect[])[ei];
      this.pfx.add(e, lv >= 4 && e !== 'regen' ? 2 : 1, B.stations.beaconTicks);
    }
  }

  /** 建物の生き物：洋館・海底神殿 */
  private spawnSiteMobs() {
    const p = this.player, g = this.world.gen;
    for (const s of structsNear(g, 'mansion', p.x, p.z, 1)) {
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d > 72 || d < 8 || this.mobs.list.filter((m) => m.home && Math.hypot(m.home.x - s.x, m.home.z - s.z) < 20).length >= B.villages.mansion.keep) continue;
      const k = Math.random() < 0.35 ? 'yobidashi' : 'masakari', y = (Math.random() < 0.5 ? 0 : 6) + Math.max(s.y, SEA) + 1;
      const m = this.mobs.add(k, s.x + (Math.random() - 0.5) * 20, y, s.z + (Math.random() - 0.5) * 12); m.home = { x: s.x, z: s.z };
    }
    for (const s of structsNear(g, 'monument', p.x, p.z, 1)) {
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d > 64 || this.mobs.list.filter((m) => m.home && Math.hypot(m.home.x - s.x, m.home.z - s.z) < 20).length >= B.villages.monument.keep) continue;
      const elders = this.mobs.list.filter((m) => m.kind === 'oo_togeuo' && m.home && Math.hypot(m.home.x - s.x, m.home.z - s.z) < 20).length;
      const done = (this.info.elders ?? []).filter((e) => e === `${s.x},${s.z}`).length;
      const k = elders + done < 3 && Math.random() < 0.4 ? 'oo_togeuo' : 'togeuo';
      const m = this.mobs.add(k, s.x + (Math.random() - 0.5) * 20, Math.max(4, s.y) + 3, s.z + (Math.random() - 0.5) * 20); m.home = { x: s.x, z: s.z };
    }
  }

  /** 試練のスポナー：近づくと 敵が出る。全部たおすと 試練のカギ。そのあと 30分は休む（本家と同じ） */
  private trialTick() {
    const p = this.player, g = this.world.gen, T = B.trial;
    for (const s of structsNear(g, 'trial', p.x, p.z, 1)) {
      if (Math.hypot(s.x - p.x, s.z - p.z) > 40) continue;
      for (const k of planOf(g, s).spawners ?? []) {
        const [x, y, z] = k.split(',').map(Number);
        if (this.world.get(x, y, z) !== blockId('trial_spawner')) continue;
        let st = this.trials.get(k);
        if (!st) { st = { ready: 0, mobs: [], wave: 0 }; this.trials.set(k, st); }
        st.mobs = st.mobs.filter((m) => this.mobs.list.includes(m));
        if (st.wave > 0 && !st.mobs.length) { // 全部たおした
          this.entities.dropItem('trial_key', 1, x + 0.5, y + 1.2, z + 0.5, 0.2);
          this.hud.toast(t('trial.clear'), 2000);
          st.wave = 0; st.ready = this.time + T.cooldown;
          continue;
        }
        if (st.wave > 0 || this.time < st.ready || this.peaceful || Math.hypot(x - p.x, y - p.y, z - p.z) > T.near) continue;
        const list = T.wave[Math.floor(Math.random() * T.wave.length)];
        for (let i = 0; i < (this.easy ? 2 : T.count); i++) { const m = this.mobs.add(list[i % list.length], x + 0.5 + (Math.random() - 0.5) * 3, y + 1, z + 0.5 + (Math.random() - 0.5) * 3); m.angry = 999; st.mobs.push(m); }
        st.wave = 1;
        this.effects.poof(x + 0.5, y + 1, z + 0.5, 0xe8a03a);
        this.hud.toast(t('trial.start'), 1600);
      }
    }
  }

  private raidWaves(): string[][] { return (B.raid.waves as string[][]).slice(0, this.easy ? B.raid.easyWaves : undefined); }

  /** 襲撃：凶兆を持って村に入ると、敵が 波になって やってくる。全部しのぐと 村の英雄 */
  private raidTick() {
    const p = this.player, R = B.raid;
    if (!this.raid) {
      if (!this.info.omen || this.peaceful) return;
      const v = structsNear(this.world.gen, 'village', p.x, p.z, 1).find((u) => Math.hypot(u.x - p.x, u.z - p.z) < 40);
      if (!v) return;
      this.info.omen = undefined;
      this.raid = { x: v.x, z: v.z, wave: -1, mobs: [], wait: 0, total: 1 };
      this.hud.toast(t('raid.start'), 3000);
      this.sfx.bell?.();
    }
    const r = this.raid;
    r.mobs = r.mobs.filter((m) => this.mobs.list.includes(m));
    if (Math.hypot(r.x - p.x, r.z - p.z) > 120) { for (const m of r.mobs) m.raider = false; this.raid = null; this.hud.toast(t('raid.lost'), 2000); return; }
    if (r.mobs.length) return;
    if (r.wait > 0) { r.wait -= 20; return; }
    const waves = this.raidWaves();
    if (r.wave + 1 >= waves.length) {
      this.raid = null;
      this.hud.toast(t('raid.win'), 3500);
      for (const l of rollLoot(B.loot.raid_reward as LootEntry[], Math.random)) this.give(l.item, l.count);
      this.achieve(this.ach.event('mine', 'raid_win'));
      return;
    }
    r.wave++;
    const list = waves[r.wave];
    const a = Math.random() * Math.PI * 2, cx = r.x + Math.cos(a) * R.radius, cz = r.z + Math.sin(a) * R.radius;
    for (let i = 0; i < list.length; i++) {
      const x = cx + (i % 3) * 1.5, z = cz + Math.floor(i / 3) * 1.5, y = this.world.surfaceY(Math.floor(x), Math.floor(z)) + 1;
      const m = this.mobs.add(list[i], x, y, z); m.raider = true; m.angry = 999999; r.mobs.push(m);
    }
    r.total = r.mobs.length; r.wait = R.gap;
    this.hud.toast(t('raid.wave', { n: r.wave + 1, m: waves.length }), 2000);
  }

  // ================= 96 章：日本列島 =================

  private hasItem(key: string): boolean { return (this.offhand.count > 0 && this.offhand.key === key) || countOf(this.allSlots(), key) > 0; }

  // ===== 拠点（100 章） =====
  get bases() { return (this.info.bases ??= []); }
  /** いまの 復活地点が この拠点か */
  isSpawnBase(i: number): boolean { const b = this.bases[i], s = this.spawnPoint; return !!b && Math.abs(b.x - s.x) < 0.01 && Math.abs(b.y - s.y) < 0.01 && Math.abs(b.z - s.z) < 0.01; }
  /** いまいる 場所を 拠点に する。復活地点にも なる */
  registerBase(): boolean {
    const p = this.player;
    if (this.dim !== 'over') { this.hud.toast(t('base.overOnly'), 2200); return false; }
    if (this.bases.length >= B.bases.max) { this.hud.toast(t('base.full', { n: B.bases.max }), 2200); return false; }
    const n = nextBaseNum(this.bases.map((x) => x.name), (k) => t('base.name', { n: k }));
    const b = { name: t('base.name', { n }), x: Math.floor(p.x) + 0.5, y: Math.floor(p.y + 0.01), z: Math.floor(p.z) + 0.5, yaw: p.yaw };
    this.bases.push(b);
    this.spawnPoint = { x: b.x, y: b.y, z: b.z, yaw: b.yaw };
    this.info.anchor = undefined; // 最後に 登録した 拠点が 復活地点（リスポーンアンカーより 後なので）
    this.effects.poof(b.x, b.y + 1, b.z, 0x4aa8ff); this.sfx.place();
    this.hud.toast(t('base.set', { name: b.name }), 2400);
    void this.saveNow();
    return true;
  }
  /** 拠点へ 飛ぶ（どこからでも。ほかの世界からは 地上へ もどってから） */
  baseWarp(i: number) {
    const b = this.bases[i]; if (!b || this.dead) return;
    if (this.dim !== 'over') this.travel('over');
    const p = this.player;
    p.x = b.x; p.z = b.z; p.yaw = b.yaw; p.vx = p.vy = p.vz = 0; p.fallDistance = 0; p.landedFall = 0;
    this.tpY = b.y - 1; p.y = b.y; this.tpExactY = b.y; this.tpHold = 200;
    this.effects.poof(b.x, b.y + 1, b.z, 0x4aa8ff);
    this.hud.toast(t('base.warp', { name: b.name }), 2000);
  }
  removeBase(i: number) {
    const was = this.isSpawnBase(i);
    this.bases.splice(i, 1);
    const nb = was ? spawnAfterRemove(this.bases) : null;
    if (nb) this.spawnPoint = { x: nb.x, y: nb.y, z: nb.z, yaw: nb.yaw };
    void this.saveNow();
  }
  /** 拠点の 名前を かえる */
  renameBase(i: number, name: string) { const b = this.bases[i]; const v = name.trim().slice(0, 12); if (b && v) { b.name = v; void this.saveNow(); } }

  /** ワープ：地面ができるまで 空中で まつ */
  private cityWarp(x: number, z: number) {
    const p = this.player;
    p.x = x; p.z = z; p.vx = 0; p.vz = 0; p.vy = 0;
    this.tpY = SEA + B.japan.cityAbove + 2;
    p.y = this.tpY + 1;
    this.tpHold = 200;
  }

  private japanTick() {
    const p = this.player;
    if (this.tpHold > 0) {
      this.tpHold--;
      const ready = !!this.world.getChunk(Math.floor(p.x / CHUNK), Math.floor(p.z / CHUNK)) && this.world.surfaceY(Math.floor(p.x), Math.floor(p.z)) > 2;
      if (ready) { this.tpHold = 0; p.y = this.tpExactY ?? this.world.surfaceY(Math.floor(p.x), Math.floor(p.z)) + 1.05; this.tpExactY = null; p.vy = 0; p.fallDistance = 0; }
      else { p.y = this.tpY + 1; p.vy = 0; p.fallDistance = 0; }
    }
    if (this.dim !== 'over' || this.tickCount % 20 !== 0) return;
    // 都市に 入った
    const c = cityNear(p.x, p.z);
    // 富士山の てっぺん（104 章）
    const atTop = this.dim === 'over' && Math.hypot(p.x - FUJI.x, p.z - FUJI.z) < B.fuji.summitNear && p.y >= FUJI.rimY - 7;
    if (atTop && !this.onFuji) { this.hud.toast(t('fuji.top'), 3200); this.sfx.bell(); }
    this.onFuji = atTop;
    this.fujiTick(atTop);
    if ((c?.key ?? '') !== this.inCity) {
      this.inCity = c?.key ?? '';
      if (c) { this.hud.toast(t('japan.enter', { name: c.name }), 2600); const seen = (this.info.cities ??= []); if (!seen.includes(c.key)) { seen.push(c.key); if (seen.length >= CITIES.length) this.hud.toast(t('japan.all'), 3000); } }
    }
    // 八尺瓊勾玉：5秒ごとに 体力 1
    if (this.tickCount % B.orochi.magatamaEvery === 0 && this.hasItem('yasakani_magatama')) this.health.heal(1);
    // 三種の神器が そろった
    if (!this.info.sacred && this.hasItem('kusanagi_sword') && this.hasItem('yata_mirror') && this.hasItem('yasakani_magatama')) { this.info.sacred = true; this.hud.toast(t('sacred.all'), 4000); this.effects.poof(p.x, p.y + 1, p.z, 0xffe070); }
    // ヤマタノオロチ：出雲の お社に 近づくと あらわれる
    const iz = CITIES.find((k) => k.style === 'izumo');
    if (iz && !this.info.orochiDone && !this.peaceful && Math.hypot(iz.x - p.x, iz.z - p.z) < B.orochi.near && !this.mobs.list.some((m) => m.kind === 'yamata_orochi')) {
      const lm = cityPlan(this.world.gen, iz).landmark;
      if (lm) { const o = this.mobs.add('yamata_orochi', lm[0] + 0.5, lm[1], lm[2] - 12); o.angry = 999999; o.home = { x: lm[0], z: lm[2] - 12 }; this.hud.toast(t('orochi.come'), 3500); this.sfx.explosion(1, 0); }
    }
  }

  /** ヤマタノオロチを たおした：お社の 宝の台に 鏡と 勾玉の 宝箱（剣は 尾から＝落とし物） */
  private orochiDefeated() {
    if (this.info.orochiDone) return;
    this.info.orochiDone = true;
    const iz = CITIES.find((k) => k.style === 'izumo');
    const lm = iz ? cityPlan(this.world.gen, iz).landmark : undefined;
    if (lm) {
      const [x, y, z] = [lm[0] + ALTAR_OFFSET[0], lm[1] + ALTAR_OFFSET[1], lm[2] + ALTAR_OFFSET[2]];
      this.world.set(x, y, z, blockId('chest'));
      const k = this.pk(x, y, z), c = this.chest(k);
      addItem(c, 'yata_mirror', 1); addItem(c, 'yasakani_magatama', 1);
      this.lootedChests.add(k);
      this.effects.poof(x + 0.5, y + 0.5, z + 0.5, 0xffe070);
    }
    this.hud.toast(t('orochi.down'), 5000);
  }

  /** 召雷の雷（55 の 2章）：敵に 5、燃える。画面が光る */
  private lightning(m: Mob, show = true) {
    const T = B.trident;
    m.invuln = 0; // 雷はすぐあとに落ちる（本家も別のダメージとして入る）
    const dead = this.mobs.hurt(m, T.lightningDamage, m.x, m.z, 0);
    if (!dead) this.mobs.addStatus(m, 'burn', T.lightningFireTicks);
    if (show) this.effects.explosion(m.x, m.y + 1, m.z, 0.6, Math.hypot(m.x - this.player.x, m.z - this.player.z));
    const fl = show ? document.getElementById('flash') : null;
    if (fl) { fl.style.transition = 'none'; fl.style.opacity = '0.8'; requestAnimationFrame(() => { fl.style.transition = 'opacity .4s'; fl.style.opacity = '0'; }); }
    if (show) { this.sfx.explosion(0.8, Math.hypot(m.x - this.player.x, m.z - this.player.z)); this.hud.toast(t('trident.lightning'), 900); }
    if (dead) this.killMob(m);
  }

  /** 盾（54・55 章）：ホットバーにある最初の盾の枠。壊れていれば null */
  private shieldSlot(): Slot | null {
    if (this.offhand.count > 0 && !this.offhand.broken && item(this.offhand.key)?.shield) return this.offhand; // 盾の欄が先
    for (let i = 0; i < this.slots.length; i++) { const s = this.slots[i]; if (s.count > 0 && !s.broken && item(s.key)?.shield) return s; }
    return null;
  }

  /** 盾で防げたら true。防いだら盾が減り、敵ははね返される。盾ごとの力（55 の 5章）も出す */
  private tryBlock(fromX: number, fromZ: number, dmg: number, attacker?: Mob): boolean {
    const sh = this.shieldSlot();
    if (!sh) return false;
    const def = item(sh.key)!.shield!;
    const e = this.renderer.camera.matrixWorld.elements;
    const lx = -e[8], lz = -e[10];
    const p = this.player;
    const raise = def.raiseTicks ?? B.shield.raiseTicks;
    if (!shieldBlocks(this.guardTicks, raise, lx, lz, fromX - p.x, fromZ - p.z, def.arc ?? 180)) return false;
    const wear = def.noWear ? 0 : shieldWear(dmg, B.shield.minWearDamage);
    if (wear && !this.infinite && sh.dur !== undefined) {
      sh.dur = Math.max(0, sh.dur - wear);
      if (sh.dur <= 0) { sh.broken = true; this.hud.toast(t('shield.broken'), 2200); }
      this.hud.renderHotbar();
    }
    if (attacker) {
      const l = Math.hypot(attacker.x - p.x, attacker.z - p.z) || 1;
      attacker.vx += ((attacker.x - p.x) / l) * B.shield.knockback; attacker.vz += ((attacker.z - p.z) / l) * B.shield.knockback;
      // バトルシールド：とげで反撃、リフレクトシールド：防いだ攻撃をそのまま返す
      const back = (def.counter ?? 0) + (def.reflect ? Math.min(B.armorExtra.reflectMax, dmg * def.reflect) : 0);
      if (back > 0 && attacker.hp > 0) {
        attacker.invuln = 0;
        if (this.mobs.hurt(attacker, back, p.x, p.z, 0)) this.killMob(attacker);
        this.effects.blockBreak(blockId(def.reflect ? 'glass' : 'magma_block'), attacker.x - 0.5, attacker.y + 0.8, attacker.z - 0.5);
      }
    }
    this.sfx.place();
    this.hud.toast(t('shield.block'), 600);
    return true;
  }

  /** イワオオヌシの振り下ろし：半径4マスにまとめてダメージ＋吹き飛ばし（17 の 4章） */
  private giantSlam(m: Mob) {
    const G = B.mobs.giant;
    const p = this.player;
    const fx = m.x - Math.sin(m.yaw) * 1.5, fz = m.z - Math.cos(m.yaw) * 1.5; // 腕を振り下ろす前の地面
    const d = Math.hypot(p.x - fx, p.y - m.y, p.z - fz);
    this.effects.explosion(fx, m.y + 0.3, fz, 2, d);
    this.sfx.explosion(2, d);
    if (d < G.slamRadius) {
      const l = Math.hypot(p.x - fx, p.z - fz) || 1;
      p.push(((p.x - fx) / l) * 9, 6, ((p.z - fz) / l) * 9);
      this.hurtPlayer(this.enemyDmg(G.slamDamage), `${MOB_NAMES.giant}に叩きつぶされた`);
    }
    for (const o of [...this.mobs.list]) {
      if (o === m || Math.hypot(o.x - fx, o.z - fz) > G.slamRadius) continue;
      if (this.mobs.hurt(o, G.slamDamage, fx, fz, 6)) this.killMob(o);
    }
  }


  /** エンダーアイを投げる（77 章）：いちばん近い 要塞の ほうへ 飛んで、8わりは 落ちて もどる（本家と同じ） */
  private eye: { x: number; y: number; z: number; vx: number; vz: number; t: number; down: boolean } | null = null;
  private throwEye() {
    if (this.eye) return;
    if (this.dim !== 'over') { this.hud.toast(t('end.eyeNo'), 1800); return; }
    const p = this.player, s = nearestStronghold(this.world.gen, p.x, p.z);
    const dx = s.x - p.x, dz = s.z - p.z, l = Math.hypot(dx, dz) || 1;
    const sp = Math.min(l, 12) / B.end.eyeFlyTicks;
    this.eye = { x: p.eyeX(), y: p.eyeY(), z: p.eyeZ(), vx: (dx / l) * sp, vz: (dz / l) * sp, t: B.end.eyeFlyTicks, down: l < 12 };
    if (!this.creative) { this.useOne(); this.hud.renderHotbar(); }
    this.swing = 0.01;
    this.sfx.fuse();
    this.achieve(this.ach.event('eye', 'ender_eye'));
  }
  private tickEye() {
    const e = this.eye;
    if (!e) return;
    e.x += e.vx; e.z += e.vz; e.y += e.down ? -0.12 : 0.1;
    if (this.tickCount % 2 === 0) this.effects.poof(e.x, e.y, e.z, 0x3aa86a);
    if (--e.t > 0) return;
    this.eye = null;
    if (Math.random() < B.strongholds.eyeBreak) { this.effects.poof(e.x, e.y, e.z, 0x2a6a48); this.hud.toast(t('end.eyeBreak'), 1600); return; }
    this.entities.dropItem('ender_eye', 1, e.x, e.y, e.z, 0.1);
  }

  /** わく12こが そろったか。そろったら まん中の 3×3 を エンドポータルにする */
  checkEndPortal(x: number, y: number, z: number): boolean {
    const EYE = blockId('end_portal_frame_eye'), PT = blockId('end_portal');
    for (let cx = x - 2; cx <= x + 2; cx++) for (let cz = z - 2; cz <= z + 2; cz++) {
      const s = { x: cx, y, z: cz };
      if (!frameCells(s).every(([a, b, c]) => this.world.get(a, b, c) === EYE)) continue;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) this.world.set(cx + i, y, cz + j, PT);
      this.sfx.explosion(0.4, 6);
      return true;
    }
    return false;
  }

  /** 要塞の宝箱か */
  private strongholdChest(x: number, y: number, z: number): 'stronghold_chest' | null {
    const s = nearestStronghold(this.world.gen, x, z);
    return x === s.x + 4 && y === s.y + 1 && z === s.z + 4 ? 'stronghold_chest' : null;
  }

  /** エンドの着く所（100,49,0）：毎回 黒曜石の台を作りなおし、上を あける（本家と同じ） */
  private endPlatform(): [number, number, number] {
    const [px, py, pz] = B.end.platform as number[], OB = blockId('obsidian');
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) { this.world.set(px + dx, py, pz + dz, OB); for (let h = 1; h <= 3; h++) this.world.set(px + dx, py + h, pz + dz, AIR); }
    this.player.yaw = Math.PI / 2; // まん中の島のほうを向く
    return [px, py + 1, pz];
  }
  private spawnSpot(): [number, number, number] {
    const s = this.spawnPoint;
    return [Math.floor(s.x), Math.floor(s.y), Math.floor(s.z)];
  }

  /** ジ・エンドの毎ティック：クリスタルが ドラゴンを なおす・敵が わく */
  private tickEnd() {
    const dr = this.mobs.list.find((m) => m.kind === 'kurotatsu');
    if (dr && this.tickCount % 10 === 0 && dr.hp < B.end.dragonHp) {
      const CR = blockId('end_crystal');
      for (const pl of pillars()) {
        const cy = pl.top + 2;
        if (this.world.get(pl.x, cy, pl.z) !== CR || Math.hypot(pl.x - dr.x, cy - dr.y, pl.z - dr.z) > 32) continue;
        dr.hp = Math.min(B.end.dragonHp, dr.hp + B.end.crystalHeal);
        const k = 0.5; this.effects.poof(pl.x + 0.5 + (dr.x - pl.x) * k, cy + (dr.y - cy) * k, pl.z + 0.5 + (dr.z - pl.z) * k, 0xe070ff);
        break;
      }
    }
    if (this.peaceful || this.tickCount % B.nether.spawnEveryTicks !== 0) return;
    const p = this.player;
    const n = (k: string) => this.mobs.list.filter((m) => m.kind === k).length;
    const city = this.world.end!.cityNear(p.x, p.z);
    if (city && Math.hypot(city.x - p.x, city.z - p.z) < 48 && n('karagai') < 3) {
      const h = 6 * (1 + Math.floor(Math.random() * 3));
      const x = city.x + (Math.random() < 0.5 ? -3 : 2), z = city.z + (Math.random() < 0.5 ? -3 : 3);
      if (this.world.get(x, city.y + h + 1, z) === AIR) this.mobs.add('karagai', x + 0.5, city.y + h + 1, z + 0.5);
    }
    if (n('noppokage') >= 6) return;
    for (let a = 0; a < 4; a++) {
      const ang = Math.random() * Math.PI * 2, d = 16 + Math.random() * 24;
      const x = Math.floor(p.x + Math.cos(ang) * d), z = Math.floor(p.z + Math.sin(ang) * d);
      if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) continue;
      const y = this.world.surfaceY(x, z);
      if (y > 2 && this.world.get(x, y, z) === blockId('end_stone') && this.world.get(x, y + 1, z) === AIR) { this.mobs.add('noppokage', x + 0.5, y + 1, z + 0.5); return; }
    }
  }

  /** ハテノリュウを たおした（77 章）：出口の門・ドラゴンのたまご・ゲートウェイ */
  private endDragonDied() {
    const first = !this.info.dragonDead;
    this.info.dragonDead = true;
    const BR = blockId('bedrock'), PT = blockId('end_portal');
    let y = 40; for (let yy = 100; yy > 30; yy--) if (isSolid(this.world.get(0, yy, 0)) && this.world.get(0, yy, 0) !== BR) { y = yy; break; }
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
      const r = Math.hypot(dx, dz);
      if (r > 3.3) continue;
      this.world.set(dx, y, dz, BR);
      for (let h = 1; h <= 4; h++) this.world.set(dx, y + h, dz, AIR);
      if (r > 2.6 || (dx === 0 && dz === 0)) this.world.set(dx, y + 1, dz, BR); else this.world.set(dx, y + 1, dz, PT);
    }
    for (let h = 2; h <= 4; h++) this.world.set(0, y + h, 0, BR);
    if (first) this.world.set(0, y + 5, 0, blockId('dragon_egg'));
    // ゲートウェイ：たおすたびに 1こ（本家は 20こまで）
    const n = (this.info.gateways ?? 0), a = (n * 2.4) % (Math.PI * 2), R = B.end.gatewayR;
    if (n < 20) {
      const gx = Math.round(Math.cos(a) * R), gz = Math.round(Math.sin(a) * R), gy = 75;
      this.world.set(gx, gy - 2, gz, BR); this.world.set(gx, gy - 1, gz, blockId('end_gateway')); this.world.set(gx, gy, gz, BR);
      this.info.gateways = n + 1;
    }
    this.hud.toast(t('end.beat'), 5000);
    this.achieve(this.ach.event('kill', 'kurotatsu'));
    this.sfx.explosion(1, 8);
  }

  /** ゲートウェイに入る：外の島へ（ゲートウェイのある方角に 600マス先）。外からは まん中の島へ もどる */
  private gatewayJump() {
    const p = this.player, out = Math.hypot(p.x, p.z) > 300;
    const a = Math.atan2(p.z, p.x);
    let found: [number, number, number] | null = null;
    const steps = out ? [90, 80, 70, 60, 50] : Array.from({ length: 40 }, (_, i) => B.end.outerR + 40 + i * 8);
    for (const r of steps) {
      const x = Math.floor(Math.cos(a) * r), z = Math.floor(Math.sin(a) * r);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) this.world.ensureChunk(Math.floor(x / CHUNK) + dx, Math.floor(z / CHUNK) + dz);
      const y = this.world.surfaceY(x, z);
      if (y > 2 && isSolid(this.world.get(x, y, z))) { found = [x, y + 1, z]; break; }
    }
    if (!found) { const x = Math.floor(Math.cos(a) * (out ? 90 : B.end.outerR + 60)), z = Math.floor(Math.sin(a) * (out ? 90 : B.end.outerR + 60)); for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) this.world.set(x + dx, 64, z + dz, blockId('end_stone')); found = [x, 65, z]; }
    if (!out) {
      // もどり用の ゲートウェイ（本家と同じく 着いた所の近く）
      const [x, y, z] = found, gx = x + 3, gz = z;
      this.world.set(gx, y + 1, gz, blockId('bedrock')); this.world.set(gx, y + 2, gz, blockId('end_gateway')); this.world.set(gx, y + 3, gz, blockId('bedrock'));
    }
    p.x = found[0] + 0.5; p.y = found[1]; p.z = found[2] + 0.5; p.vx = p.vy = p.vz = 0; p.fallDistance = 0;
    this.portalCd = 60;
    this.sfx.explosion(0.3, 10);
    this.hud.toast(t(out ? 'end.gateBack' : 'end.gate'), 2200);
  }

  /** コーラスフルーツ：まわり 8マスの 立てる所へ ワープ（本家と同じ） */
  private chorusWarp() {
    const p = this.player;
    for (let a = 0; a < 16; a++) {
      const x = Math.floor(p.x + (Math.random() - 0.5) * 16), z = Math.floor(p.z + (Math.random() - 0.5) * 16);
      for (let y = Math.min(126, Math.floor(p.y) + 8); y > Math.max(1, p.y - 8); y--) {
        if (isSolid(this.world.get(x, y - 1, z)) && this.world.get(x, y, z) === AIR && this.world.get(x, y + 1, z) === AIR) {
          this.effects.poof(p.x, p.y + 1, p.z, 0x9a6ab8);
          p.x = x + 0.5; p.y = y; p.z = z + 0.5; p.vx = p.vy = p.vz = 0; p.fallDistance = 0;
          this.sfx.fuse();
          return;
        }
      }
    }
  }

  /** シュルカーボックスを こわす：中身ごと 1つの物になる（77 章） */
  private dropShulker(x: number, y: number, z: number) {
    const k = this.pk(x, y, z), c = this.chests.get(k);
    const has = c && c.some((s) => !isEmpty(s));
    this.chests.delete(k);
    if (this.creative && !has) return;
    this.entities.dropItem('shulker_box', 1, x + 0.5, y + 0.5, z + 0.5, 0.3, has ? { extra: { box: JSON.stringify(encodeSlots(c!)) } } : undefined);
  }

  // ---- 82 章：時空の裂け目・宇宙・流れ星・プレゼント・宝の地図・ひみつの言葉 ----
  private riftAt: [number, number, number] | null = null;
  private nightIndex() { return Math.floor((this.time + 12000) / B.time.dayTicks); }
  /** 方角の ことば（北は -z） */
  private dirWord(dx: number, dz: number): string {
    const a = (Math.atan2(dx, -dz) * 180) / Math.PI;
    return ['北', '北東', '東', '南東', '南', '南西', '西', '北西'][((Math.round(a / 45) % 8) + 8) % 8];
  }
  /** 地面の裂け目は いつも開いている（84 章）。近くに来たら 1回だけ 知らせる */
  private riftHinted = new Set<string>();
  private tickRift() {
    if (this.tickCount % 20 !== 0) return;
    const p = this.player;
    for (const s of riftsNear(this.world.gen, p.x, p.z, B.rifts.hintDist)) {
      const k = `${s.x},${s.z}`;
      if (this.riftHinted.has(k)) continue;
      this.riftHinted.add(k);
      this.hud.toast(t(this.suited() ? 'rift.near' : 'rift.nearNoSuit'), 4000);
    }
  }
  /** 近くの 地面に 裂け目を 作る（ひみつの言葉。ずっと 開いたまま） */
  openRiftNear(dmin: number, dmax: number): boolean {
    const p = this.player;
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2, d = dmin + Math.random() * (dmax - dmin);
      const x = Math.floor(p.x + Math.cos(a) * d), z = Math.floor(p.z + Math.sin(a) * d);
      if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) continue;
      const y = this.world.surfaceY(x, z);
      if (isLiquid(this.world.get(x, y, z)) || isLiquid(this.world.get(x, y + 1, z))) continue;
      const { rift, rim } = riftCells({ x, y, z });
      for (const [rx, ry, rz] of rift) { this.world.set(rx, ry, rz, blockId('rift')); this.world.set(rx, ry - 1, rz, blockId('obsidian')); for (let h = 1; h <= 3; h++) this.world.set(rx, ry + h, rz, AIR); }
      for (const [rx, ry, rz] of rim) { this.world.set(rx, ry, rz, blockId('obsidian')); for (let h = 1; h <= 3; h++) this.world.set(rx, ry + h, rz, AIR); }
      this.riftAt = [x, y, z];
      this.hud.toast(t('space.rift', { dir: this.dirWord(x - p.x, z - p.z) }), 4000);
      this.sfx.fuse();
      return true;
    }
    return false;
  }
  /** 裂け目の そとで 立てる所（帰ってきた時に すぐ また入らないように） */
  private besideRift(x: number, y: number, z: number): [number, number, number] {
    const isR = (xx: number, yy: number, zz: number) => !!block(this.world.get(xx, yy, zz))?.rift;
    for (const d of [3, 4, 5]) for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-1, -1], [1, 1], [1, -1], [-1, 1]]) {
      const xx = x + dx * d, zz = z + dz * d;
      for (let yy = y - 1; yy <= y + 2; yy++) if (!isR(xx, yy, zz) && !isR(xx, yy - 1, zz) && isSolid(this.world.get(xx, yy - 1, zz)) && !isSolid(this.world.get(xx, yy, zz)) && !isSolid(this.world.get(xx, yy + 1, zz))) return [xx, yy, zz];
    }
    return [x, y + 1, z - 4];
  }
  /** 宇宙に着く所：着く島の 裂け目の前 */
  private spaceArrive(): [number, number, number] {
    const [hx, hy, hz] = this.world.space!.homeRift();
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) this.world.ensureChunk(dx, dz);
    return [hx, hy + 1, hz - 3];
  }
  /** その場所から上へ、立てる所 */
  private safeSpot(at: [number, number, number]): [number, number, number] {
    const [x, , z] = at;
    let y = Math.max(1, at[1]);
    while (y < 126 && (isSolid(this.world.get(x, y, z)) || isSolid(this.world.get(x, y + 1, z)))) y++;
    return [x, y, z];
  }
  /** 宇宙服（ヘルメット＋服）を 着ているか（83 章）。クリエイティブは いらない */
  suited(): boolean {
    if (this.creative) return true;
    const sp = (i: number) => { const s = this.armor[i]; return !!s && s.count > 0 && !!item(s.key)?.armor?.space; };
    return sp(0) && sp(1);
  }
  private suitOff = 0;
  /** 宇宙の 毎ティック：おちたら 着く島へ もどす、生き物が わく */
  private tickSpace() {
    const p = this.player;
    // 宇宙服を ぬいだら、しばらくして 地上へ もどす（空気は へらない。83 章）
    if (!this.suited()) {
      if (this.suitOff++ === 0) this.hud.toast(t('space.suitOff'), 2400);
      if (this.suitOff > B.space.suitOffTicks) { this.suitOff = 0; this.travel('over'); this.hud.toast(t('space.suitBack'), 2600); return; }
    } else this.suitOff = 0;
    p.fallDistance = Math.min(p.fallDistance, 2); // 軽いので 落ちても いたくない
    this.spaceEvents();
    if (p.y < B.space.voidY || p.y > B.space.topY) { this.resetSpaceFrame(); const s = this.spaceArrive(); p.x = s[0] + 0.5; p.y = s[1]; p.z = s[2] + 0.5; p.vx = p.vy = p.vz = 0; this.hud.toast(t('space.drift'), 2400); }
    if (this.tickCount % B.nether.spawnEveryTicks !== 0) return;
    const n = this.mobs.list.filter((m) => ANIMAL_DEFS[m.kind]?.dim === 'space').length;
    if (n >= B.space.maxMobs) return;
    const kind = !this.peaceful && Math.random() < 0.35 ? 'gingabachi' : 'puchinaut';
    for (let a = 0; a < 8; a++) {
      const ang = Math.random() * Math.PI * 2, d = 12 + Math.random() * 24;
      const x = Math.floor(p.x + Math.cos(ang) * d), z = Math.floor(p.z + Math.sin(ang) * d);
      if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) continue;
      const y = this.world.surfaceY(x, z);
      if (y < 3 || this.world.get(x, y, z) !== blockId('moon_rock')) continue;
      this.mobs.add(kind, x + 0.5, y + (kind === 'gingabachi' ? 4 : 1), z + 0.5);
      return;
    }
  }

  /** 流れ星の夜：夜ごとに ときどき、1つ 近くに 落ちて いん石の くぼみが できる */
  private meteor: { x: number; y: number; z: number; tx: number; ty: number; tz: number; t: number; mesh: THREE.Object3D } | null = null;
  private meteorNight = -1;
  private tickMeteor() {
    if (this.meteor) {
      const m = this.meteor, M = B.meteor;
      m.t++;
      const k = m.t / M.fallTicks;
      m.mesh.position.set(m.x + (m.tx - m.x) * k, m.y + (m.ty - m.y) * k, m.z + (m.tz - m.z) * k);
      if (m.t % 2 === 0) this.effects.poof(m.mesh.position.x, m.mesh.position.y, m.mesh.position.z, 0xffb040);
      if (m.t >= M.fallTicks) this.meteorLand();
      return;
    }
    if (!isNight(this.time) || this.tickCount % 100 !== 0) return;
    const ni = this.nightIndex();
    if (this.meteorNight === ni) return;
    this.meteorNight = ni;
    if (Math.random() < B.meteor.nightChance) this.dropMeteor();
  }
  dropMeteor() {
    const p = this.player, M = B.meteor;
    const a = Math.random() * Math.PI * 2, d = M.dist[0] + Math.random() * (M.dist[1] - M.dist[0]);
    const tx = Math.floor(p.x + Math.cos(a) * d), tz = Math.floor(p.z + Math.sin(a) * d);
    if (!this.world.getChunk(Math.floor(tx / CHUNK), Math.floor(tz / CHUNK))) return;
    const ty = this.world.surfaceY(tx, tz) + 1;
    const mesh = this.renderer.makeFireball(0xff8a2a, 0xfff0a0);
    this.meteor = { x: tx - 60, y: 120, z: tz - 30, tx, ty, tz, t: 0, mesh };
    this.hud.toast(t('meteor.come', { dir: this.dirWord(tx - p.x, tz - p.z) }), 3600);
  }
  private meteorLand() {
    const m = this.meteor!;
    this.renderer.removeObject(m.mesh);
    this.meteor = null;
    const R = B.meteor.crater;
    // くぼみ（まわりの ブロックを けずる。ダメージは 近くだけ）
    for (let dx = -R; dx <= R; dx++) for (let dz = -R; dz <= R; dz++) for (let dy = -R; dy <= 1; dy++) {
      if (dx * dx + dz * dz + dy * dy * 2 > R * R + 1) continue;
      const id = this.world.get(m.tx + dx, m.ty + dy, m.tz + dz);
      if (id !== AIR && (block(id)?.hardness ?? 0) >= 0 && id !== blockId('bedrock')) this.world.set(m.tx + dx, m.ty + dy, m.tz + dz, AIR);
    }
    const by = m.ty - Math.ceil(R / 1.4) - 1;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) this.world.set(m.tx + dx, by, m.tz + dz, blockId('meteorite'));
    this.world.set(m.tx, by + 1, m.tz, blockId('star_ore'));
    this.effects.explosion(m.tx + 0.5, m.ty, m.tz + 0.5, 3, Math.hypot(m.tx - this.player.x, m.tz - this.player.z));
    this.sfx.explosion(2, Math.hypot(m.tx - this.player.x, m.tz - this.player.z));
    const p = this.player;
    if (Math.hypot(m.tx - p.x, m.ty - p.y, m.tz - p.z) < R + 1.5) this.hurtPlayer(this.enemyDmg(6), t('meteor.hit'));
    this.hud.toast(t('meteor.land'), 3000);
  }

  /** 12月は 1日1回、近くに プレゼント箱（クリスマスは あいさつ つき） */
  private tickPresent() {
    if (this.tickCount < 600) return;
    const now = new Date();
    if (now.getMonth() + 1 !== B.present.month) return;
    const day = now.toISOString().slice(0, 10);
    if (this.info.presentDay === day) return;
    const p = this.player;
    if (!p.onGround) return;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (const d of [3, 4, 2, 5]) {
      const x = Math.floor(p.x + fx * d), z = Math.floor(p.z + fz * d);
      const y = this.world.surfaceY(x, z) + 1;
      if (this.world.get(x, y, z) !== AIR || isLiquid(this.world.get(x, y - 1, z))) continue;
      this.world.set(x, y, z, blockId('present'));
      this.info.presentDay = day;
      const xmas = now.getDate() === 24 || now.getDate() === 25;
      this.hud.toast(t(xmas ? 'present.xmas' : 'present.came'), 4000);
      this.effects.poof(x + 0.5, y + 0.5, z + 0.5, 0xf2d040);
      return;
    }
  }
  private openPresent(x: number, y: number, z: number) {
    this.world.set(x, y, z, AIR);
    for (const l of rollLoot(B.loot.present_box as LootEntry[], Math.random)) this.entities.dropItem(l.item, l.count, x + 0.5, y + 0.5, z + 0.5, 0.8);
    this.effects.poof(x + 0.5, y + 0.5, z + 0.5, 0xd8303a);
    this.sfx.fuse();
    this.hud.toast(t('present.open'), 2000);
  }

  /** 宝の地図：宝の場所を きめて（まだなら）、方角と きょりを 教える。地図にも ×じるし */
  readMap() {
    if (this.dim !== 'over') { this.hud.toast(t('treasure.over'), 1800); return; }
    const p = this.player, T = B.treasure;
    let tr = this.info.treasure;
    if (!tr || tr.found) {
      const a = Math.random() * Math.PI * 2, d = T.dist[0] + Math.random() * (T.dist[1] - T.dist[0]);
      tr = this.info.treasure = { x: Math.floor(p.x + Math.cos(a) * d), z: Math.floor(p.z + Math.sin(a) * d) };
    }
    const dx = tr.x - p.x, dz = tr.z - p.z;
    this.hud.toast(t('treasure.where', { dir: this.dirWord(dx, dz), n: Math.round(Math.hypot(dx, dz)) }), 3600);
  }
  private tickTreasure() {
    const tr = this.info.treasure, p = this.player;
    if (!tr || tr.found || Math.hypot(tr.x - p.x, tr.z - p.z) > B.treasure.near) return;
    const y = this.world.surfaceY(tr.x, tr.z) - B.treasure.depth;
    this.world.set(tr.x, y, tr.z, blockId('chest'));
    const k = this.pk(tr.x, y, tr.z), c = this.chest(k);
    for (const l of rollLoot(B.loot.treasure_chest as LootEntry[], Math.random)) addItem(c, l.item, l.count);
    this.lootedChests.add(k);
    tr.found = true;
    this.hud.toast(t('treasure.here'), 4000);
    this.effects.poof(tr.x + 0.5, y + B.treasure.depth + 1, tr.z + 0.5, 0xf2d040);
    this.achieve(this.ach.event('treasure'));
  }

  /** ひみつの言葉（82 章）：看板に 書くと ふしぎな ことが おきる */
  private secretWord(text: string, x: number, y: number, z: number) {
    const w = text.replace(/[\s　！!。、]/g, '');
    // 日本列島の 都市の名前（ひらがな）で その都市へ（96 章）
    // 富士山（104 章）：火口の ふちへ
    if ((w === 'ふじさん' || w === 'ふじ') && this.dim === 'over') { this.cityWarp(FUJI.x + 0.5, FUJI.z - B.fuji.crater - 1.5); this.hud.toast(t('fuji.warp'), 2600); this.achieve(this.ach.event('secret')); return; }
    const city = CITIES.find((c) => c.kana === w) ?? (w === 'にっぽん' ? CITIES.find((c) => c.key === 'tokyo') : undefined);
    if (city && this.dim === 'over') { this.cityWarp(city.x + 0.5, city.z + city.size * 0.5 + 0.5); this.hud.toast(t('japan.warp', { name: city.name }), 2600); this.achieve(this.ach.event('secret')); return; }
    const kind = (B.secrets as Record<string, string>)[w];
    if (!kind) return;
    const used = (this.info.secrets ??= []);
    const once = kind === 'chest' || kind === 'rift';
    if (once && used.includes(w)) { this.hud.toast(t('secret.used'), 2000); return; }
    if (once) used.push(w);
    this.hud.toast(t('secret.' + kind), 3200);
    this.achieve(this.ach.event('secret'));
    if (kind === 'chest') {
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (this.world.get(x + dx, y, z + dz) !== AIR) continue;
        this.world.set(x + dx, y, z + dz, blockId('chest'));
        const k = this.pk(x + dx, y, z + dz), c = this.chest(k);
        for (const l of rollLoot(B.loot.treasure_chest as LootEntry[], Math.random)) addItem(c, l.item, l.count);
        this.lootedChests.add(k);
        this.effects.poof(x + dx + 0.5, y + 0.5, z + dz + 0.5, 0xf2d040);
        break;
      }
    } else if (kind === 'stars') {
      if (!isNight(this.time)) this.time = Math.floor(this.time / B.time.dayTicks) * B.time.dayTicks + B.time.nightStart + 500;
      this.meteorNight = this.nightIndex();
      this.dropMeteor();
    } else if (kind === 'float') {
      this.pfx.add('levitation', 1, 60);
    } else if (kind === 'rift') {
      this.openRiftNear(4, 8);
    }
  }

  /** ネザーの門に火を付ける（75 章）：黒曜石の わく（中が はば2〜21・高さ3〜21）の中を 門でうめる */
  private lightPortal(hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number }): boolean {
    const OB = blockId('obsidian');
    const sx = hit.x + hit.nx, sy = hit.y + hit.ny, sz = hit.z + hit.nz;
    for (const axis of ['x', 'z'] as const) {
      const [ax, az] = axis === 'x' ? [1, 0] : [0, 1];
      // 下へ：床の黒曜石まで
      let y0 = sy;
      while (y0 > sy - 21 && this.world.get(sx, y0 - 1, sz) === AIR) y0--;
      if (this.world.get(sx, y0 - 1, sz) !== OB) continue;
      // 左右のはし
      let a = 0; while (a < 21 && this.world.get(sx - ax * (a + 1), y0, sz - az * (a + 1)) === AIR) a++;
      let b = 0; while (b < 21 && this.world.get(sx + ax * (b + 1), y0, sz + az * (b + 1)) === AIR) b++;
      const w = a + b + 1;
      if (w < 2 || w > 21) continue;
      const x0 = sx - ax * a, z0 = sz - az * a;
      if (this.world.get(x0 - ax, y0, z0 - az) !== OB || this.world.get(x0 + ax * w, y0, z0 + az * w) !== OB) continue;
      let h = 0; while (h < 22 && this.world.get(x0, y0 + h, z0) === AIR) h++;
      if (h < 3 || h > 21) continue;
      let ok = true;
      for (let i = 0; i < w && ok; i++) {
        const x = x0 + ax * i, z = z0 + az * i;
        if (this.world.get(x, y0 - 1, z) !== OB || this.world.get(x, y0 + h, z) !== OB) ok = false;
        for (let j = 0; j < h && ok; j++) if (this.world.get(x, y0 + j, z) !== AIR) ok = false;
      }
      for (let j = 0; j < h && ok; j++) if (this.world.get(x0 - ax, y0 + j, z0 - az) !== OB || this.world.get(x0 + ax * w, y0 + j, z0 + az * w) !== OB) ok = false;
      if (!ok) continue;
      const pid = blockId(axis === 'x' ? 'nether_portal' : 'nether_portal_z');
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) this.world.set(x0 + ax * i, y0 + j, z0 + az * i, pid);
      this.sfx.fuse();
      this.hud.toast(t('nether.lit'), 2200);
      return true;
    }
    return false;
  }

  private portalT = 0;
  private portalCd = 0;
  /** 門の中に 4秒いると 別の世界へ（75 章。クリエイティブはすぐ） */
  private portalTick() {
    if (this.portalCd > 0) { this.portalCd--; return; }
    const p = this.player;
    const cellAt = (yy: number) => block(this.world.get(Math.floor(p.x), Math.floor(yy), Math.floor(p.z)));
    // エンドポータルと ゲートウェイは すぐ 飛ぶ（本家と同じ。77 章）
    if (!this.vehicle && [p.y + 0.05, p.y + 0.6].some((yy) => cellAt(yy)?.endPortal)) { this.travel(this.dim === 'end' ? 'over' : 'end'); return; }
    if (this.dim === 'end' && [p.y + 0.05, p.y + 1].some((yy) => cellAt(yy)?.gateway)) { this.gatewayJump(); return; }
    // 時空の裂け目（82 章）：地上からは 宇宙へ、宇宙からは 入った所へ
    if (!this.vehicle && [p.y + 0.1, p.y + 1].some((yy) => cellAt(yy)?.rift)) {
      if (this.dim === 'over' && !this.suited()) { if (this.portalCd <= 0) { this.hud.toast(t('space.needSuit'), 2400); this.portalCd = 60; } return; }
      if (this.dim === 'over') { this.info.riftBack = this.besideRift(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)); this.travel('space'); return; }
      if (this.dim === 'space') { this.travel('over'); return; }
    }
    const inP = [p.y + 0.1, p.y + 1].some((yy) => cellAt(yy)?.portal);
    if (!inP || this.vehicle || this.riding) { this.portalT = 0; return; }
    if (++this.portalT === 1) this.hud.toast(t('nether.wait'), 1800);
    if (this.portalT < (this.creative ? 2 : B.nether.portalTicks)) return;
    this.portalT = 0;
    this.travel(this.dim === 'nether' ? 'over' : 'nether');
  }

  /** 別の世界へ行く（75 章）：地上の 8マス ＝ ネザーの 1マス。行った先に門が無ければ作る */
  travel(to: Dim) {
    const p = this.player, from = this.dim;
    const k = to === 'nether' ? 1 / B.nether.scale : B.nether.scale;
    const back = this.info.riftBack;
    const one = from === 'end' || to === 'end';
    const tx = to === 'space' ? 0 : from === 'space' && back ? back[0] : Math.floor(p.x * (one ? 1 : k)), tz = to === 'space' ? 0 : from === 'space' && back ? back[2] : Math.floor(p.z * (one ? 1 : k));
    // 今の世界の物を かたづける
    for (const m of [...this.mobs.list]) this.mobs.remove(m);
    this.entities.clearItems();
    this.xpOrbs.clear(); this.enemyShots.clear();
    for (const key of [...this.world.chunks.keys()]) this.renderer.removeChunkMesh(key);
    const d = this.makeDim(to);
    this.useDim(d);
    // 前に 来た ことの ある 世界は、チャンクの データは 残っているが 形（メッシュ）は 上で 消した。ぜんぶ 描き直す（108 章：宇宙から もどると 地面が 消えた）
    markAllDirty(this.world);
    this.renderer.setSpace(false);
    if (to === 'end') this.renderer.setEnd(true); else if (to === 'space') this.renderer.setSpace(true); else this.renderer.setNether(to === 'nether');
    this.player.gravityMul = to === 'space' ? B.space.gravity : 1;
    this.resetSpaceFrame(); // 体の 向きを もとに（106 章）
    for (const v of this.vehicles.list) v.mesh.visible = to === 'over';
    this.signTexts.setVisible(to === 'over'); this.decor.setVisible(to === 'over');
    // 行き先のまわりを作る
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) this.world.ensureChunk(Math.floor(tx / CHUNK) + dx, Math.floor(tz / CHUNK) + dz);
    const spot = to === 'end' ? this.endPlatform() : to === 'space' ? this.spaceArrive() : from === 'space' ? (back ? this.safeSpot(back) : this.spawnSpot()) : from === 'end' ? this.spawnSpot() : this.findPortal(tx, tz) ?? this.makePortal(tx, tz);
    p.x = spot[0] + 0.5; p.y = spot[1]; p.z = spot[2] + 0.5; p.vx = p.vy = p.vz = 0; p.fallDistance = 0;
    this.portalCd = 80;
    this.hud.toast(t(to === 'space' ? 'space.enter' : from === 'space' ? 'space.back' : to === 'end' ? 'end.enter' : to === 'nether' ? 'nether.enter' : 'nether.back'), 2600);
    if (to === 'end' && !this.info.dragonDead) { const [dx, dy, dz] = B.end.dragonSpawn as number[]; this.mobs.spawnEndDragon(dx, dy, dz); this.hud.toast(t('end.dragon'), 3600); }
    this.achieve(this.ach.event('dim', to));
    this.sfx.explosion(0.3, 10);
  }

  /** 近くの門をさがす（たて・横16マス） */
  private findPortal(x: number, z: number): [number, number, number] | null {
    let best: [number, number, number] | null = null, bd = Infinity;
    for (let dx = -16; dx <= 16; dx++) for (let dz = -16; dz <= 16; dz++) for (let y = 1; y < 127; y++) {
      if (!block(this.world.get(x + dx, y, z + dz))?.portal || block(this.world.get(x + dx, y - 1, z + dz))?.portal) continue;
      const d = Math.hypot(dx, dz);
      if (d < bd) { bd = d; best = [x + dx, y, z + dz]; }
    }
    return best;
  }

  /** 門を作る：立てる所をさがし、なければ 黒曜石の足場を作る（本家と同じ） */
  private makePortal(x: number, z: number): [number, number, number] {
    const OB = blockId('obsidian'), PT = blockId('nether_portal');
    let y = -1;
    const top = this.dim === 'nether' ? 100 : 120;
    for (let yy = top; yy > 32 && y < 0; yy--) {
      let ok = true;
      for (let i = -1; i <= 2 && ok; i++) { if (!isSolid(this.world.get(x + i, yy - 1, z))) ok = false; for (let h = 0; h < 4 && ok; h++) if (this.world.get(x + i, yy + h, z) !== AIR) ok = false; }
      if (ok) y = yy;
    }
    if (y < 0) { y = this.dim === 'nether' ? 70 : Math.max(SEA + 2, this.world.surfaceY(x, z) + 1); for (let i = -2; i <= 3; i++) for (let dz = -1; dz <= 1; dz++) { this.world.set(x + i, y - 1, z + dz, OB); for (let h = 0; h < 4; h++) this.world.set(x + i, y + h, z + dz, AIR); } }
    for (let i = -1; i <= 2; i++) { this.world.set(x + i, y - 1, z, OB); this.world.set(x + i, y + 3, z, OB); }
    for (let h = 0; h < 3; h++) { this.world.set(x - 1, y + h, z, OB); this.world.set(x + 2, y + h, z, OB); this.world.set(x, y + h, z, PT); this.world.set(x + 1, y + h, z, PT); }
    return [x, y, z];
  }

  /** ネザーの敵（75 章）：ふつうの所は ゾンビイノシシ兵・ナキクラゲ・イノシシ兵・マグマプルプル、砦の近くは ヒノコ精・クロホネ剣士 */
  private spawnNether() {
    const p = this.player, ng = this.world.nether!;
    const count = this.mobs.list.filter((m) => ANIMAL_DEFS[m.kind]?.dim === 'nether').length;
    if (count >= B.nether.maxHostile) return;
    const f = ng.fortressNear(p.x, p.z);
    const nearF = f && Math.hypot(f.x - p.x, f.z - p.z) < 60;
    const c: [string, number][] = [];
    for (const [k, d] of Object.entries(ANIMAL_DEFS)) { if (d.netherDark) c.push([k, d.netherDark.weight]); if (nearF && d.fortress) c.push([k, 60]); }
    const tot = c.reduce((n, [, w]) => n + w, 0);
    let r = Math.random() * tot, kind = c[0][0];
    for (const [k, w] of c) if ((r -= w) < 0) { kind = k; break; }
    const def = ANIMAL_DEFS[kind];
    // ヨウガンアルキ（89 章）：溶岩の海の上
    if (def.netherDark?.lava) {
      for (let a = 0; a < 6; a++) {
        const ang = Math.random() * Math.PI * 2, dist = 12 + Math.random() * 24, x = Math.floor(p.x + Math.cos(ang) * dist), z = Math.floor(p.z + Math.sin(ang) * dist);
        if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) continue;
        const y = B.nether.lavaSea + 1;
        if (isLava(this.world.get(x, y - 1, z)) && this.world.get(x, y, z) === AIR && this.world.get(x, y + 1, z) === AIR) { this.mobs.add(kind, x + 0.5, y, z + 0.5); return; }
      }
      return;
    }
    // ブタの砦（90 章）：まわりにイノシシ兵とキバイノシシ
    const bs = ng.bastionNear(p.x, p.z);
    if (bs && Math.hypot(bs.x - p.x, bs.z - p.z) < 48 && this.mobs.list.filter((m) => m.home && Math.hypot(m.home.x - bs.x, m.home.z - bs.z) < 12).length < B.nether.bastion.keep) {
      const k = Math.random() < 0.4 ? 'kibainoshishi' : 'inoshishi', ox = bs.x + (Math.random() - 0.5) * 14, oz = bs.z + (Math.random() - 0.5) * 14, fl = [1, 7][Math.floor(Math.random() * 2)];
      const m = this.mobs.add(k, ox, bs.y + fl, oz); m.home = { x: bs.x, z: bs.z }; return;
    }
    for (let a = 0; a < 6; a++) {
      const ang = Math.random() * Math.PI * 2, dist = 16 + Math.random() * 24;
      const x = Math.floor((def.fortress && f ? f.x : p.x) + Math.cos(ang) * (def.fortress ? 8 + Math.random() * 20 : dist));
      const z = Math.floor((def.fortress && f ? f.z : p.z) + Math.sin(ang) * (def.fortress ? 2 : dist));
      if (!this.world.getChunk(Math.floor(x / CHUNK), Math.floor(z / CHUNK))) continue;
      if (def.move === 'fly') {
        const y = Math.floor(p.y + 4 + Math.random() * 10);
        if ([0, 1, 2, 3].every((h) => this.world.get(x, y + h, z) === AIR)) { const m = this.mobs.add(kind, x + 0.5, y, z + 0.5); if (def.fortress) m.home = { x: x + 0.5, z: z + 0.5 }; return; }
        continue;
      }
      for (let y = Math.floor(p.y) + 12; y > 4; y--) {
        if (isSolid(this.world.get(x, y - 1, z)) && this.world.get(x, y, z) === AIR && this.world.get(x, y + 1, z) === AIR) {
          const n = def.group[0] + Math.floor(Math.random() * (def.group[1] - def.group[0] + 1));
          for (let i = 0; i < n; i++) this.mobs.add(kind, x + 0.5 + (i % 2) * 0.8, y, z + 0.5 + Math.floor(i / 2) * 0.8);
          return;
        }
      }
    }
  }

  /** ネザーウォートが育つ（75 章）：ソウルサンドの上。2分ごとに1段 */
  private wartTimers = new Map<string, number>();
  private growWart() {
    const p = this.player;
    for (let i = 0; i < 40; i++) {
      const x = Math.floor(p.x + (Math.random() - 0.5) * 48), z = Math.floor(p.z + (Math.random() - 0.5) * 48), y0 = Math.floor(p.y);
      for (let y = y0 - 12; y < y0 + 12; y++) {
        const d = block(this.world.get(x, y, z));
        if (d?.wart === undefined || d.wart >= 3) continue;
        const k = `${x},${y},${z}`, t0 = this.wartTimers.get(k) ?? this.tickCount;
        if (!this.wartTimers.has(k)) { this.wartTimers.set(k, t0); continue; }
        if (this.tickCount - t0 >= B.nether.wartStageTicks) { this.world.set(x, y, z, blockId(`nether_wart_${d.wart + 1}`)); this.wartTimers.set(k, this.tickCount); }
      }
    }
  }

  /** 火が平気か（火の耐性の薬。76 章で使う） */
  fireRes(): boolean { return this.pfx.level('fire_res') > 0; }

  /** くすりの効き目を 毎ティック当てはめる（76 章） */
  private tickEffects() {
    const e = this.pfx, p = this.player;
    e.tick();
    p.effectMul = e.speedMul() * (this.hasItem('ohachi_omamori') ? B.fuji.ohachiSpeed : 1); // お鉢巡りの お守り（105 章）
    if (e.level('regen') && this.tickCount % Math.max(1, 50 >> (e.level('regen') - 1)) === 0) this.health.heal(1);
    if (e.level('water_breathing')) this.health.air = Math.max(this.health.air, B.health.airTicks - 1);
    this.mobs.playerInvisible = e.level('invisibility') > 0;
    p.levitate = e.level('levitation');
    const nv = e.level('night_vision') > 0;
    if (nv !== this.nvOn) { this.nvOn = nv; this.renderer.setNightVision(nv, this.dim !== 'over'); }
    if (this.tickCount % 10 === 0) this.hud.renderEffects([...e.list].map(([k, v]) => ({ name: EFFECT_NAME[k] + (v.level > 1 ? ' ' + ['', 'I', 'II', 'III', 'IV'][v.level] : ''), left: Math.ceil(v.ticks / 20), color: EFFECT_COLOR[k] })));
  }
  private nvOn = false;

  /** くすりを飲む・投げる（76 章） */
  private usePotion(key: string, kind: string, splash: boolean) {
    const pk = potionKind(kind);
    if (!pk) return;
    if (splash) {
      const d = new THREE.Vector3(); this.renderer.camera.getWorldDirection(d);
      const p = this.player;
      this.arrows.throwSplash(p.eyeX() + d.x * 0.5, p.eyeY() - 0.1 + d.y * 0.5, p.eyeZ() + d.z * 0.5, d.x, d.y, d.z, 14, kind, parseInt((pk.effect ? EFFECT_COLOR[pk.effect] : '#3a6ad0').slice(1), 16));
      if (!this.creative) this.useOne();
      this.hud.renderHotbar();
      return;
    }
    this.applyPotion(kind, 1);
    if (!this.infinite) { this.useOne(); const left = this.give('glass_bottle', 1); if (left > 0) this.entities.dropItem('glass_bottle', left, this.player.x, this.player.y + 1, this.player.z); }
    this.sfx.place();
    this.hud.toast(t('potion.drank', { name: item(key)!.name }), 1200);
    this.hud.renderHotbar(); this.hud.renderStatus();
  }

  /** くすりを自分に（f＝効き目の割合。投げた時は近いほど強い） */
  private applyPotion(kind: string, f: number) {
    const pk = potionKind(kind);
    if (!pk?.effect) return;
    if (pk.effect === 'healing') { this.health.heal(Math.round(4 * pk.level * f)); return; }
    if (pk.effect === 'harming') { this.hurtPlayer(Math.round(6 * pk.level * f), t('potion.harm'), true); return; }
    const ticks = Math.round(pk.ticks * f);
    if (pk.effect === 'poison') { this.health.poisonLeft = Math.max(this.health.poisonLeft, ticks); return; }
    this.pfx.add(pk.effect, pk.level, ticks);
  }

  /** 投げたくすりが割れた：4マス以内（本家と同じ。投げるくすりは 時間が 3/4） */
  private splashAt(x: number, y: number, z: number, kind: string) {
    const pk = potionKind(kind);
    this.effects.poof(x, y, z, parseInt((pk?.effect ? EFFECT_COLOR[pk.effect] : '#3a6ad0').slice(1), 16));
    const p = this.player, d = Math.hypot(p.x - x, p.y + 0.9 - y, p.z - z);
    if (d < 4) this.applyPotion(kind, (1 - d / 4) * 0.75 + (pk?.instant ? 0.25 : 0));
    for (const m of [...this.mobs.list]) {
      const md = Math.hypot(m.x - x, m.y - y, m.z - z);
      if (md >= 4 || !pk?.effect) continue;
      const f = 1 - md / 4;
      if (pk.effect === 'harming') { if (this.mobs.hurt(m, 6 * pk.level * f, x, z, 0)) this.killMob(m); }
      else if (pk.effect === 'healing') m.hp = Math.min(m.hp + 4 * pk.level * f, ANIMAL_DEFS[m.kind]?.hp ?? m.hp);
      else if (pk.effect === 'slowness') this.mobs.addStatus(m, 'slow', Math.round(pk.ticks * 0.75 * f));
      else if (pk.effect === 'poison') { if (this.mobs.hurt(m, 2 * pk.level, x, z, 0)) this.killMob(m); }
    }
    this.sfx.breakBlock();
  }

  /** 醸造台（76 章） */
  brew(key: string): Brew {
    let b = this.brews.get(key);
    if (!b) { b = { bottles: [empty(), empty(), empty()], ing: empty(), fuel: 0, t: 0 }; this.brews.set(key, b); }
    return b;
  }
  /** 持ち物の物を醸造台へ：くすり・水のびんは下の3つ、ブレイズパウダーは燃料、ほかは材料 */
  brewInsert(key: string, i: number) {
    const all = this.allSlots(), s = all[i], b = this.brew(key);
    if (isEmpty(s)) return;
    if (s.key === 'blaze_powder' && b.fuel < 20) { b.fuel += FUEL_PER_POWDER; s.count--; if (s.count <= 0) all[i] = empty(); return; }
    if (item(s.key)?.potion?.kind) { const j = b.bottles.findIndex((x) => isEmpty(x)); if (j < 0) return; b.bottles[j] = { key: s.key, count: 1 }; s.count--; if (s.count <= 0) all[i] = empty(); return; }
    if (!isEmpty(b.ing) && b.ing.key !== s.key) return;
    if (isEmpty(b.ing)) b.ing = { key: s.key, count: 0 };
    b.ing.count++; s.count--; if (s.count <= 0) all[i] = empty();
  }
  brewTake(key: string, which: number) {
    const b = this.brew(key);
    const s = which < 3 ? b.bottles[which] : b.ing;
    if (isEmpty(s)) return;
    const left = this.give(s.key, s.count);
    if (left) s.count = left; else if (which < 3) b.bottles[which] = empty(); else b.ing = empty();
  }
  /** 醸造台が1ティック進む：20秒で 材料1つを使って3本まで変える */
  private tickBrews() {
    for (const [, b] of this.brews) {
      const can = !isEmpty(b.ing) && b.fuel > 0 && b.bottles.some((x) => !isEmpty(x) && brew(x.key, b.ing.key));
      if (!can) { b.t = 0; continue; }
      if (++b.t < BREW_TICKS) continue;
      b.t = 0; b.fuel--;
      for (let i = 0; i < 3; i++) { const x = b.bottles[i]; if (isEmpty(x)) continue; const to = brew(x.key, b.ing.key); if (to) b.bottles[i] = { key: to, count: 1 }; }
      b.ing.count--; if (b.ing.count <= 0) b.ing = empty();
      this.achieve(this.ach.event('brew'));
    }
  }

  /** 鍛冶台（76 章）：ダイヤの道具・防具＋ネザライトインゴット → ネザライト（強化は そのまま） */
  smithOptions(i: number): { label: string; cost: string; ok: boolean; why?: string; run: () => void }[] {
    const all = this.allSlots(), s = all[i];
    if (!s || isEmpty(s) || !s.key.startsWith('diamond_')) return [];
    const to = s.key.replace('diamond_', 'netherite_');
    if (!item(to)) return [];
    const have = countOf(all, 'netherite_ingot');
    return [{ label: t('smith.up', { name: item(to)!.name }), cost: t('smith.cost'), ok: have > 0 || this.creative, why: t('smith.need'),
      run: () => { if (!this.creative) removeItem(all, 'netherite_ingot', 1); const max = maxDur(to), was = maxDur(s.key); s.key = to; if (s.dur !== undefined) s.dur = Math.round(max * (s.dur / Math.max(1, was))); this.sfx.place(); this.hud.toast(t('smith.done', { name: item(to)!.name }), 1800); this.hud.renderHotbar(); this.achieve(this.ach.event('netherite')); } }];
  }

  /** 入れ物などの場所の名前（75 章）：ネザーは頭に N| を付ける */
  pk(x: number, y: number, z: number): string { return `${DIM_PREFIX[this.dim]}${x},${y},${z}`; }

  /** 実績がそろった（71 章）：お知らせを出す */
  private achieve(...lists: AchDef[][]) {
    if (this.creative) return;
    lists.flat().forEach((a, i) => setTimeout(() => { this.hud.showTip({ kind: 'level', label: t('ach.tip'), title: `${a.name}：${a.desc}` }, 2800); this.sfx.place(); }, i * 1500));
  }

  /** 額縁・絵画を置く（71 章）：かべの横の面をタップ */
  private placeDecor(base: string, hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number }) {
    if (hit.ny !== 0 || !isSolid(this.world.get(hit.x, hit.y, hit.z))) { this.hud.toast(t('deco.wall'), 1600); return; }
    const x = hit.x + hit.nx, y = hit.y, z = hit.z + hit.nz;
    if (this.world.get(x, y, z) !== AIR) return;
    const w = hit.nz === 1 ? 'n' : hit.nz === -1 ? 's' : hit.nx === 1 ? 'w' : 'e';
    const id = blockId(`${base}_${w}`);
    this.world.set(x, y, z, id);
    this.decor.set(x, y, z, id, null);
    this.sfx.place(); this.useOne();
    this.achieve(this.ach.add('placed'));
  }

  /** 額縁をタップ：空なら持っている物を1つ入れる。入っていれば取り出す */
  private tapFrame(x: number, y: number, z: number) {
    const k = `${x},${y},${z}`, id = this.world.get(x, y, z);
    const cur = this.frames.get(k);
    if (cur) { this.frames.delete(k); this.give(cur, 1); this.decor.set(x, y, z, id, null); this.sfx.place(); return; }
    const key = this.heldKey();
    if (!key) return;
    this.frames.set(k, key);
    if (!this.creative) this.useOne();
    this.decor.set(x, y, z, id, key);
    this.sfx.place();
    this.hud.renderHotbar();
  }

  /** 読み込んだ世界の額縁と絵画を描く（近くの区画が読み込まれた時。かんたんに、全部を最初に描く） */
  private loadDecor() {
    for (const [k, v] of this.frames) { const [x, y, z] = k.split(',').map(Number); this.decor.set(x, y, z, this.world.get(x, y, z) || blockId('item_frame_n'), v); }
  }

  /** リードのひも（71 章）：プレイヤーの手から、つないだ動物の首まで */
  private leashLine: THREE.LineSegments | null = null;
  private drawLeashes() {
    const ms = this.mobs.list.filter((m) => m.leash);
    if (!ms.length) { if (this.leashLine) this.leashLine.visible = false; return; }
    if (!this.leashLine) { this.leashLine = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x8a6436 })); this.renderer.scene.add(this.leashLine); }
    const p = this.player, pos: number[] = [];
    for (const m of ms) { const r = m.root.position; pos.push(p.x, p.y + 1.1, p.z, r.x, r.y + (ANIMAL_DEFS[m.kind]?.height ?? 1) * 0.8, r.z); }
    this.leashLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.leashLine.visible = true;
  }

  /** 画面の点の先のボート・トロッコ */
  private vehicleAt(sx: number, sy: number): Vehicle | null {
    const ndc = new THREE.Vector2((sx / window.innerWidth) * 2 - 1, -(sy / window.innerHeight) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.renderer.camera);
    const v = this.vehicles.pick(this.renderer.camera.position, this.raycaster.ray.direction, 6);
    if (!v || Math.hypot(v.x - this.player.x, v.z - this.player.z) > 4) return null;
    return v;
  }
  /** タップでボート・トロッコに乗る（73 章） */
  private tapVehicle(sx: number, sy: number): boolean {
    if (this.vehicle || this.riding) return false;
    const v = this.vehicleAt(sx, sy);
    if (!v) return false;
    this.vehicle = v; v.ridden = true;
    this.hud.toast(t(v.kind === 'boat' ? 'veh.boat' : v.kind === 'flying_carpet' ? 'carpet.ride' : 'veh.cart'), 2200);
    this.achieve(this.ach.event('ride'));
    return true;
  }
  /** 長押し（攻撃）でボート・トロッコをこわす。落とし物になる */
  private breakVehicle(sx: number, sy: number): boolean {
    const v = this.vehicleAt(sx, sy);
    if (!v || v === this.vehicle) return false;
    if (++v.hits! < 2) { this.sfx.hit(); return true; }
    this.vehicles.remove(v);
    this.entities.dropItem(v.kind, 1, v.x, v.y + 0.5, v.z, 0.3);
    this.sfx.breakBlock();
    return true;
  }
  /** 降りる（しゃがむ） */
  leaveVehicle() {
    const v = this.vehicle, p = this.player;
    if (!v) return;
    v.ridden = false; this.vehicle = null;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) {
      const x = v.x + dx * 1.2, z = v.z + dz * 1.2;
      if (!isSolid(this.world.get(Math.floor(x), Math.floor(v.y + 0.6), Math.floor(z))) && !isSolid(this.world.get(Math.floor(x), Math.floor(v.y + 1.6), Math.floor(z)))) { p.x = x; p.y = v.y + 0.6; p.z = z; break; }
    }
  }
  /** ボートは水の上、トロッコはレールの上に置く（73 章） */
  private placeVehicle(kind: 'boat' | 'minecart' | 'flying_carpet', hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number; id: number }, sx = window.innerWidth / 2, sy = window.innerHeight / 2) {
    if (kind === 'flying_carpet') {
      if (this.dim !== 'over') { this.hud.toast(t('carpet.over'), 1800); return; }
      this.vehicles.add('flying_carpet', hit.x + hit.nx + 0.5, hit.y + hit.ny + 0.3, hit.z + hit.nz + 0.5, this.player.yaw);
    } else if (kind === 'minecart') {
      if (!block(hit.id)?.rail) { this.hud.toast(t('veh.needRail'), 1600); return; }
      this.vehicles.add('minecart', hit.x + 0.5, hit.y + 0.0625, hit.z + 0.5, this.player.yaw);
    } else {
      const w = this.pickFluid(sx, sy);
      const x = hit.x + hit.nx + 0.5, z = hit.z + hit.nz + 0.5;
      const y = w ? w.y + 0.9 : hit.y + hit.ny;
      this.vehicles.add('boat', w ? w.x + 0.5 : x, y, w ? w.z + 0.5 : z, this.player.yaw);
    }
    this.useOne(); this.sfx.place(); this.hud.renderHotbar();
  }
  /** レールを置く：となりのレールとつながる向きにする。となりも こちらへ向け直す（73 章） */
  private placeRail(base: string, hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number }) {
    const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
    if (this.world.get(x, y, z) !== AIR || !isSolid(this.world.get(x, y - 1, z))) { this.hud.toast(t('veh.railFloor'), 1600); return; }
    const railAt = (a: number, b: number, c: number) => !!block(this.world.get(a, b, c))?.rail;
    const conns = (a: number, b: number, c: number) => (['n', 's', 'e', 'w'] as Dir[]).filter((d) => { const [dx, dz] = DIRV[d]; return railAt(a + dx, b, c + dz) || railAt(a + dx, b + 1, c + dz) || railAt(a + dx, b - 1, c + dz); });
    const setRail = (a: number, b: number, c: number, kind: string) => {
      const ds = conns(a, b, c).slice(0, kind === 'gold_rail' ? 2 : 2);
      const up: Partial<Record<Dir, boolean>> = {};
      for (const d of ds) { const [dx, dz] = DIRV[d]; if (railAt(a + dx, b + 1, c + dz)) up[d] = true; }
      let sh = shapeFrom(ds, up);
      if (kind === 'gold_rail' && sh.length === 2 && sh !== 'ns' && sh !== 'ew') sh = 'ns'; // 金のレールは曲がらない（本家と同じ）
      const key = sh === 'ns' ? kind : `${kind}_${sh}`;
      this.world.set(a, b, c, blockId(key));
    };
    this.world.set(x, y, z, blockId(base));
    setRail(x, y, z, base);
    // となりのレール：つながりが2つ未満なら、こちらへ向ける
    for (const d of ['n', 's', 'e', 'w'] as Dir[]) {
      const [dx, dz] = DIRV[d];
      for (const yy of [y, y - 1, y + 1]) {
        const id = this.world.get(x + dx, yy, z + dz), bd = block(id);
        if (!bd?.rail) continue;
        const mine = exits(bd.rail as RailShape);
        const linked = mine.filter((e) => { const [ex, ez] = DIRV[e]; return railAt(x + dx + ex, yy, z + dz + ez) || railAt(x + dx + ex, yy + 1, z + dz + ez) || railAt(x + dx + ex, yy - 1, z + dz + ez); }).length;
        if (linked <= 2) setRail(x + dx, yy, z + dz, bd.powered ? 'gold_rail' : 'rail');
      }
    }
    setRail(x, y, z, base);
    this.useOne(); this.sfx.place(); this.hud.renderHotbar();
  }

  /** 世界ごとの物（75 章）：世界・水・溶岩・レッドストーン */
  private dims: Partial<Record<Dim, DimState>> = {};
  private savedAll = new Map<string, Uint8Array>();
  dim: Dim = 'over';
  private makeDim(dim: Dim): DimState {
    const ex = this.dims[dim];
    if (ex) return ex;
    const world = new World(this.info.seed, dim);
    const pre = DIM_PREFIX[dim];
    for (const [k, v] of this.savedAll) { if (pre ? k.startsWith(pre) : !k.includes('|')) world.saved.set(k.slice(pre.length), v); }
    const d: DimState = { dim, world, water: new WaterFlow(world, WATER), fluid: null as unknown as FluidSim, lava: new LavaSim(world, B.lava.flowDelayTicks, B.lava.maxLevel), rs: null as unknown as Redstone };
    d.fluid = new FluidSim(world, dim === 'nether' ? -1 : SEA, B.water.flowDelayTicks, (x, y, z) => d.water.opened(x, y, z));
    d.rs = new Redstone(this.rsHost(world));
    world.onSet = (x, y, z, o, n) => d.rs.changed(x, y, z, o, n);
    world.onLoadChunk = (cx, cz, b) => d.rs.scanChunk(cx, cz, b);
    // どんな理由でもマスが空いたら、水が流れ込むか調べる（13 の 2.3）。流れる水も調べ直す（15 の 3章）
    d.world.onChange = (x, y, z, _old, id) => {
      if (id === AIR) d.water.opened(x, y, z);
      if (block(_old)?.solid !== block(id)?.solid || id === AIR || _old === AIR) this.mapTouched(dim, x, y, z); // 地図を 描き直す（109 章）
      d.fluid.touch(x, y, z);
      d.lava.touch(x, y, z);
      // サトウキビは 下がなくなると上も こわれる（本家と同じ。65 章）
      if (block(_old)?.cane && !block(id)?.cane && block(d.world.get(x, y + 1, z))?.cane) {
        d.world.set(x, y + 1, z, AIR);
        if (!this.creative) this.entities.dropItem('sugar_cane', 1, x + 0.5, y + 1.5, z + 0.5, 0.2);
      }
      // 看板がなくなったら文字も消す（61 章）
      if (!block(id)?.sign) { const k = `${x},${y},${z}`; if (d.world.dim === 'over' && this.signs.delete(k)) this.signTexts?.remove(k); }
    };
    // チャンクを読み込んだら、湧き水と、隣のチャンクから流れ込んでいる水を流し始める（15 の 6章）
    d.world.onChunkLoaded = (c) => {
      for (const [x, y, z] of c.springs) d.fluid.touch(x, y, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = d.world.getChunk(c.cx + dx, c.cz + dz);
        if (!n) continue;
        for (let i = 0; i < CHUNK; i++) {
          const lx = dx === 1 ? 0 : dx === -1 ? CHUNK - 1 : i;
          const lz = dz === 1 ? 0 : dz === -1 ? CHUNK - 1 : i;
          for (let y = SEA + 1; y < 128; y++) {
            if (isLiquid(n.get(lx, y, lz))) d.fluid.touch(n.cx * CHUNK + lx, y, n.cz * CHUNK + lz);
          }
        }
      }
    };
    this.dims[dim] = d;
    return d;
  }
  private useDim(d: DimState) {
    this.dim = d.dim; this.world = d.world; this.water = d.water; this.fluid = d.fluid; this.lava = d.lava; this.rs = d.rs;
  }

  /** レッドストーンの部品を置く（74 章）：向きのある物は 見ている向きで決める。置いたら true */
  private placeRedstone(key: string, hit: { x: number; y: number; z: number; nx: number; ny: number; nz: number }): boolean {
    const d = block(blockId(key));
    if (!d?.rs || d.rs === 'source' || d.rs === 'lamp' || d.rs === 'hopper') return false;
    const x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
    const cur = this.world.get(x, y, z);
    if (cur !== AIR && !isLiquid(cur) && !isPlant(cur)) return true;
    const p = this.player;
    const floor = d.rs === 'wire' || d.rs === 'lever' || d.rs === 'button' || d.rs === 'plate' || d.rs === 'torch' || d.rs === 'repeater';
    if (floor && !isSolid(this.world.get(x, y - 1, z))) { this.hud.toast(t('rs.floor'), 1600); return true; }
    let k = key;
    if (d.rs === 'repeater') { const f = placeFacing(p.yaw, 0, true); k = `repeater_${f === 'u' || f === 'd' ? 'n' : f}`; }
    else if (d.rs === 'piston' || d.rs === 'dispenser' || d.rs === 'dropper') k = key.replace(/_[nsewud]$/, '_' + placeFacing(p.yaw, -p.pitch));
    else if (d.rs === 'observer') k = key.replace(/_[nsewud]$/, '_' + placeFacing(p.yaw, -p.pitch, true));
    if (d.rs !== 'wire' && d.rs !== 'lever' && d.rs !== 'button' && d.rs !== 'plate' && d.rs !== 'torch' && p.overlapsBlock(x, y, z)) return true;
    this.world.set(x, y, z, blockId(k));
    this.sfx.place(); this.useOne(); this.hud.renderHotbar();
    this.achieve(this.ach.add('placed'));
    return true;
  }

  /** レッドストーンから ゲームへ（74 章） */
  private rsHost(world: World): RsHost {
    return {
      world,
      occupied: (x, y, z, wood) => {
        const p = this.player;
        if (!this.spectator && Math.floor(p.x) === x && Math.floor(p.z) === z && Math.floor(p.y + 0.05) === y) return true;
        if (this.mobs.list.some((m) => Math.floor(m.x) === x && Math.floor(m.z) === z && Math.floor(m.y + 0.05) === y)) return true;
        return wood && this.entities.items.some((e) => Math.floor(e.x) === x && Math.floor(e.z) === z && Math.floor(e.y + 0.05) === y);
      },
      ignite: (x, y, z, id) => { const d = block(id); if (!d?.explosive) return; this.world.set(x, y, z, AIR); this.entities.ignite(id, x, y, z, d.explosive.fuseTicks); this.sfx.fuse(); },
      setDoor: (x, y, z, open) => { const d = block(this.world.get(x, y, z))?.door; if (d && d.open !== open) this.toggleDoor(x, y, z); },
      dispense: (x, y, z, face, dropper) => this.dispense(x, y, z, face, dropper),
      hopper: (x, y, z) => this.hopperTick(x, y, z),
    };
  }

  /** ディスペンサー・ドロッパー：中の物を1つ 前へ出す（本家と同じく、ディスペンサーは矢・雪玉を撃ち、バケツの水をまく） */
  private dispense(x: number, y: number, z: number, face: Face, dropper: boolean) {
    const k = this.pk(x, y, z), c = this.chest(k, 9);
    const i = c.findIndex((s) => !isEmpty(s));
    if (i < 0) return;
    const s = c[i], [dx, dy, dz] = FV[face];
    const fx = x + 0.5 + dx * 0.7, fy = y + 0.5 + dy * 0.7, fz = z + 0.5 + dz * 0.7;
    const take = () => { s.count--; if (s.count <= 0) c[i] = empty(); };
    if (dropper) {
      const fk = this.pk(x + dx, y + dy, z + dz), fd = block(this.world.get(x + dx, y + dy, z + dz));
      if (fd && (fd.key === 'chest' || fd.container)) { if (addItem(this.chest(fk), s.key, 1) === 0) take(); return; }
    } else if (s.key === 'arrow') { this.arrows.shoot(fx, fy, fz, dx, dy + 0.1, dz, 24, 6, true); take(); this.sfx.hit(); return; }
    else if (s.key === 'snowball') { this.arrows.throwSnowball(fx, fy, fz, dx, dy + 0.1, dz, B.snowball.speed); take(); return; }
    else if ((s.key === 'water_bucket' || s.key === 'lava_bucket') && this.world.get(x + dx, y + dy, z + dz) === AIR) { this.world.set(x + dx, y + dy, z + dz, s.key === 'water_bucket' ? SOURCE_WATER : LAVA); c[i] = { key: 'bucket', count: 1 }; return; }
    this.entities.dropItem(s.key, 1, fx, fy, fz, 0.3, s.dur !== undefined || s.ench ? { extra: { dur: s.dur, ench: s.ench } } : undefined);
    take();
    this.sfx.place();
  }

  /** ホッパー：上の入れ物から1つ取り、下の入れ物へ1つ渡す。上に落ちている物も吸いこむ（74 章） */
  private hopperTick(x: number, y: number, z: number) {
    const me = this.chest(this.pk(x, y, z), 5);
    const cont = (a: number, b: number, c: number) => { const d = block(this.world.get(a, b, c)); return d && (d.key === 'chest' || d.container) ? this.chest(this.pk(a, b, c), d.rs === 'hopper' ? 5 : d.rs === 'dispenser' || d.rs === 'dropper' ? 9 : B.crafting.chestSize) : null; };
    const fur = this.furnaces.get(this.pk(x, y + 1, z));
    const up = cont(x, y + 1, z);
    if (up) { const s = up.find((q) => !isEmpty(q)); if (s && addItem(me, s.key, 1, s.dur !== undefined || s.ench ? { dur: s.dur, ench: s.ench } : undefined) === 0) { s.count--; if (s.count <= 0) { s.key = ''; s.count = 0; } } }
    else if (fur && !isEmpty(fur.output)) { if (addItem(me, fur.output.key, 1) === 0) { fur.output.count--; if (fur.output.count <= 0) fur.output = empty(); } }
    else this.entities.suckInto(x, y + 1, z, (key: string, n: number, extra?: ItemExtra) => addItem(me, key, n, extra));
    const down = cont(x, y - 1, z);
    const dfur = this.furnaces.get(this.pk(x, y - 1, z));
    const s = me.find((q) => !isEmpty(q));
    if (!s) return;
    if (down) { if (addItem(down, s.key, 1, s.dur !== undefined || s.ench ? { dur: s.dur, ench: s.ench } : undefined) === 0) { s.count--; if (s.count <= 0) { s.key = ''; s.count = 0; } } }
    else if (dfur) { const target = smeltOf(s.key) ? dfur.input : burnTime(s.key) ? dfur.fuel : null; if (target && (isEmpty(target) || target.key === s.key) && target.count < 64) { if (isEmpty(target)) { target.key = s.key; target.count = 0; } target.count++; s.count--; if (s.count <= 0) { s.key = ''; s.count = 0; } } }
  }

  /** 名札で名前を付ける（71 章） */
  private nameMob(m: Mob) {
    this.cancelHold();
    this.hud.signEd.open(m.name ?? '', (text) => {
      const name = (text ?? '').split('\n')[0].slice(0, 12).trim();
      if (!name || !this.mobs.list.includes(m)) return;
      this.mobs.setName(m, name);
      if (!this.creative) removeItem(this.allSlots(), 'name_tag', 1);
      this.hud.renderHotbar();
      this.achieve(this.ach.event('name'));
    }, { title: t('name.title'), hint: t('name.hint') });
  }

  /** 時計（71 章）：持っている間、いまの時こくを出す */
  clockLines(): string[] {
    const D = B.time.dayTicks, tod = ((this.time % D) + D) % D;
    const h = Math.floor(tod / D * 24 + 6) % 24, mi = Math.floor((tod / D * 24 * 60) % 60);
    return [t('clock.line', { h: String(h).padStart(2, '0'), m: String(mi).padStart(2, '0') }), isNight(this.time) ? t('clock.night') : t('clock.day')];
  }

  /** 敵が撃つ（69 章）。むずかしさで ねらいのぶれが変わる */
  private enemyShoot(m: Mob, kind0: ShotKind, dmg: number, speed: number) {
    if (this.spectator || this.baby) return; // おちびは 敵が 弓・魔法・火の玉を 撃たない（98 章）
    const p = this.player;
    if (m.drunk && this.time < m.drunk) return; // よっぱらっている間は 撃たない
    if (kind0 === 'summon' || kind0 === 'laser' || kind0 === 'wind') { this.specialAttack(m, kind0, dmg); return; }
    const kind = kind0;
    const err = (B.potionFx.aimError as Record<string, number>)[this.diff] ?? 6;
    const potion = kind === 'potion' ? pickPotion(Math.hypot(p.x - m.x, p.z - m.z), this.health.hp, this.pfx.level('slowness') > 0, this.health.poisonLeft > 0) : undefined;
    this.enemyShots.fire(m, kind, dmg, speed, p.x, p.y + 1.1, p.z, err, potion);
    // ヒノコ精は 小さい火の玉を3つ続けて撃つ（本家と同じ）
    if (kind === 'fireball_small') for (const d of [6, 12]) setTimeout(() => { if (this.mobs.list.includes(m)) this.enemyShots.fire(m, kind, dmg, speed, this.player.x, this.player.y + 1.1, this.player.z, err); }, d * 50);
    this.sfx.hit();
  }

  /** 敵の撃った物が当たった */
  private shotHit(s: Shot) {
    const p = this.player, name = MOB_NAMES[s.from.kind] ?? '';
    // 八咫鏡（96 章）：持ち物にあれば 敵の たまを はね返す
    if (this.hasItem('yata_mirror') && Math.hypot(s.x - p.x, s.y - p.y - 1, s.z - p.z) < 2.5 && this.mobs.list.includes(s.from)) {
      this.effects.beam(p.x, p.y + 1, p.z, s.from.x, s.from.y + 1, s.from.z); setTimeout(() => this.effects.clearBeam(), 300);
      if (this.mobs.hurt(s.from, Math.max(2, s.damage), p.x, p.z, 1)) this.killMob(s.from);
      this.hud.toast(t('sacred.reflect'), 900);
      return;
    }
    if (s.kind === 'potion') {
      if (s.potion === 'slow') { this.pfx.add('slowness', 1, B.potionFx.witchSlowTicks); this.hud.toast(t('fx.slow'), 1600); }
      else if (s.potion === 'poison') { this.health.poisonLeft = Math.max(this.health.poisonLeft, B.potionFx.witchPoisonTicks); this.hud.toast(t('fx.poison'), 1600); }
      else this.hurtPlayer(B.potionFx.harmDamage, t('fx.harm', { name }), true);
      return;
    }
    if (s.kind === 'skull') { this.explodeAt(s.x, s.y, s.z, this.easy ? 0.5 : 1, t('wither.skull'), !this.easy); if (Math.hypot(s.x - p.x, s.z - p.z) < 1.8) { this.hurtPlayer(this.enemyDmg(s.damage), t('wither.skull')); this.health.witherLeft = Math.max(this.health.witherLeft, 200); } return; }
    if (s.kind === 'fireball') { this.explodeAt(s.x, s.y, s.z, 1, t('nether.fireball'), true); if (Math.hypot(s.x - p.x, s.z - p.z) < 1.2) this.hurtPlayer(this.enemyDmg(s.damage), t('nether.fireball')); return; }
    if (this.tryBlock(s.x - s.vx, s.z - s.vz, s.damage, s.from)) return; // 盾で防げる
    if (s.kind === 'bullet') { this.hurtPlayer(this.enemyDmg(s.damage), t('fx.shot', { name })); if (!this.easy) { this.pfx.add('levitation', 1, B.end.levitateTicks); this.hud.toast(t('end.levitate'), 1600); } return; } // 浮遊（77 章）
    if (s.kind === 'fireball_small') { this.hurtPlayer(this.enemyDmg(s.damage), t('nether.fireball')); if (!this.fireRes()) this.fireTicks = Math.max(this.fireTicks, 100); return; }
    this.hurtPlayer(this.enemyDmg(s.damage), t('fx.shot', { name }));
    if (s.kind === 'arrow' && ANIMAL_DEFS[s.from.kind]?.arrowFx === 'slowness') { this.pfx.add('slowness', 1, B.mobs2.strayArrowSlow); this.hud.toast(t('fx.slow'), 1200); } // コオリホネの矢（89 章）
    if (s.kind === 'trident') this.sfx.hit();
  }

  /** ワープだまが落ちた所へ（69 章）。ダメージ 5（防具で減らない） */
  private warpTo(x: number, y: number, z: number) {
    const p = this.player;
    let ty = Math.floor(y);
    while (ty < 127 && (isSolid(this.world.get(Math.floor(x), ty, Math.floor(z))) || isSolid(this.world.get(Math.floor(x), ty + 1, Math.floor(z))))) ty++;
    p.x = x; p.y = ty; p.z = z; p.vx = p.vy = p.vz = 0; p.fallDistance = 0;
    this.effects.poof(x, ty, z, 0x3aa890);
    this.hurtPlayer(B.warpDama.damage, t('fx.warp'), true);
    this.achieve(this.ach.event('warp'));
  }

  /** ノッポカゲの頭を見つめると怒る（69 章。本家と同じく 64マスまで、間にブロックがあれば怒らない） */
  private checkStare() {
    const cam = this.renderer.camera;
    const f = new THREE.Vector3(); cam.getWorldDirection(f);
    const o = cam.position;
    for (const m of this.mobs.list) {
      const d = ANIMAL_DEFS[m.kind];
      if (!d?.blink || m.angry > 0) continue;
      const hx = m.x - o.x, hy = m.y + d.height - 0.3 - o.y, hz = m.z - o.z, dist = Math.hypot(hx, hy, hz);
      if (dist > 64 || dist < 0.5) continue;
      if ((hx * f.x + hy * f.y + hz * f.z) / dist < 1 - 0.025 / Math.max(1, dist / 4)) continue;
      const b = this.world.raycast(o.x, o.y, o.z, hx / dist, hy / dist, hz / dist, dist);
      if (b) continue;
      m.angry = B.animals.angryTicks * 2;
      this.hud.toast(t('fx.stare'), 1800);
    }
  }

  /** ヨゾラエイ（69 章）：3日ねむらないと、夜に空から 1〜3匹来る。60秒ごとに (x−72000)/x の確率（本家と同じ） */
  private trySpawnPhantom() {
    const P = B.phantom;
    if (this.peaceful || this.creative || this.restTicks < P.restTicks || this.tickCount % P.everyTicks !== 0 || !isNight(this.time)) return;
    if (Math.random() >= (this.restTicks - P.restTicks) / this.restTicks) return;
    const p = this.player;
    if (this.world.surfaceY(Math.floor(p.x), Math.floor(p.z)) > p.y + 1) return; // 空が見えない所には来ない
    const n = P.group[0] + Math.floor(Math.random() * (P.group[1] - P.group[0] + 1));
    for (let i = 0; i < n; i++) {
      const h = P.height[0] + Math.random() * (P.height[1] - P.height[0]);
      const m = this.mobs.add('yozoraei', p.x + (Math.random() - 0.5) * 10, p.y + h, p.z + (Math.random() - 0.5) * 10);
      m.angry = 100;
    }
    this.hud.toast(t('fx.phantom'), 2600);
  }

  /** 経験値をもらう（20 の 2章） */
  gainXp(n: number) {
    if (!n || this.creative) return;
    const before = levelOf(this.xp).level;
    this.xp += n;
    const after = levelOf(this.xp).level;
    if (after > before) {
      this.hud.toast(`レベルアップ！ Lv.${after}`, 1600);
      this.sfx.place();
      this.bestLevel = Math.max(this.bestLevel, after);
      this.achieve(this.ach.event('level', '', after));
      // 体力アップ（27 の 3章）
      const mh = maxHpFor(this.bestLevel);
      if (mh > this.health.maxHp) {
        this.health.hp += mh - this.health.maxHp;
        this.health.maxHp = mh;
        setTimeout(() => this.hud.toast(t('lv.hpUp', { n: mh }), 2600), 900);
      }
    }
    this.hud.renderStatus();
  }

  /** レベルの種類の経験値をもらう（36 章）。上がったら知らせ、作り方が解放されたら名前を出す */
  gainSkill(k: SkillKey, n: number) {
    if (!n || this.creative) return;
    const before = skillLevel(this.skillXp[k]);
    this.skillXp[k] += n;
    const after = skillLevel(this.skillXp[k]);
    if (after <= before) return;
    this.hud.showTip({ kind: 'level', label: t('tip.level'), title: t('skill.up', { name: t('skill.' + k), n: after }) }, 2600);
    if (k === 'craft' || k === 'cook')
      for (let lv = before + 1; lv <= after; lv++) {
        const names = [...new Set(unlockedAt(lv, k).map((r) => item(r.result.item)?.name ?? r.result.item))];
        if (names.length) setTimeout(() => this.hud.toast(t('lv.unlockSkill', { s: t('skill.' + k), n: lv, list: names.join('・') }), 3200), 1700);
      }
    this.hud.inv.refresh();
  }
  skillLv(k: SkillKey) { return skillLevel(this.skillXp[k]); }
  /** その作り方の解放に使うレベル（工作か料理） */
  recipeLevel(r: Recipe) { return this.skillLv(r.skill ?? 'craft'); }

  /** 敵が倒れた：ランダムでアイテムを落とす（必ず1個以上。16 の 6章） */
  private killMob(m: Mob) {
    if (!this.mobs.list.includes(m)) return;
    if (m.kind === 'oo_togeuo' && m.home) (this.info.elders ??= []).push(`${m.home.x},${m.home.z}`);
    if (m.kind === 'yamata_orochi') this.orochiDefeated();
    if (m.captain && !this.easy && !this.peaceful) { this.info.omen = this.time + B.raid.omenTicks; this.hud.toast(t('raid.omen'), 3000); } // 凶兆（90 章）
    const def = ANIMAL_DEFS[m.kind];
    const kxp = def ? def.xp : m.kind === 'kurotatsu' ? (this.info.dragonDead ? B.end.dragonXpAgain : B.end.dragonXp) : m.kind === 'tomaragon' ? B.dragon.xp : m.kind === 'leviathan' ? B.leviathan.xp : (B.xp.mob as Record<string, number>)[m.kind] ?? 0;
    if (!this.creative && kxp) this.xpOrbs.spawn(m.x, m.y + 0.5, m.z, kxp); // 経験値のつぶ（67 章）
    if (isMonster(m)) this.achieve(this.ach.event('kill', m.kind), this.ach.add('killed'));
    this.gainSkill('attack', kxp);
    const table = def ? def.drops : (B.loot as unknown as Record<string, LootEntry[]>)[m.kind] ?? [];
    for (const l of rollLoot(table, Math.random)) this.entities.dropItem(l.item, l.count, m.x, m.y + 0.6, m.z, 0.7);
    if (m.armed && Math.random() < B.mobs.vanilla.tridentDrop) this.entities.dropItem('trident', 1, m.x, m.y + 0.6, m.z, 0.5); // シズミゾンビのトライデント（69 章）
    // プルプルは 2〜4匹の小さいのに分かれる（本家と同じ。69 章）
    if (def?.split) { const n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const c = this.mobs.add(def.split, m.x + (Math.random() - 0.5) * def.width * 0.5, m.y + 0.2, m.z + (Math.random() - 0.5) * def.width * 0.5); c.angry = 40; } }
    const col = def ? parseInt(def.parts[0].c.slice(1), 16) : ({ zombie: 0x8a7a9c, bomb_mushroom: 0xd8402e, shadow: 0x2a1838, giant: 0x75777a, pig: 0xf3e6c8, chicken: 0x6f9e48, tomaragon: 0xa8242a, leviathan: 0x1f6f7a } as Record<string, number>)[m.kind] ?? 0xffffff;
    this.effects.poof(m.x, m.y, m.z, col);
    if (m.kind === 'tomaragon') this.hud.toast(t('dragon.beat'), 4000);
    if (m.kind === 'kurotatsu') this.endDragonDied();
    if (m.kind === 'leviathan') this.hud.toast(t('levi.beat'), 4000);
    this.sfx.mobDeath();
    if (!isAnimal(m.kind)) this.hud.toast(`${MOB_NAMES[m.kind]}をたおした`, 1200);
    this.mobs.remove(m);
  }

  /** トマラゴンの火の玉（29 の 1章）：まっすぐ飛び、プレイヤーかブロックに当たると燃え広がる。地形は壊さない */
  private fireballs: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; mesh: THREE.Object3D; water?: boolean; from?: Mob }[] = [];
  private tickFireballs() {
    const dt = 1 / B.ticksPerSecond, p = this.player, D = B.dragon;
    for (const f of [...this.fireballs]) {
      f.age++;
      if (f.water) f.vy -= 9 * dt; // 水しぶきは山なり
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      f.mesh.position.set(f.x, f.y, f.z);
      const nearPlayer = Math.hypot(p.x - f.x, p.y + 0.9 - f.y, p.z - f.z) < 1.2;
      const hitBlock = isSolid(this.world.get(Math.floor(f.x), Math.floor(f.y), Math.floor(f.z))) || (f.water && f.age > 4 && isLiquid(this.world.get(Math.floor(f.x), Math.floor(f.y), Math.floor(f.z))));
      // 怪獣どうし：撃った者以外の大きな敵に当たる（29 の 6章）
      const boss = this.mobs.list.find((m) => m !== f.from && (m.kind === 'tomaragon' || m.kind === 'leviathan') && Math.hypot(m.x - f.x, m.y + 1 - f.y, m.z - f.z) < 3.5);
      if (nearPlayer || hitBlock || boss || f.age > 140) {
        const d = Math.hypot(p.x - f.x, p.y + 0.9 - f.y, p.z - f.z);
        const dmg = f.water ? B.leviathan.spout : D.fireDamage;
        if (d < D.fireRadius) {
          const ryu = !f.water && this.armor[1]?.key === 'ryu_chest' ? B.pets.ryuFire : 1; // 竜のよろい（35 の 4章）
          this.hurtPlayer(this.enemyDmg(Math.max(1, Math.round(dmg * ryu * (1 - d / D.fireRadius * 0.6)))), f.water ? t('levi.spout') : t('dragon.fire'));
          if (f.water) { const l = d || 1; p.push(((p.x - f.x) / l) * 6, 4, ((p.z - f.z) / l) * 6); }
        }
        if (boss) { if (this.mobs.hurt(boss, B.kaiju.fireDamageToMob, f.x, f.z, 1)) this.killMob(boss); }
        this.effects.poof(f.x, f.y, f.z, f.water ? 0x4ab8ff : 0xff7a20);
        this.effects.poof(f.x, f.y + 0.5, f.z, f.water ? 0xffffff : 0xffd24a);
        this.sfx.explosion(0.5, d);
        this.renderer.removeObject(f.mesh);
        this.fireballs.splice(this.fireballs.indexOf(f), 1);
      }
    }
  }

  /** 爆発で壊れるブロックを、1ティックに上限まで処理する（13 の 4.5） */
  private processBlasts() {
    let budget = B.explosion.blocksPerTick;
    while (budget > 0 && this.blasts.length) {
      const q = this.blasts[0];
      const r = rngFor(this.seed, 'chain', this.tickCount, q.done);
      while (budget > 0 && q.done < q.blocks.length) {
        const [x, y, z] = q.blocks[q.done++];
        budget--;
        const id = this.world.get(x, y, z);
        if (id === AIR || isLiquid(id)) continue;
        const d = block(id);
        if (!d) continue;
        this.world.set(x, y, z, AIR);
        q.broken.push({ id, x, y, z });
        if (d.explosive) {
          // 誘爆：導火線は 0.5〜1.5秒のランダム（13 の 4.2）
          this.entities.ignite(id, x, y, z, randInt(r, B.explosion.chainFuseMin, B.explosion.chainFuseMax));
          continue;
        }
        // 爆発で壊れたブロックは全部落とす（13 の 1章）
        for (const drop of d.drops) { const k = rollDrop(drop, Math.random); if (k) this.entities.dropItem(k, drop.count, x + 0.5, y + 0.5, z + 0.5, 1.5); }
      }
      if (q.done >= q.blocks.length) {
        this.effects.explosionDebris(q.broken, q.cx, q.cy, q.cz, q.power);
        for (const b of q.broken) this.afterRemoved(b.x, b.y, b.z);
        this.blasts.shift();
      }
    }
  }

  private tick() {
    this.tickCount++;
    this.ach.stats.playTicks = (this.ach.stats.playTicks ?? 0) + 1;
    this.mobs.playerGold = this.armor.some((a) => !isEmpty(a) && a.key.startsWith('gold_'));
    // エリトラ（73 章）：着ていて、丈夫さが残っていれば飛べる。飛んだ1秒ごとに1へる
    { const el = this.armor[1]; this.player.elytra = el?.key === 'elytra' && (el.dur ?? 432) > 1; if (el?.key === 'elytra' && !this.infinite) { const n = this.player.takeGlideSeconds(); if (n) { el.dur = Math.max(1, (el.dur ?? 432) - n); if (el.dur <= 1) this.hud.toast(t('veh.elytraBroke'), 2000); } } }
    { const p0 = this.player, dw = Math.hypot(p0.x - this.lastWalk.x, p0.z - this.lastWalk.z); if (dw < 2 && p0.onGround && !this.riding) this.walkAcc += dw; this.lastWalk = { x: p0.x, z: p0.z }; if (this.walkAcc >= 1) { const n = Math.floor(this.walkAcc); this.walkAcc -= n; this.achieve(this.ach.add('walked', n)); } }
    this.time++;
    this.weather.tick(Math.random);
    if (this.tickCount % 40 === 0 && this.dim === 'over') { this.growCrops(); this.growCanes(); }
    if (this.tickCount % 40 === 0 && this.dim === 'nether') this.growWart();
    this.natureTick(); // 87 章：雷・火・自然の育ち
    this.extrasTick(); // 88〜90 章
    this.portalTick(); // ネザーの門（75 章）
    this.tickEye();
    if (this.dim === 'over') { this.tickRift(); this.tickMeteor(); if (this.tickCount % 20 === 0) { this.tickPresent(); this.tickTreasure(); } }
    if (this.dim === 'space') this.tickSpace();
    if (this.dim === 'end') this.tickEnd(); // ジ・エンド（77 章）
    if (this.player.jumps) { this.health.exhaust(B.food.exhaust.jump * this.player.jumps * (this.hasItem('kongo_zue_full') ? B.fuji.staffJumpMul : 1)); this.player.jumps = 0; } // 焼印の そろった 金剛杖（105 章）
    if (this.tickCount % 20 === 0) this.hud.renderClock(dayNumber(this.time), clockText(this.time), isNight(this.time), this.weather.raining);
    if (this.tickCount - this.lastSaveTick >= B.save.autoSaveTicks) void this.saveNow(); // 15秒ごとの自動保存
    // 持ち物が かわったら すぐ 保存（101 章：とつぜん 止まっても 拾った物が 消えないように）
    else if (this.tickCount % B.save.invCheckTicks === 0 && !this.saving) { const sg = this.invSig(); if (sg !== this.lastInvSig) { if (this.lastInvSig) void this.saveNow(); else this.lastInvSig = sg; } }
    const p = this.player;
    // 体力：溺れる・落下・自然回復（16 の 2章）
    // 潜水ヘルメットをかぶっていれば、水の中でも息が続く（34 の 3章）
    const headIn = isLiquid(this.world.get(Math.floor(p.x), Math.floor(p.eyeY()), Math.floor(p.z))) && this.armor[0]?.key !== 'sensui_helmet';
    p.floatBoots = this.armor[3]?.key === 'fuyu_boots' || this.hasItem('hagoromo'); // 天の羽衣（107 章）も ふわっと
    p.powderWalk = this.armor[3]?.key === 'leather_boots'; // 革のブーツは粉雪の上を歩ける（87 章）
    const before = this.health.hp;
    if (this.baby) { this.health.poisonLeft = 0; this.health.witherLeft = 0; this.fireTicks = 0; }
    const drown = this.spectator ? 0 : this.health.tick(headIn && !this.baby); // おちびは おぼれない
    if (drown) { this.sfx.hurt(); this.hud.hurt(); if (this.health.dead) this.die(); }
    if (p.landedFall > 0) {
      let d = p.inWater || p.floatBoots || this.baby ? 0 : fallDamage(p.landedFall);
      if (this.armor[3]?.key === 'hane_boots') d = Math.floor(d * B.pets.haneFall); // 羽のくつ（35 の 4章）
      if (this.riding) d = 0;
      if (d > 0 && this.hasItem('tozan_omamori')) d = Math.max(0, d - B.fuji.tozanFallCut); // 登頂の お守り（105 章）
      p.landedFall = 0;
      if (d > 0) this.hurtPlayer(d, '高い所から落ちた', true);
    }
    if (before !== this.health.hp || this.tickCount % 2 === 0) this.hud.renderStatus(); // 変わっていなければ描き直さない（hud 側で判定）
    // 敵（16 の 3〜4章）
    const night = isNight(this.time);
    // 敵はたいまつなどの光の近くには出ない（昼の地上にも出る。22 の 3章・v0.8.1 で変更）
    const over = this.dim === 'over';
    if (!this.peaceful && over) this.mobs.trySpawn(this.world, p.x, p.z, Math.random, night, (x, y, z) => roughLight(this.world, x, y, z, 0)); // ピースは敵が出ない（67 章）
    if (over) this.mobs.trySpawnAnimal(this.world, p.x, p.z, Math.random, night);
    if (this.dim === 'nether' && !this.peaceful && this.tickCount % B.nether.spawnEveryTicks === 0) this.spawnNether(); // ネザーの敵（75 章）
    // 遺跡の生き物（31 の 6章）と、遺跡に着いたときのお知らせ
    if (over && this.tickCount % B.sites.spawnEveryTicks === 0) {
      const site = siteAround(this.world.gen, p.x, p.y, p.z);
      const key = site ? `${site.kind}${site.x},${site.z}` : '';
      if (key && key !== this.lastSite) this.hud.toast(t('site.enter.' + site!.kind), 2600);
      this.lastSite = key;
      if (site) {
        const P = B.sites[site.kind];
        this.mobs.spawnSite(site.kind, site, () => siteSpawnSpot(site, Math.random, (x, y, z) => this.world.get(x, y, z), p.x, p.z), Math.random, P.hostileMax, P.animalMax, !this.peaceful && this.tickCount % B.sites.hostileEveryTicks === 0); // 敵は10秒に1組ずつ（着いた瞬間に囲まれないように）
      }
    }
    // ペット（35 の 2章）：保存から戻す・ネコのそばでは体力の回復が速い・くつの効果
    this.restorePets();
    if (this.tickCount % 100 === 0 && this.health.hp < this.health.maxHp && !this.dead && this.mobs.list.some((m) => m.tamed && m.kind === 'noranyan' && Math.hypot(m.x - p.x, m.z - p.z) < 8)) { this.health.hp = Math.min(this.health.maxHp, this.health.hp + B.pets.catHealBonus); this.hud.renderStatus(); }
    if (!this.riding) p.jumpMul = (this.armor[3]?.key === 'pyon_boots' ? B.pets.pyonJump : 1) * this.pfx.jumpMul();
    // 図鑑・豆知識（32 の 5〜6章）
    if (this.tickCount % B.learn.discoverEveryTicks === 0) this.checkDiscoveries();
    // 理科のはかせ：スポーンの小屋の前にいる（32 の 7章）
    if (over && this.tickCount % B.sites.spawnEveryTicks === 0) this.spawnHakase();
    if (over && this.tickCount % B.villages.spawnEveryTicks === 0) this.spawnStructMobs(); // 村人・ボウガン兵・クスリマジョ（72 章）
    // 遺跡コンパス（31 の 4章）：持っている間、向きと距離を出す
    if (this.tickCount % B.sites.compassEveryTicks === 0) this.hud.renderGuide(this.heldKey() === 'iseki_compass' ? this.compassLines() : this.heldKey() === 'clock' ? this.clockLines() : null);
    if (over && this.tickCount % 60 === 0) {
      if (this.peaceful) { /* ピースは大きな敵も来ない */ }
      else if (this.mobs.trySpawnKaiju(this.world, p.x, p.y, p.z, Math.random, this.time)) { this.hud.toast(t('kaiju.start'), 4500); this.sfx.explosion(1, 30); }
      else if (this.mobs.trySpawnDragon(this.world, p.x, p.y, p.z, Math.random, this.time)) { this.hud.toast(t('dragon.come'), 3500); this.sfx.explosion(0.6, 40); }
      else if (this.mobs.trySpawnLeviathan(this.world, p.x, p.y, p.z, Math.random, this.time)) { this.hud.toast(t('levi.come'), 3500); this.sfx.explosion(0.6, 30); }
      // 水と空の生き物
      const md = Math.random();
      if (md < B.animals.mediumShare.water) this.mobs.trySpawnCreature(this.world, p.x, p.y, p.z, Math.random, night, 'water');
      else if (md < B.animals.mediumShare.water + B.animals.mediumShare.air) this.mobs.trySpawnCreature(this.world, p.x, p.y, p.z, Math.random, night, 'air');
    }
    this.tickFireballs();
    this.mobs.tick(this.world, p.x, this.spectator ? p.y + 10000 : p.y, p.z, Math.random, { // 見て回る人は敵に見つからない（68 章）
      shoot: (m, kind, dmg, speed) => this.enemyShoot(m, kind, dmg, speed),
      layEgg: (m) => { this.entities.dropItem('egg', 1, m.x, m.y + 0.3, m.z, 0.1); }, // コケドリの卵（65 章）
      hitPlayer: (m, dmg) => {
        if (this.tryBlock(m.x, m.z, dmg, m)) {
          // 斧の一撃は防いでも、盾が 5秒使えなくなる（55 章。本家と同じ）
          if (ANIMAL_DEFS[m.kind]?.axe && !this.easy) { this.shieldOff = B.shield.axeDisableTicks; this.guardTicks = 0; this.hud.toast(t('shield.disabled'), 2000); }
          return; // 盾で防いだ（54 章）
        }
        const l = Math.hypot(p.x - m.x, p.z - m.z) || 1;
        if (this.health.invuln === 0) p.push(((p.x - m.x) / l) * 4, 3, ((p.z - m.z) / l) * 4);
        this.hurtPlayer(this.enemyDmg(dmg), `${MOB_NAMES[m.kind]}に襲われた`);
        if (ANIMAL_DEFS[m.kind]?.hungerHit && !this.easy) this.health.exhaust(B.mobs2.huskHunger); // ヒカラビ：おなかが減る（89 章）
        if (ANIMAL_DEFS[m.kind]?.wither) this.health.witherLeft = Math.max(this.health.witherLeft, ANIMAL_DEFS[m.kind]!.wither!); // しおれ（75 章）
        // リフレクトメイル：殴ってきた敵に、元の攻撃の半分をはね返す（55 の 4章）
        const rf = this.armorReflect();
        if (rf > 0 && m.hp > 0) {
          if (this.mobs.hurt(m, Math.min(B.armorExtra.reflectMax, dmg * rf), p.x, p.z, B.mobs.knockback * 0.5)) this.killMob(m);
          this.effects.blockBreak(blockId('glass'), m.x - 0.5, m.y + 0.8, m.z - 0.5);
        }
      },
      explode: (m) => this.explodeAt(m.x, m.y + 0.6, m.z, B.mobs.bomb_mushroom.power, 'ボムキノコの爆発', B.mobs.mobExplosionBreaksTerrain),
      slam: (m) => this.giantSlam(m),
      smash: (m, cells) => {
        for (const [x, y, z] of cells) {
          const id = this.world.get(x, y, z);
          this.world.set(x, y, z, AIR);
          this.effects.blockBreak(id, x, y, z);
          this.afterRemoved(x, y, z);
        }
        this.sfx.explosion(1, Math.hypot(p.x - m.x, p.z - m.z));
      },
      vanish: (m) => this.effects.poof(m.x, m.y, m.z, 0x2a1838),
      killed: (m) => this.killMob(m),
      dragonFire: (m, x, y, z, dx, dy, dz) => this.fireballs.push({ x, y, z, vx: dx * B.dragon.fireSpeed, vy: dy * B.dragon.fireSpeed, vz: dz * B.dragon.fireSpeed, age: 0, mesh: this.renderer.makeFireball(), from: m }),
      dragonLeft: () => this.hud.toast(t('dragon.left'), 3000),
      leviSpout: (m, x, y, z, dx, dy, dz) => this.fireballs.push({ x, y, z, vx: dx * 14, vy: dy * 14 + 3, vz: dz * 14, age: 0, mesh: this.renderer.makeFireball(0x4ab8ff, 0xd8f4ff), water: true, from: m }),
      leviLeft: () => this.hud.toast(t('levi.left'), 3000),
      bossHit: (from, to, dmg) => { if (this.mobs.hurt(to, dmg, from.x, from.z, 2)) this.killMob(to); },
      cured: (m) => { const v = this.mobs.add(ANIMAL_DEFS[m.kind]!.cure!, m.x, m.y, m.z); v.home = { x: m.x, z: m.z }; this.mobs.remove(m); this.effects.poof(v.x, v.y + 1, v.z, 0xffd84a); this.hud.toast(t('mob.cured'), 1800); },
      throwSnow: (from, to) => { const dx = to.x - from.x, dy = to.y + 1 - (from.y + 1.5), dz = to.z - from.z, l = Math.hypot(dx, dy, dz) || 1; this.arrows.throwSnowball(from.x, from.y + 1.5, from.z, dx / l, dy / l + 0.1, dz / l, B.snowball.speed); },
    }, night);
    // 大きい敵の体力ゲージ（17 の 4章）
    const giant = this.mobs.list.find((m) => m.kind === 'giant' && Math.hypot(m.x - p.x, m.z - p.z) < B.mobs.giant.barDist);
    const dragon = this.mobs.list.find((m) => m.kind === 'tomaragon');
    const endDragon = this.dim === 'end' ? this.mobs.list.find((m) => m.kind === 'kurotatsu') : undefined;
    if (this.tickCount % 5 === 0) {
      const levi = this.mobs.list.find((m) => m.kind === 'leviathan' && Math.hypot(m.x - p.x, m.z - p.z) < 60);
      if (dragon && levi && dragon.rival === levi) this.hud.renderBoss(`${MOB_NAMES.tomaragon} ${Math.ceil(dragon.hp)} 対 ${Math.ceil(levi.hp)} ${MOB_NAMES.leviathan}`, dragon.hp / B.dragon.hp);
      else if (dragon) this.hud.renderBoss(MOB_NAMES.tomaragon, dragon.hp / B.dragon.hp);
      else if (endDragon) this.hud.renderBoss(MOB_NAMES.kurotatsu, endDragon.hp / B.end.dragonHp);
      else if (levi) this.hud.renderBoss(MOB_NAMES.leviathan, levi.hp / B.leviathan.hp);
      else if (this.bossNear()) { const b = this.bossNear()!; this.hud.renderBoss(MOB_NAMES[b.kind], b.hp / (ANIMAL_DEFS[b.kind]?.hp ?? 1)); }
      else if (this.raid) this.hud.renderBoss(t('raid.bar', { n: this.raid.wave + 1, m: this.raidWaves().length }), this.raid.mobs.length / Math.max(1, this.raid.total));
      else this.hud.renderBoss(giant ? MOB_NAMES.giant : null, giant ? giant.hp / B.mobs.giant.hp : 0);
    }
    // 背後の敵の注意（30 の 1章）
    if (this.tickCount % B.warn.everyTicks === 0) {
      const th = this.dead ? null : behindThreat(p.x, p.y, p.z, p.yaw, this.mobs.list.map((m) => ({ kind: m.kind, x: m.x, y: m.y, z: m.z, hostile: !isAnimal(m.kind) || m.angry > 0 })));
      this.hud.renderWarn(th ? MOB_NAMES[th.kind] ?? th.kind : null, th?.side ?? 0);
    }
    // 矢（17 の 6章）
    if (this.bowCooldown > 0) this.bowCooldown--;
    if (this.attackCd > 0) this.attackCd--;
    // 盾（54 章）：盾ボタンを押している間だけ構える
    if (this.shieldOff > 0) this.shieldOff--;
    const guarding = this.input.guard && !!this.shieldSlot() && !this.riding && this.shieldOff === 0;
    this.hud.setGuardOff(this.shieldOff > 0);
    this.guardTicks = guarding ? this.guardTicks + 1 : 0;
    this.player.guarding = guarding;
    if (this.tickCount % 10 === 0) this.hud.setGuardButton(this.offhand.count > 0 || this.slots.some((s) => s.count > 0 && !!item(s.key)?.shield));
    this.arrows.tick(this.world, this.mobs, (m, a) => {
      // 投げたトライデントは、当たった敵の足もとに落ちる（拾えばもどる。54 章）
      if (a.kind === 'trident' && !a.loyal) this.entities.dropItem('trident', 1, m.x, m.y + 0.8, m.z, 0.3, { extra: a.extra });
      if (ANIMAL_DEFS[m.kind]?.blink) { this.mobs.teleport(m, this.world, Math.random); return; } // ノッポカゲは飛んでくる物をよけてワープ（69 章）
      if (a.kind === 'warp') { this.warpTo(m.x, m.y + 0.5, m.z); return; }
      if (a.kind === 'splash') { this.splashAt(a.x, a.y, a.z, a.potion!); return; }
      if (a.kind === 'wind') { this.windBurst(a.x, a.y, a.z); return; }
      if (a.kind === 'snowball') { // ダメージ 0、ふっ飛ばすだけ（本家と同じ。63 章）
        const l = Math.hypot(a.vx, a.vz) || 1;
        m.vx += (a.vx / l) * B.snowball.knock; m.vz += (a.vz / l) * B.snowball.knock;
        this.effects.blockBreak(blockId('snow_block'), m.x - 0.5, m.y + 0.8, m.z - 0.5);
        return;
      }
      if (m.invuln > 0) return;
      let strike = false;
      // 串刺し：水の生き物に +2.5×段階、召雷：雨の中、空の下の敵に雷（55 の 2章）
      if (a.kind === 'trident') {
        if (a.impale && isAquatic(m)) a.damage += a.impale * B.trident.impalingPerLevel;
        if (a.channel && this.weather.raining && this.world.surfaceY(Math.floor(m.x), Math.floor(m.z)) <= m.y + 0.5) strike = true;
      }
      this.sfx.hit();
      const l = Math.hypot(a.vx, a.vz) || 1;
      if (this.mobs.hurt(m, a.damage, m.x - a.vx / l, m.z - a.vz / l, B.mobs.knockback * (a.kind === 'bone' ? B.bone.knockback : 0.6))) this.killMob(m);
      if (strike && m.hp > 0) this.lightning(m);
      // 当たった骨は、その場に落ちる（拾えば何度でも投げられる）
      if (a.kind === 'bone' && Math.random() < B.bone.recoverOnHit) this.entities.dropItem('bone', 1, m.x, m.y + 1, m.z, 0.3);
    }, (a) => {
      // 外れた骨は地面に落ちて、拾える物になる
      if (a.kind === 'wind') { this.windBurst(a.x, a.y, a.z); return; }
      if (a.kind === 'snowball') { this.effects.blockBreak(blockId('snow_block'), a.x - 0.5, a.y - 0.5, a.z - 0.5); return; }
      if (a.kind === 'warp') { this.warpTo(a.x, a.y, a.z); return; }
      if (a.kind === 'splash') { this.splashAt(a.x, a.y, a.z, a.potion!); return; }
      if (a.kind === 'bone') this.entities.dropItem('bone', 1, a.x, a.y, a.z, 0.2);
      else if (a.kind === 'trident') this.entities.dropItem('trident', 1, a.x, a.y, a.z, 0.1, { extra: a.extra });
      else if (a.pickup) this.entities.dropItem('arrow', 1, a.x, a.y, a.z, 0.1);
    }, (a) => {
      // 忠誠のトライデントがもどってきた：空いている枠（なければ持ち物）へ
      const left = this.give('trident', 1, a.extra);
      if (left) this.entities.dropItem('trident', 1, p.x, p.y + 1, p.z, 0.2, { extra: a.extra });
      this.sfx.place();
    });
    this.enemyShots.tick(this.world, p.x, p.y, p.z, (s) => this.shotHit(s));
    // のろさ（69 章）
    this.tickEffects();
    // ねむらない日がつづくと ヨゾラエイが来る（69 章）
    if (!this.spectator) { this.restTicks++; if (this.dim === 'over') this.trySpawnPhantom(); }
    // ノッポカゲの目を見ると怒る（69 章）
    if (this.tickCount % 5 === 0 && !this.spectator && !this.creative) this.checkStare();
    if (!this.spectator) this.xpOrbs.tick(p.x, p.y, p.z, (x, y, z) => isSolid(this.world.get(x, y, z)), (v) => { this.gainXp(v); this.sfx.xp(); });
    this.arrows.home = { x: p.x, y: p.eyeY() - 0.4, z: p.z };
    // マグマブロックの上ではやけど（17 の 5章）。0.5秒の無敵時間で、実際は 0.5秒ごとに 1
    // しゃがんでいれば、やけどしない（23 の 1章。本家と同じ）
    if (p.onGround && !p.sneaking) {
      const hot = block(this.world.get(Math.floor(p.x), Math.floor(p.y - 0.05), Math.floor(p.z)))?.hot;
      // ヒヒイロカネの道具を持っていると、やけどしない（32 の 3章）
      if (hot && !this.heldKey()?.startsWith('hihiirokane_')) this.hurtPlayer(hot, 'マグマブロックでやけど');
    }
    // サボテンにさわると 0.5秒ごとに 1（本家と同じ。62 章）。少しでも体がふれていれば
    {
      const hw = 0.3 + 0.07;
      for (let yy = Math.floor(p.y); yy <= Math.floor(p.y + 1.7) && true; yy++) {
        let hit = 0;
        for (let xx = Math.floor(p.x - hw); xx <= Math.floor(p.x + hw); xx++)
          for (let zz = Math.floor(p.z - hw); zz <= Math.floor(p.z + hw); zz++) {
            const th = block(this.world.get(xx, yy, zz))?.thorny;
            if (th && p.x + hw > xx + 1 / 16 && p.x - hw < xx + 15 / 16 && p.z + hw > zz + 1 / 16 && p.z - hw < zz + 15 / 16) hit = th;
          }
        if (hit) { this.hurtPlayer(hit, t('cactus.hurt')); break; }
      }
    }
    this.lavaTick();
    this.fishTick();
    // 読みこんだばかりの場所の看板に、文字を出す（61 章）
    if (this.tickCount % 40 === 0) for (const [k, v] of this.signs) if (!this.signTexts.has(k)) { const [x, y, z] = k.split(',').map(Number); const id = this.world.get(x, y, z); if (block(id)?.sign) this.signTexts.set(x, y, z, id, v); }
    this.revealMap();
    if (this.tickCount % B.bgm.checkEveryTicks === 0) this.updateMusic();
    const boom = this.entities.tick(this.world, p.x, p.y, p.z, (key, count, extra) => {
      const left = this.give(key, count, extra);
      if (left < count) this.hud.toast(t('pickup', { name: item(key)?.name ?? key, count: count - left }));
      return left;
    });
    // かまど（19 の 4章）：焼いている間、置いてある場所に関係なく進む
    for (const f of this.furnaces.values()) {
      const fk = f.kind, mul = B.stations.furnaceMul;
      const done = furnaceTick(f, (out) => (item(out)?.food ? cookSpeed(this.skillLv('cook')) : 1) * (fk ? mul : 1), (out) => (fk === 'smoker' ? !!item(out)?.food : fk === 'blast' ? !item(out)?.food : true));
      if (done) { this.achieve(this.ach.event('smelt', f.output.key)); this.gainXp(B.xp.smelt); if (item(f.output.key)?.food) this.gainSkill('cook', B.skills.xp.cookSmelt); else this.gainSkill('craft', B.skills.xp.craftSmelt); }
      if (done || f.burn > 0) this.hud.inv.refreshFurnace();
    }
    for (const b of boom) this.explode(b);
    this.processBlasts();
    this.water.step(B.water.flowPerTick);
    this.rs.tick(); // レッドストーン（74 章）
    this.tickBrews(); // 醸造台（76 章）
    this.fluid.step(B.water.flowChecksPerTick);
    this.lava.step(B.lava.flowChecksPerTick);

    // 長押し中：狙ったブロックを壊し続ける（13 の 2.1、2.2）
    if (this.breakDelay > 0) this.breakDelay--;
    const aim = this.settings.control === 'crosshair' ? (this.breakBtn ? { x: window.innerWidth / 2, y: window.innerHeight / 2 } : null) : this.hold;
    if (aim && this.swing === 0) this.swing = 0.01; // 壊している間は腕を振り続ける
    // 指（照準）の先に敵がいれば、壊すより攻撃を優先する。押している間は 0.5秒ごとに当たる（16 の 5章）
    // 画面を開いている間は、長押しの操作をしない（NPC の画面が何度も開き直すのを防ぐ）
    if (aim && (this.hud.anyScreenOpen() || this.spectator)) { this.cancelHold(); return; } // 見て回るだけの時はさわれない（68 章）
    if (aim && ((this.heldKey() !== "trident" && this.heldKey() !== "fishing_rod" && this.tryShoot(aim.x, aim.y)) || this.tryAttack(aim.x, aim.y))) { this.breaking = null; this.holdNoMob = 0; this.renderer.hideTarget(); return; }
    // 敵を押さえて始めた長押し：敵がいなくなってすぐはブロックを壊さない（うっかり掘らないように）。
    // 指の先に敵がいない時間が 0.6秒 続いたら、そのまま掘れるようにする（本家も押し続ければ掘る。45 の 3章）
    if (this.hold?.attackOnly) {
      if (++this.holdNoMob < B.breaking.afterKillTicks) { this.breaking = null; this.renderer.hideTarget(); return; }
      this.hold.attackOnly = false;
    }
    this.holdNoMob = 0;
    if (aim && this.breakDelay === 0) {
      const hit = this.pick(aim.x, aim.y);
      if (!hit) { this.breaking = null; this.renderer.hideTarget(); return; }
      const heldDef = this.heldKey() ? item(this.heldKey()!) : undefined;
      const tb = block(hit.id);
      if (heldDef?.igniter && tb?.explosive) {
        // 着火具で爆弾を長押ししても、壊さずに火を付ける
        this.world.set(hit.x, hit.y, hit.z, AIR);
        this.entities.ignite(hit.id, hit.x, hit.y, hit.z, tb.explosive.fuseTicks);
        this.sfx.fuse();
        this.wearTool(1);
        this.hold = null;
        this.breakBtn = false;
        return;
      }
      if (!this.breaking || this.breaking.x !== hit.x || this.breaking.y !== hit.y || this.breaking.z !== hit.z) {
        this.breaking = { x: hit.x, y: hit.y, z: hit.z, progress: 0 }; // 狙いが移ったら 0 に戻す
      }
      const step = this.creative ? 1 : this.baby
        ? babyDigStep(progressPerTick(hit.id, this.heldKey(), { onGround: true, inWater: false }) * digMultiplier(this.slots[this.selected]) * digMul(this.skillLv('dig'))) // おちびは 空中・水中でも おそくならない
        : progressPerTick(hit.id, this.heldKey(), { onGround: p.onGround, inWater: p.inWater }) * digMultiplier(this.slots[this.selected]) * digMul(this.skillLv('dig')) * this.pfx.digMul();
      if (step === 0 && block(hit.id)?.minTier === 'ancient' && this.tickCount - this.drillTipAt > 60) { this.drillTipAt = this.tickCount; this.hud.toast(t('drill.only'), 1800); }
      this.breaking.progress += step;
      if (this.breaking.progress >= 1) {
        this.breakAt(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz);
        this.breaking = null;
        this.breakDelay = B.breaking.delayTicks;
        this.renderer.hideTarget();
      } else this.renderer.showTarget(hit.x, hit.y, hit.z, this.breaking.progress);
    }
  }

  /** プレイヤーの周りのチャンクを読み込み、遠いものを外す */
  private streamChunks() {
    const R = QUALITY.renderDistance;
    const pcx = Math.floor(this.player.x / CHUNK);
    const pcz = Math.floor(this.player.z / CHUNK);
    let made = 0;
    outer: for (let r = 0; r <= R + 1; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (!this.world.getChunk(pcx + dx, pcz + dz)) {
            this.world.ensureChunk(pcx + dx, pcz + dz);
            if (++made >= B.world.chunksPerFrame) break outer;
          }
        }
    for (const c of [...this.world.chunks.values()]) {
      if (Math.max(Math.abs(c.cx - pcx), Math.abs(c.cz - pcz)) > R + 2 && !c.modified) {
        this.world.chunks.delete(chunkKey(c.cx, c.cz));
        this.renderer.removeChunkMesh(chunkKey(c.cx, c.cz));
      }
    }
  }

  private updateCamera(dt: number) {
    // 旋回の途中なら、残りの角度を少しずつ回す
    if (this.turnLeft !== 0) {
      const step = (Math.PI / 2) * (dt * 1000 / B.touch.turnMs);
      const d = Math.sign(this.turnLeft) * Math.min(Math.abs(this.turnLeft), step);
      this.player.yaw += d;
      this.turnLeft -= d;
    }
    // 目線ボタンの途中なら、なめらかに 上げ下げ
    if (this.yawTarget !== null) {
      // 敵の ほうへ 回る（111 章）。半回転を turnMs で
      const step = Math.PI * (dt * 1000 / B.faceEnemy.turnMs);
      const diff = this.yawTarget - this.player.yaw;
      if (Math.abs(diff) <= step) { this.player.yaw = this.yawTarget; this.yawTarget = null; } else this.player.yaw += Math.sign(diff) * step;
    }
    if (this.pitchTarget !== null) {
      const step = (Math.PI / 2) * (dt * 1000 / B.touch.turnMs);
      const diff = this.pitchTarget - this.player.pitch;
      if (Math.abs(diff) <= step) { this.player.pitch = this.pitchTarget; this.pitchTarget = null; } else this.player.pitch += Math.sign(diff) * step;
    }
    const cam = this.renderer.camera;
    const p = this.player;
    const [sx, sy] = this.effects.shakeOffset(dt);
    // 宇宙の 衛星（106 章）：体の 向きの 回転を なめらかに 追いかける
    const tq = this.frameQ(this.dim === 'space' ? this.sp.frame : IDENTITY);
    if (this.dim === 'space') this.camFrameQ.slerp(tq, Math.min(1, dt * B.space.camTurn)); else this.camFrameQ.copy(tq);
    const fq = this.camFrameQ;
    cam.quaternion.copy(fq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ')));
    const ex = p.eyeX(), ey = p.eyeY(), ez = p.eyeZ();
    const upv = new THREE.Vector3(0, 1, 0).applyQuaternion(fq);
    if (this.settings.view === 'first') {
      cam.position.set(ex + sx, ey + sy, ez);
    } else {
      // 後ろへ 4マス。壁があれば手前まで近づける（14 の 5章）
      const back = new THREE.Vector3(0, 0, 1).applyQuaternion(cam.quaternion);
      const want = B.camera.thirdPersonDistance, th = B.camera.thirdPersonHeight;
      const hit = this.world.raycast(ex + upv.x * th, ey + upv.y * th, ez + upv.z * th, back.x, back.y, back.z, want);
      const dist = hit ? Math.max(0.3, hit.dist - 0.3) : want;
      cam.position.set(ex + upv.x * th + back.x * dist + sx, ey + upv.y * th + back.y * dist + sy, ez + upv.z * th + back.z * dist);
    }
    // キャラの位置と向き・動き
    const a = this.avatar;
    a.root.visible = this.settings.view === 'third';
    a.root.position.set(p.x + upv.x * p.seat, p.y + upv.y * p.seat, p.z + upv.z * p.seat);
    a.root.quaternion.copy(fq).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw));
    a.head.rotation.x = -p.pitch * 0.6;
    a.root.scale.y = p.sneaking ? 0.93 : 1;
    animateCharacter(a, this.walk, this.walkSpeed, this.swing);
  }

  /** 歩きの動き・腕振り・持ち物の表示を進める */
  private updateAnimation(dt: number) {
    const p = this.player;
    const v = Math.hypot(p.vx, p.vz);
    this.walkSpeed += ((p.onGround ? Math.min(1, v / B.player.walkSpeed) : 0) - this.walkSpeed) * Math.min(1, dt * 10);
    this.walk += v * dt;
    if (this.swing > 0) {
      this.swing += dt / 0.25;
      if (this.swing >= 1) this.swing = 0;
    }
    // 着ている防具を 体に重ねる（79 章）
    const ak = this.armor.map((x) => (x && x.count > 0 ? x.key : '')).join(',');
    if (ak !== this.avatarArmorKey) { this.avatarArmorKey = ak; dressArmor(this.avatar, ak.split(',').map((k) => k || null)); const ch = ak.split(',')[1]; this.viewModel.setSleeve(ch && ch !== 'elytra' ? iconMainColor(ch) : null); }
    const key = this.heldKey();
    this.viewModel.setItem(key);
    this.viewModel.update(dt, this.swing, this.walk, this.walkSpeed);
    if (key !== this.avatarHeldKey) {
      if (this.avatarHeld) this.avatar.hand.remove(this.avatarHeld);
      this.avatarHeld = buildHeldItem(this.renderer, key);
      this.avatarHeldKey = key;
      if (this.avatarHeld) {
        if (this.avatarHeld instanceof THREE.Group) { this.avatarHeld.scale.setScalar(0.9); this.avatarHeld.rotation.set(0, Math.PI / 2, -0.8); this.avatarHeld.position.set(0, -0.05, -0.15); }
        else { this.avatarHeld.position.set(0, -0.08, -0.08); }
        this.avatar.hand.add(this.avatarHeld);
      }
    }
  }

  private frame() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // fps の計測と、重いときの解像度の自動調整（04 の 4章）
    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 1) {
      this.fps = Math.round(this.fpsFrames / this.fpsTime);
      this.fpsFrames = 0;
      this.fpsTime = 0;
      this.hud.setFps(this.fps);
      if (this.fps < 26) this.lowFpsTime++; else this.lowFpsTime = 0;
      // 重いときは まず 太陽の影を 切る（86 章）
      if (this.fps < B.graphics.auto.slowFps && this.renderer.shadowsOn) { if (++this.shadowSlow >= B.graphics.auto.slowSeconds) { this.renderer.shadowsOn = false; this.hud.toast(t('gfx.noShadow'), 2600); this.shadowSlow = 0; } } else this.shadowSlow = 0;
      // 遠くまで見えて重いときは、まず 見える距離を 4 にもどす（78 章）
      if (this.fps < B.graphics.auto.slowFps && QUALITY.renderDistance > 4 && !this.renderer.shadowsOn) { if (++this.farSlow >= B.graphics.auto.slowSeconds) { QUALITY.renderDistance = QUALITY.renderDistance > 6 ? 6 : 4; this.renderer.refreshFog(); this.hud.toast(t('gfx.nearer'), 2600); this.farSlow = 0; } } else this.farSlow = 0;
      if (this.lowFpsTime >= 2 && this.renderer.pixelRatio > 0.6) {
        this.renderer.setPixelRatio(Math.max(0.6, this.renderer.pixelRatio - 0.2));
        this.effects.quality = Math.max(0.3, this.effects.quality - 0.2);
        this.lowFpsTime = 0;
      }
    }
    if (!this.paused && !this.dead && !noticeOpen() && !talkOpen()) { // お知らせの間は 止める（92 章）
      this.acc += dt;
      while (this.acc >= 1 / TPS) {
        this.acc -= 1 / TPS;
        this.tick();
      }
      const inp = this.input;
      // ダッシュ（23 の 1章）：おなかが空いている（満腹度6以下）ときはできない。走った距離で疲れる
      const canSprint = this.creative || this.health.food > B.food.sprintMinFood;
      const sprint = inp.sprint && canSprint && !inp.sneak;
      const ox = this.player.x, oz = this.player.z;
      // 乗っている間：しゃがむと降りる（35 の 1章）
      if (this.riding && (inp.sneak || this.riding.hp <= 0 || !this.mobs.list.includes(this.riding))) this.dismount();
      if (this.vehicle && inp.sneak) this.leaveVehicle();
      if (this.dim === 'over') this.vehicles.update(this.world, dt, { forward: inp.forward, yaw: this.player.yaw, up: inp.jump });
      const riding = this.riding;
      if (this.vehicle) { const p = this.player, v = this.vehicle; p.x = v.x; p.y = v.y + (v.kind === 'boat' ? 0.15 : v.kind === 'flying_carpet' ? 0.12 : 0.3); p.z = v.z; p.vx = p.vy = p.vz = 0; p.fallDistance = 0; p.onGround = true; }
      else if (this.dim === 'space') this.spaceMove({ forward: inp.forward, strafe: inp.strafe, jump: inp.jump, sneak: inp.sneak, sprint }, dt); // 衛星の 重さ（106 章）
      else this.player.update(this.world, { forward: inp.forward, strafe: inp.strafe, jump: inp.jump, sneak: riding ? false : inp.sneak, sprint: riding ? false : sprint }, dt);
      if (riding) {
        const p = this.player;
        riding.walk += Math.hypot(p.x - riding.x, p.z - riding.z);
        riding.px = riding.x = p.x; riding.py = riding.y = p.y; riding.pz = riding.z = p.z;
        riding.yaw = p.yaw;
      }
      if (sprint) this.health.exhaust(B.food.exhaust.sprintPerM * Math.hypot(this.player.x - ox, this.player.z - oz));
      this.hud.setSprint(sprint);
      this.effects.update(dt);
      this.streamChunks();
    }
    this.renderer.updateChunks(this.world, B.world.chunksPerFrame);
    this.updateAnimation(dt);
    this.updateCamera(dt);
    this.entities.frame(now / 1000);
    this.xpOrbs.frame(now / 1000);
    this.drawLeashes();
    this.mobs.frame(Math.min(1, this.acc * TPS), now / 1000);
    const tt = this.time + Math.min(1, this.acc * TPS);
    // 雨の日は暗く、空が灰色になる。雨つぶは、空が見える所でだけ見える（23 の 4章）
    const wl = this.weather.level;
    if (this.dim === 'over') this.renderer.setTime(daylight(tt) * (1 - (this.weather.thunder ? B.thunder.darken : B.weather.darken) * wl) + (this.boltLeft > 0 ? 0.5 : 0), sunAngle(tt), twilight(tt) * (1 - wl), wl);
    // ホタルと 落ち葉（86 章）
    { const dl = daylight(tt); const p = this.player; this.ambient.update(this.world, p.x, p.y, p.z, Math.min(0.1, (now - this.lastAmb) / 1000), Math.max(0, Math.min(1, (0.45 - dl) * 3)), this.dim === 'over' && wl < 0.3 && !p.inWater, dl); this.lastAmb = now; }
    // カメラが水の中なら、青い霧（深いほど暗い）
    const cp = this.renderer.camera.position;
    this.renderer.setUnderwater(isLiquid(this.world.get(Math.floor(cp.x), Math.floor(cp.y), Math.floor(cp.z))) ? Math.max(0, SEA - cp.y) : null);
    const c = this.renderer.camera.position;
    const covered = this.world.surfaceY(Math.floor(c.x), Math.floor(c.z)) > c.y;
    this.renderer.updateRain(dt, covered ? 0 : wl, (x, z) => this.world.surfaceY(Math.floor(x), Math.floor(z)));
    this.renderer.render();
    if (this.settings.view === 'first') this.viewModel.render();
  }

  /** テスト・確認用 */
  debugState() {
    return { x: this.player.x, y: this.player.y, z: this.player.z, fps: this.fps, chunks: this.world.chunks.size, meshes: this.renderer.meshCount(), items: this.entities.items.length, bombs: this.entities.bombs.length, tick: this.tickCount, hp: this.health.hp, air: this.health.air, mobs: this.mobs.list.length, dead: this.dead };
  }
}
