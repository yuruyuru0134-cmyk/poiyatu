import type { CharacterDef } from '../entity/character';
// 保存データの形（08 データ仕様書 5章）。画面や IndexedDB と切り離して、テストできるようにしている
import type { Slot } from '../ui/hud';

/** 保存形式の版。形を変えたら上げて、古い版を直す処理を足す（08 の 5.2） */
export const FORMAT_VERSION = 1;

export interface WorldInfo {
  worldId: string;
  formatVersion: number;
  name: string;
  seed: string;
  createdAt: string;
  lastPlayedAt: string;
  /** 中身を取り出したチェスト（"x,y,z"） */
  lootedChests: string[];
  /** 図鑑で見つけた物（32 の 5章） */
  discovered?: string[];
  /** 歩いた所の地図（38 の 1章）。16×16 ごとに base64 */
  map?: Record<string, string>;
  /** 正解したクイズ（32 の 7章） */
  quizSolved?: string[];
  /** ペット・くらを付けた動物（35 章） */
  pets?: { kind: string; saddled?: boolean; tamed?: boolean }[];
  /** 通算の時間（ティック）。17 の 1章。古い保存には無い（無ければ朝から） */
  time?: number;
  /** 遊び方（19 の 5章）。古い保存には無い＝クリエイティブ（今までの遊び方） */
  mode?: 'survival' | 'creative' | 'hardcore';
  /** ハードコアで倒れた（68 章）。このあとは見て回るだけ */
  hardcoreOver?: boolean;
  /** ハテノリュウを倒した（77 章） */
  dragonDead?: boolean;
  /** 82 章：裂け目に入った場所（帰る所）、プレゼントを もらった日、宝の地図の 宝、使った ひみつの言葉、流れ星を 調べた夜 */
  riftBack?: [number, number, number];
  presentDay?: string;
  treasure?: { x: number; z: number; found?: boolean; placed?: boolean };
  secrets?: string[];
  meteorNight?: number;
  /** 作った ゲートウェイの数（77 章） */
  gateways?: number;
  /** チェストの中身とかまど（19 の 3〜4章） */
  chests?: Record<string, SavedSlot[]>;
  furnaces?: Record<string, unknown>;
  /** 看板の文字（61 章）。"x,y,z" → 文字 */
  signs?: Record<string, string>;
  /** 額縁の中身（71 章） */
  frames?: Record<string, string>;
  /** 醸造台（76 章） */
  brews?: Record<string, { bottles: SavedSlot[]; ing: SavedSlot; fuel: number; t: number }>;
  /** リピーターの遅れ（74 章） */
  repeaters?: Record<string, number>;
  /** 置いたボート・トロッコ（73 章） */
  vehicles?: { kind: 'boat' | 'minecart' | 'flying_carpet'; x: number; y: number; z: number; yaw: number }[];
  /** 植えたサトウキビ（65 章） */
  canes?: Record<string, number>;
  /** 植えた作物（21 の 3章） */
  crops?: Record<string, number>;
  /** 天気（23 の 4章） */
  weather?: { raining: boolean; left: number; thunder?: boolean };
  /** 88〜90 章：作業台の中身など・リスポーンアンカー（x,y,z,充電）・凶兆の終わり・使った宝物庫・たおしたオオトゲウオ */
  extras?: { composts?: Record<string, number>; beacons?: Record<string, number>; stands?: Record<string, unknown>; notes?: Record<string, number>; trials?: Record<string, number> };
  anchor?: [number, number, number, number];
  /** 拠点（100 章）。地上だけ。最後に 登録した 拠点が 復活地点 */
  bases?: { name: string; x: number; y: number; z: number; yaw: number }[];
  omen?: number;
  vaults?: string[];
  elders?: string[];
  /** 96 章：行った都市・三種の神器がそろった・ヤマタノオロチを たおした */
  cities?: string[];
  /** 宇宙の イベント（107 章）：見つけた 宝・わたした 宝・ごほうび・リングの 記録・おもちの 日 */
  space?: { found: string[]; given: string[]; rewarded: boolean; ringBest?: number; ringClear?: boolean; mochiDay?: number; burned?: boolean };
  /** 富士山（105 章）：焼印・お鉢巡り・御来光・もらった お守り・まだ とどいていない 手紙 */
  fuji?: { stamps: number[]; ohachi: number[]; goraiko: boolean; goraikoDay?: number; got: string[]; letters: number };
  sacred?: boolean;
  orochiDone?: boolean;
  /** この世界のキャラ（14 の 4章 v0.8.3）。ほかの世界では使わない */
  character?: CharacterDef;
}

export interface SavedSlot { key: string; count: number; dur?: number; broken?: boolean; ench?: Partial<Record<string, number>>; box?: string }

export interface PlayerSave {
  x: number; y: number; z: number; yaw: number; pitch: number;
  hp: number; air: number;
  selected: number;
  /** count が -1 は「いくらでも使える」（JSON は Infinity を保存できないため） */
  slots: SavedSlot[];
  picked: [string, number][];
  spawn: { x: number; y: number; z: number; yaw: number };
  /** 持ち物（ホットバーに入っていない物。17 の 7章）。古い保存には無い */
  storage?: SavedSlot[];
  /** 経験値（20 の 2章） */
  xp?: number;
  /** レベルの種類ごとの経験値（36 章） */
  skills?: Partial<Record<'attack' | 'dig' | 'cook' | 'craft' | 'life', number>>;
  /** 満腹度・隠し満腹度（21 の 1章） */
  /** 今までに届いた一番高いレベル（27 の 1章） */
  bestLevel?: number;
  /** 最後にねむってからのティック（69 章） */
  rest?: number;
  /** いる世界（75 章） */
  dim?: 'over' | 'nether' | 'end' | 'space';
  /** 実績と記録（71 章） */
  ach?: string[];
  stats?: Record<string, number>;
  /** 身に着けている防具（23 の 3章） */
  armor?: SavedSlot[];
  /** 盾の欄 */
  offhand?: SavedSlot;
  food?: number;
  saturation?: number;
}

export function newWorldId(now = new Date(), rand = Math.random): string {
  const d = now.toISOString().slice(0, 10).replace(/-/g, '');
  return `w_${d}_${Math.floor(rand() * 36 ** 4).toString(36).padStart(4, '0')}`;
}

export function encodeSlots(slots: Slot[]): SavedSlot[] {
  return slots.map((s) => ({ ...s, count: s.count === Infinity ? -1 : s.count }));
}

export function decodeSlots(saved: SavedSlot[]): Slot[] {
  return saved.map((s) => ({ ...s, count: s.count === -1 ? Infinity : s.count }));
}

/** 読み込んでよい版か。新しすぎる（アプリが古い）ときは壊さずに止める */
export function versionCheck(v: number): 'ok' | 'too_new' {
  return v > FORMAT_VERSION ? 'too_new' : 'ok';
}

// ---- 書き出しファイル（.poiworld）：JSON を gzip で圧縮したもの（08 の 6章） ----
export interface PoiWorldFile {
  type: 'poiworld';
  formatVersion: number;
  world: WorldInfo;
  player: PlayerSave | null;
  /** "cx:cz" → ブロック（base64） */
  chunks: Record<string, string>;
}

export function toB64(u: Uint8Array): string {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(b: string): Uint8Array {
  const s = atob(b);
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}

async function pipe(data: Uint8Array, stream: GenericTransformStream): Promise<Uint8Array> {
  const out = new Blob([data as BlobPart]).stream().pipeThrough(stream as unknown as TransformStream<Uint8Array, Uint8Array>);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encodeFile(world: WorldInfo, player: PlayerSave | null, chunks: Map<string, Uint8Array>, compress = true): Promise<Uint8Array> {
  const file: PoiWorldFile = { type: 'poiworld', formatVersion: FORMAT_VERSION, world, player, chunks: {} };
  for (const [k, v] of chunks) file.chunks[k] = toB64(v);
  const raw = new TextEncoder().encode(JSON.stringify(file));
  return compress ? pipe(raw, new CompressionStream('gzip')) : raw;
}

export async function decodeFile(data: Uint8Array): Promise<{ world: WorldInfo; player: PlayerSave | null; chunks: Map<string, Uint8Array> }> {
  // gzip（.poiworld）でも、縮めていない JSON（claude.ai の中で書き出した .poiworld.json）でも読める
  const isGzip = data[0] === 0x1f && data[1] === 0x8b;
  const json = new TextDecoder().decode(isGzip ? await pipe(data, new DecompressionStream('gzip')) : data);
  const f = JSON.parse(json) as PoiWorldFile;
  if (f.type !== 'poiworld' || !f.world) throw new Error('POIYATU のワールドファイルではありません');
  if (versionCheck(f.formatVersion) === 'too_new') throw new Error('新しい版で作られたファイルです。アプリを更新してください');
  const chunks = new Map<string, Uint8Array>();
  for (const [k, v] of Object.entries(f.chunks)) chunks.set(k, fromB64(v));
  return { world: f.world, player: f.player, chunks };
}

export async function gzip(u: Uint8Array): Promise<Uint8Array> {
  return pipe(u, new CompressionStream('gzip'));
}
export async function gunzip(u: Uint8Array): Promise<Uint8Array> {
  return pipe(u, new DecompressionStream('gzip'));
}
