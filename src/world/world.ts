// 世界全体：チャンクの読み込み・ブロックの読み書き・狙う場所の計算（レイキャスト）
import { CHUNK, HEIGHT } from '../core/balance';
import { AIR, block, isPickable, isPlant, isSolid } from '../core/registry';
import { Chunk, chunkKey } from './chunk';
import { TerrainGenerator } from './terrain';
import { NetherGenerator } from './nether';
import { EndGenerator } from './end';
import { SpaceGenerator } from './space';
import { restampRifts } from './rifts';

/** 世界の種類（75 章）：地上・ネザー（あとで ジ・エンド） */
export type Dim = 'over' | 'nether' | 'end' | 'space';

export interface RayHit {
  x: number;
  y: number;
  z: number;
  /** 当たった面の外向き（置くときはこの向きの隣に置く） */
  nx: number;
  ny: number;
  nz: number;
  id: number;
  dist: number;
}

export class World {
  readonly chunks = new Map<string, Chunk>();
  readonly gen: TerrainGenerator;
  /** ブロックが変わったときに呼ぶ（描画の作り直し・効果などに使う） */
  onChange: ((x: number, y: number, z: number, oldId: number, newId: number) => void) | null = null;
  /** チャンクを新しく作ったときに呼ぶ（湧き水を流し始める） */
  onChunkLoaded: ((c: Chunk) => void) | null = null;
  /** 保存から読み込んだチャンク（"cx:cz" → ブロック） */
  saved = new Map<string, Uint8Array>();
  /** ブロックが変わった時に知らせる（レッドストーン。74 章） */
  onSet?: (x: number, y: number, z: number, old: number, id: number) => void;
  /** 保存してあったチャンクを読み込んだ時に知らせる */
  onLoadChunk?: (cx: number, cz: number, blocks: Uint16Array) => void;

  /** ネザーの作り方（ネザーの時だけ） */
  readonly nether: NetherGenerator | null = null;
  /** ジ・エンドの作り方（77 章） */
  readonly end: EndGenerator | null = null;
  readonly space: SpaceGenerator | null = null;
  constructor(readonly seed: string, readonly dim: Dim = 'over') {
    if (dim === 'nether') { this.nether = new NetherGenerator(seed); this.gen = this.nether as unknown as TerrainGenerator; }
    else if (dim === 'end') { this.end = new EndGenerator(seed); this.gen = this.end as unknown as TerrainGenerator; }
    else if (dim === 'space') { this.space = new SpaceGenerator(seed); this.gen = this.space as unknown as TerrainGenerator; }
    else this.gen = new TerrainGenerator(seed);
  }

  getChunk(cx: number, cz: number): Chunk | undefined {
    return this.chunks.get(chunkKey(cx, cz));
  }

  ensureChunk(cx: number, cz: number): Chunk {
    const k = chunkKey(cx, cz);
    let c = this.chunks.get(k);
    if (!c) {
      c = this.gen.generate(cx, cz);
      // 保存してあるチャンクは、作り直したあとで保存した中身に置きかえる（04 の 3章：変えたチャンクだけ保存）
      const saved = this.saved.get(cx + ':' + cz);
      if (saved) {
        // 古い保存（1バイト）と新しい保存（2バイト。74 章）の両方を読む
        if (saved.length === c.blocks.length) { c.blocks.set(saved); c.modified = true; }
        else if (saved.length === c.blocks.length * 2) { c.blocks.set(new Uint16Array(saved.slice().buffer)); c.modified = true; }
        if (this.dim === 'over') restampRifts(this.gen, c);
        else if (this.space && cx === 0 && cz === 0) this.space.restampHome(c);
        this.onLoadChunk?.(cx, cz, c.blocks);
      }
      this.chunks.set(k, c);
      // 隣のチャンクの境目の面を描き直す
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.getChunk(cx + dx, cz + dz);
        if (n) n.dirty = true;
      }
      this.onChunkLoaded?.(c);
    }
    return c;
  }

  get(x: number, y: number, z: number): number {
    if (y < 0 || y >= HEIGHT) return AIR;
    const cx = Math.floor(x / CHUNK);
    const cz = Math.floor(z / CHUNK);
    const c = this.getChunk(cx, cz);
    if (!c) return AIR;
    return c.get(x - cx * CHUNK, y, z - cz * CHUNK);
  }

  /** natural＝水の流れなど、自然に起きた変化（保存するワールドの変更として数えない） */
  set(x: number, y: number, z: number, id: number, natural = false): void {
    if (y < 0 || y >= HEIGHT) return;
    const cx = Math.floor(x / CHUNK);
    const cz = Math.floor(z / CHUNK);
    const c = this.getChunk(cx, cz);
    if (!c) return;
    const lx = x - cx * CHUNK;
    const lz = z - cz * CHUNK;
    const old = c.get(lx, y, lz);
    if (old === id) return;
    c.set(lx, y, lz, id);
    this.onSet?.(x, y, z, old, id);
    if (!natural) { c.modified = true; c.saveDirty = true; }
    c.dirty = true;
    // チャンクの端なら隣も作り直す（13 の 2.3）
    if (lx === 0) this.markDirty(cx - 1, cz);
    if (lx === CHUNK - 1) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1);
    if (lz === CHUNK - 1) this.markDirty(cx, cz + 1);
    // 光るブロックが増えた・減ったときは、光が届く隣のチャンクも作り直す（22 の 1章）
    const lo = block(old)?.light ?? 0, ln = block(id)?.light ?? 0;
    if (lo > 0 || ln > 0) {
      const r = Math.max(lo, ln);
      for (let dz = -1; dz <= 1; dz++)
        for (let dx = -1; dx <= 1; dx++) {
          if (dx < 0 && lx >= r) continue;
          if (dx > 0 && CHUNK - 1 - lx >= r) continue;
          if (dz < 0 && lz >= r) continue;
          if (dz > 0 && CHUNK - 1 - lz >= r) continue;
          this.markDirty(cx + dx, cz + dz);
        }
    }
    this.onChange?.(x, y, z, old, id);
  }

  private markDirty(cx: number, cz: number) {
    const c = this.getChunk(cx, cz);
    if (c) c.dirty = true;
  }

  /** その列でいちばん上の固いブロックの高さ */
  surfaceY(x: number, z: number): number {
    for (let y = HEIGHT - 1; y > 0; y--) if (isSolid(this.get(x, y, z))) return y;
    return 0;
  }

  /** 目から伸ばした線が最初に当たるブロックを探す（DDA 方式） */
  /** plants＝草や作物にも当てる（指で狙うとき。21 の 3章） */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, plants = false): RayHit | null {
    let x = Math.floor(ox);
    let y = Math.floor(oy);
    let z = Math.floor(oz);
    const stepX = dx > 0 ? 1 : -1;
    const stepY = dy > 0 ? 1 : -1;
    const stepZ = dz > 0 ? 1 : -1;
    const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
    const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity;
    const tDeltaZ = dz !== 0 ? Math.abs(1 / dz) : Infinity;
    let tMaxX = dx !== 0 ? (dx > 0 ? x + 1 - ox : ox - x) * tDeltaX : Infinity;
    let tMaxY = dy !== 0 ? (dy > 0 ? y + 1 - oy : oy - y) * tDeltaY : Infinity;
    let tMaxZ = dz !== 0 ? (dz > 0 ? z + 1 - oz : oz - z) * tDeltaZ : Infinity;
    let nx = 0, ny = 0, nz = 0;
    let t = 0;
    while (t <= maxDist) {
      const id = this.get(x, y, z);
      if (id !== AIR && (isSolid(id) || (plants && isPickable(id)))) return { x, y, z, nx, ny, nz, id, dist: t };
      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        x += stepX; t = tMaxX; tMaxX += tDeltaX; nx = -stepX; ny = 0; nz = 0;
      } else if (tMaxY < tMaxZ) {
        y += stepY; t = tMaxY; tMaxY += tDeltaY; nx = 0; ny = -stepY; nz = 0;
      } else {
        z += stepZ; t = tMaxZ; tMaxZ += tDeltaZ; nx = 0; ny = 0; nz = -stepZ;
      }
    }
    return null;
  }
}
