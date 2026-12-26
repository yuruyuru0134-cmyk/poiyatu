// ネザー（75 章）。高さ 0〜127 の「別の世界」。上と下は岩盤、中はネザーラックのほら穴、高さ31より下は溶岩の海
// 本家の形に合わせた（R-173）：光る石は天井からぶら下がる、ソウルサンドと砂利は溶岩の海のそば、石英・金・古代の残骸
import { createNoise2D, createNoise3D } from 'simplex-noise';
import { makeRng, rngFor, randInt, type Rand } from '../core/rng';
import { B, CHUNK, HEIGHT } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { Chunk } from './chunk';

const N = B.nether;
const ID = {
  bedrock: blockId('bedrock'), rack: blockId('netherrack'), lava: blockId('lava'), soul: blockId('soul_sand'), gravel: blockId('gravel'),
  glow: blockId('glowstone'), quartz: blockId('nether_quartz_ore'), gold: blockId('nether_gold_ore'), debris: blockId('ancient_debris'),
  bricks: blockId('nether_bricks'), fence: blockId('nether_brick_fence'), wart: blockId('nether_wart_3'), chest: blockId('chest'),
};

export interface Fortress { x: number; y: number; z: number }

export class NetherGenerator {
  private cave: ReturnType<typeof createNoise3D>;
  private patch: ReturnType<typeof createNoise2D>;
  constructor(readonly seed: string) {
    this.cave = createNoise3D(makeRng(seed + ':nether'));
    this.patch = createNoise2D(makeRng(seed + ':nether:patch'));
  }
  /** 地上の世界と同じ形の問いに答える（遺跡などは無い） */
  heightAt(): number { return N.lavaSea; }
  biomeAt(): string { return 'nether'; }
  spawnChunk(): [number, number] { return [0, 0]; }

  /** そのマスが ネザーラックか（ほら穴の形） */
  solidAt(x: number, y: number, z: number): boolean {
    if (y <= 4 || y >= HEIGHT - 5) return true;
    const n = this.cave(x / 40, y / 22, z / 40) * 0.65 + this.cave(x / 14 + 50, y / 10, z / 14) * 0.35;
    // 床と天井の近くほど 固い
    const edge = Math.max(0, (14 - y) / 14) + Math.max(0, (y - (HEIGHT - 22)) / 18);
    return n + edge * 1.2 > N.caveOpen;
  }

  generate(cx: number, cz: number): Chunk {
    const c = new Chunk(cx, cz);
    const r = rngFor(this.seed, 'nether', cx, cz);
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        const p = this.patch(wx / 30, wz / 30);
        for (let y = 0; y < HEIGHT; y++) {
          let id = AIR;
          if (y === 0 || y === HEIGHT - 1 || (y <= 3 && r() < 0.5 - y * 0.12) || (y >= HEIGHT - 4 && r() < 0.5 - (HEIGHT - 1 - y) * 0.12)) id = ID.bedrock;
          else if (this.solidAt(wx, y, wz)) id = ID.rack;
          else if (y <= N.lavaSea) id = ID.lava;
          c.set(lx, y, lz, id);
        }
        // 溶岩の海のそばの床：ソウルサンドか砂利
        for (let y = N.lavaSea - 2; y <= N.lavaSea + 5; y++) {
          if (c.get(lx, y, lz) === ID.rack && c.get(lx, y + 1, lz) === AIR) {
            if (p > 0.35) c.set(lx, y, lz, ID.soul); else if (p < -0.45) c.set(lx, y, lz, ID.gravel);
          }
        }
      }
    // 光る石：天井からぶら下がる かたまり
    for (let i = 0; i < N.glowClusters; i++) {
      if (r() > 0.5) continue;
      const lx = randInt(r, 1, CHUNK - 2), lz = randInt(r, 1, CHUNK - 2);
      let y = HEIGHT - 6;
      while (y > 40 && c.get(lx, y, lz) !== AIR) y--;
      if (y <= 40 || c.get(lx, y + 1, lz) === AIR) continue;
      this.blob(c, r, lx, y, lz, ID.glow, 18, -1);
    }
    // 鉱石（本家と同じくらいの数）
    this.veins(c, r, ID.quartz, N.quartz.count, N.quartz.minY, N.quartz.maxY, 3, 9);
    this.veins(c, r, ID.gold, N.gold.count, N.gold.minY, N.gold.maxY, 2, 6);
    for (let i = 0; i < N.debris.count; i++) {
      const lx = randInt(r, 0, CHUNK - 1), lz = randInt(r, 0, CHUNK - 1), y = randInt(r, N.debris.minY, N.debris.maxY);
      if (c.get(lx, y, lz) === ID.rack) c.set(lx, y, lz, ID.debris);
    }
    this.stampFortress(c);
    this.stampBastion(c);
    return c;
  }

  private blob(c: Chunk, r: Rand, x: number, y: number, z: number, id: number, n: number, dy: number) {
    for (let k = 0; k < n; k++) {
      if (x >= 0 && x < CHUNK && z >= 0 && z < CHUNK && y > 1 && y < HEIGHT - 1 && c.get(x, y, z) === AIR) c.set(x, y, z, id);
      x = Math.min(CHUNK - 1, Math.max(0, x + randInt(r, -1, 1))); z = Math.min(CHUNK - 1, Math.max(0, z + randInt(r, -1, 1))); y += r() < 0.6 ? dy : 0;
    }
  }

  private veins(c: Chunk, r: Rand, id: number, count: number, minY: number, maxY: number, a: number, b: number) {
    for (let i = 0; i < count; i++) {
      let x = randInt(r, 0, CHUNK - 1), y = randInt(r, minY, maxY), z = randInt(r, 0, CHUNK - 1);
      const size = randInt(r, a, b);
      for (let k = 0; k < size; k++) {
        if (c.get(x, y, z) === ID.rack) c.set(x, y, z, id);
        x = Math.min(CHUNK - 1, Math.max(0, x + randInt(r, -1, 1))); y = Math.min(maxY, Math.max(minY, y + randInt(r, -1, 1))); z = Math.min(CHUNK - 1, Math.max(0, z + randInt(r, -1, 1)));
      }
    }
  }

  /** ネザーの砦：区画ごとに1つまで。十字の橋（はば5）と まん中の部屋（ネザーウォートと宝箱） */
  fortressIn(rx: number, rz: number): Fortress | null {
    const F = N.fortress;
    const r = rngFor(this.seed, 'fortress', rx, rz);
    if (r() >= F.chance) return null;
    return { x: rx * F.region + F.margin + Math.floor(r() * (F.region - 2 * F.margin)), y: F.y, z: rz * F.region + F.margin + Math.floor(r() * (F.region - 2 * F.margin)) };
  }
  fortressNear(x: number, z: number): Fortress | null {
    const F = N.fortress, rx = Math.floor(x / F.region), rz = Math.floor(z / F.region);
    let best: Fortress | null = null, bd = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const f = this.fortressIn(rx + a, rz + b); if (f) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } } }
    return best;
  }
  /** その場所が砦の中か（橋と部屋の上） */
  inFortress(x: number, y: number, z: number): boolean {
    const f = this.fortressNear(x, z);
    if (!f) return false;
    const dx = x - f.x, dz = z - f.z, L = N.fortress.arm;
    const onArm = (Math.abs(dz) <= 2 && Math.abs(dx) <= L) || (Math.abs(dx) <= 2 && Math.abs(dz) <= L);
    return onArm && y >= f.y && y <= f.y + 6;
  }
  private stampFortress(c: Chunk) {
    const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK, L = N.fortress.arm;
    const f = this.fortressNear(x0 + 8, z0 + 8);
    if (!f) return;
    for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
      const dx = x0 + lx - f.x, dz = z0 + lz - f.z;
      const armX = Math.abs(dz) <= 2 && Math.abs(dx) <= L, armZ = Math.abs(dx) <= 2 && Math.abs(dz) <= L;
      const room = Math.abs(dx) <= 6 && Math.abs(dz) <= 6;
      if (!armX && !armZ && !room) continue;
      const Y = f.y;
      // 橋：床、手すり、柱（下の溶岩まで）
      c.set(lx, Y, lz, ID.bricks);
      for (let y = Y + 1; y <= Y + 5; y++) c.set(lx, y, lz, AIR);
      const edge = room ? Math.abs(dx) === 6 || Math.abs(dz) === 6 : armX ? Math.abs(dz) === 2 : Math.abs(dx) === 2;
      if (edge) { c.set(lx, Y + 1, lz, room && (dx === 0 || dz === 0) ? AIR : ID.fence); if (room) { for (let y = Y + 1; y <= Y + 4; y++) c.set(lx, y, lz, (dx === 0 || dz === 0) && y <= Y + 2 ? AIR : ID.bricks); } }
      if (room) c.set(lx, Y + 5, lz, ID.bricks);
      if ((Math.abs(dx) % 8 === 0 && Math.abs(dz) <= 2 && armX && Math.abs(dz) === 2) || (Math.abs(dz) % 8 === 0 && armZ && Math.abs(dx) === 2)) for (let y = Y - 1; y > 4 && c.get(lx, y, lz) !== ID.bricks; y--) c.set(lx, y, lz, ID.bricks);
      // 部屋の中：ソウルサンドとネザーウォート、宝箱
      if (room && Math.abs(dx) <= 4 && Math.abs(dz) <= 4 && Math.abs(dx) >= 2 && Math.abs(dz) >= 2 && (dx + dz) % 2 === 0) { c.set(lx, Y, lz, ID.soul); c.set(lx, Y + 1, lz, ID.wart); }
      if (dx === 0 && dz === 3) c.set(lx, Y + 1, lz, ID.chest);
    }
  }
  /** ブタの砦（90 章）：ブラックストーンの とりで。まん中に金ブロック、宝箱、イノシシ兵とキバイノシシ */
  bastionIn(rx: number, rz: number): Fortress | null {
    const F = N.bastion;
    const r = rngFor(this.seed, 'bastion', rx, rz);
    if (r() >= F.chance) return null;
    const b = { x: rx * F.region + F.margin + Math.floor(r() * (F.region - 2 * F.margin)), y: F.y, z: rz * F.region + F.margin + Math.floor(r() * (F.region - 2 * F.margin)) };
    const f = this.fortressNear(b.x, b.z);
    if (f && Math.hypot(f.x - b.x, f.z - b.z) < 80) return null; // 砦と重ならない
    return b;
  }
  bastionNear(x: number, z: number): Fortress | null {
    const F = N.bastion, rx = Math.floor(x / F.region), rz = Math.floor(z / F.region);
    let best: Fortress | null = null, bd = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const f = this.bastionIn(rx + a, rz + b); if (f) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } } }
    return best;
  }
  inBastion(x: number, y: number, z: number): boolean {
    const f = this.bastionNear(x, z);
    return !!f && Math.abs(x - f.x) <= 10 && Math.abs(z - f.z) <= 10 && y >= f.y && y <= f.y + 16;
  }
  private stampBastion(c: Chunk) {
    const x0 = c.cx * CHUNK, z0 = c.cz * CHUNK;
    const f = this.bastionNear(x0 + 8, z0 + 8);
    if (!f) return;
    const bs = blockId('blackstone'), pb = blockId('polished_blackstone_bricks'), gb = blockId('gilded_blackstone'), gold = blockId('gold_block'), lan = blockId('lantern');
    for (let lz = 0; lz < CHUNK; lz++) for (let lx = 0; lx < CHUNK; lx++) {
      const dx = x0 + lx - f.x, dz = z0 + lz - f.z, ax = Math.abs(dx), az = Math.abs(dz), m = Math.max(ax, az);
      if (m > 10) continue;
      const Y = f.y;
      // 土台の柱：下の溶岩まで
      if (m >= 9) for (let y = Y - 1; y > 4 && c.get(lx, y, lz) !== bs; y--) c.set(lx, y, lz, bs);
      for (let h = 0; h <= 16; h++) {
        const y = Y + h;
        let id = AIR;
        if (h === 0 || h === 6 || h === 12) id = m <= 10 ? ((dx * 7 + dz * 3 + h) % 11 === 0 ? gb : pb) : AIR;
        if (m === 10 && h > 0) id = (h % 6 === 3 && (ax < 2 || az < 2)) ? AIR : (h > 12 && (dx + dz) % 2) ? AIR : (dx * 5 + h * 3 + dz) % 13 === 0 ? gb : bs;
        if (h > 0 && h < 6 && ax <= 1 && az <= 1) id = gold; // 宝の山
        if ((h === 6 || h === 12) && m === 0) id = AIR; // 上へ行く穴
        if (h > 12 && m < 10) id = AIR;
        c.set(lx, y, lz, id);
      }
      // 入口（北と南）
      if (az === 10 && ax <= 1) for (let h = 1; h <= 3; h++) c.set(lx, Y + h, lz, AIR);
      if ((ax === 6 && az === 6)) { c.set(lx, Y + 1, lz, blockId('chest')); c.set(lx, Y + 7, lz, blockId('chest')); }
      if ((ax === 8 && az === 0) || (az === 8 && ax === 0)) { c.set(lx, Y + 5, lz, lan); c.set(lx, Y + 11, lz, lan); }
      // はしご（まん中の穴の東）
      if (dx === 1 && dz === 0) for (let h = 1; h <= 12; h++) c.set(lx, Y + h, lz, blockId('ladder_w'));
    }
  }
}
