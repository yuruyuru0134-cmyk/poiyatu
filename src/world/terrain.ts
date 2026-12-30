// 地形生成（09 地形生成仕様書）。同じシードなら必ず同じ地形になる
import { fujiHeight, japanBiome, japanHeight, japanInfluence } from './japan';
import { createNoise2D, createNoise3D } from 'simplex-noise';
import { makeRng, rngFor, randInt, type Rand } from '../core/rng';
import { B, CHUNK, HEIGHT, SEA } from '../core/balance';
import { blockId, AIR } from '../core/registry';
import { Chunk } from './chunk';
import { placeStructure } from './structures';
import { stampCities, stampMines, stampRuins, stampSeaSky } from './sites';
import { stampStructures } from './villages';
import { stampStronghold } from './stronghold';
import { stampRifts } from './rifts';

const ID = {
  grass: blockId('grass'),
  dirt: blockId('dirt'),
  stone: blockId('stone'),
  magma: blockId('magma_block'),
  lava: blockId('lava'),
  clay: blockId('clay'),
  birchLog: blockId('birch_log'),
  birchLeaves: blockId('birch_leaves'),
  spruceLog: blockId('spruce_log'),
  spruceLeaves: blockId('spruce_leaves'),
  snowyGrass: blockId('snowy_grass'),
  ice: blockId('ice'),
  cactus: blockId('cactus'),
  sandstone: blockId('sandstone'),
  lily: blockId('lily_pad'),
  cane: blockId('sugar_cane'),
  tallGrass: blockId('tall_grass'),
  copper: blockId('copper_ore'),
  gold: blockId('gold_ore'),
  crystal: blockId('crystal_ore'),
  granite: blockId('red_granite'),
  tuff: blockId('gray_tuff'),
  rawIron: blockId('raw_iron_block'),
  rawCopper: blockId('raw_copper_block'),
  sand: blockId('sand'),
  gravel: blockId('gravel'),
  water: blockId('water'),
  bedrock: blockId('bedrock'),
  log: blockId('log'),
  leaves: blockId('leaves'),
  coal: blockId('coal_ore'),
  iron: blockId('iron_ore'),
  tin: blockId('tin_ore'),
  zinc: blockId('zinc_ore'),
  quartz: blockId('quartz_ore'),
  diamond: blockId('diamond_ore'),
  mithril: blockId('mithril_ore'),
  kureria: blockId('kureria_ore'),
  orichalcum: blockId('orichalcum_ore'),
  hihiirokane: blockId('hihiirokane_ore'),
};

export type Biome = 'plains' | 'forest' | 'beach' | 'ocean' | 'mountain' | 'birch_forest' | 'taiga' | 'snowy' | 'desert' | 'swamp';

/** 小数を決まった桁で丸めて、端末による計算の差を消す（09 の 1章） */
function q(v: number): number {
  return Math.round(v * 1e6) / 1e6;
}

export class TerrainGenerator {
  private hNoise: (x: number, y: number) => number;
  private mNoise: (x: number, y: number) => number;
  private tNoise: (x: number, y: number) => number;
  private wNoise: (x: number, y: number) => number;
  private cave: (x: number, y: number, z: number) => number;
  private cave2: (x: number, y: number, z: number) => number;
  private rNoise: (x: number, y: number) => number;

  constructor(readonly seed: string) {
    this.hNoise = createNoise2D(makeRng(seed + ':height'));
    this.mNoise = createNoise2D(makeRng(seed + ':mountain'));
    this.tNoise = createNoise2D(makeRng(seed + ':temp'));
    this.wNoise = createNoise2D(makeRng(seed + ':wet'));
    this.cave = createNoise3D(makeRng(seed + ':cave'));
    this.cave2 = createNoise3D(makeRng(seed + ':cave2'));
    this.rNoise = createNoise2D(makeRng(seed + ':river'));
  }

  /** 地面の高さ（周波数違いのノイズを重ねる＝オクターブ） */
  heightAt(x: number, z: number): number {
    let n = 0;
    let amp = 1;
    let freq = 1 / 160;
    let norm = 0;
    for (let o = 0; o < 4; o++) {
      n += this.hNoise(x * freq, z * freq) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    n = q(n / norm); // -1〜1
    const m = q(Math.max(0, this.mNoise(x / 300, z / 300))); // 山の強さ 0〜1
    const base = SEA + 4 + n * 14;
    const mountain = m * m * 46;
    let h = base + mountain;
    // 川（15 の 5章）：ノイズが 0 に近い細い帯を、海面より下まで掘り下げる
    const R = B.water.river;
    const a = Math.abs(q(this.rNoise(x / R.scale, z / R.scale)));
    const cut = Math.max(0, 1 - m / R.mountainCut); // 山では川を作らない
    if (a < R.bank && cut > 0) {
      const target = a < R.water
        ? SEA - 1 - (1 - a / R.water) * (R.depth - 1) // 中心ほど深い
        : SEA + 1 + ((a - R.water) / (R.bank - R.water)) * (h - (SEA + 1)); // 岸はなだらかに
      if (h > target) h += (target - h) * cut;
    }
    // 日本列島（96 章）：まわりの海と 島に なめらかに かえる
    const jw = japanInfluence(x, z);
    if (jw > 0) h += (japanHeight(x, z, n, m) - h) * jw;
    // ふつうは 空に 20マス あける。富士山（104 章）だけ 上まで
    const top = jw > 0 && fujiHeight(x, z) > 0 ? HEIGHT - 4 : HEIGHT - 20;
    return Math.max(2, Math.min(top, Math.floor(h)));
  }

  /** 川の水の見た目の流れの向き（42 の 3章）。川の帯（ノイズが 0 に近い所）の中なら、帯にそった向き。
   *  川の水は水源なので本当には流れない（本家と同じ）。見た目だけに使う */
  riverFlow(x: number, z: number): [number, number] | null {
    const R = B.water.river;
    const s = R.scale;
    const v = this.rNoise(x / s, z / s);
    if (Math.abs(q(v)) >= R.bank) return null;
    const e = 0.5;
    const gx = this.rNoise((x + e) / s, z / s) - this.rNoise((x - e) / s, z / s);
    const gz = this.rNoise(x / s, (z + e) / s) - this.rNoise(x / s, (z - e) / s);
    const len = Math.hypot(gx, gz);
    if (len < 1e-9) return null;
    // 帯（等高線）にそった向き＝こう配に直角。どちら向きかはノイズの形で決まる（場所ごとにそろう）
    return [-gz / len, gx / len];
  }

  biomeAt(x: number, z: number, h: number): Biome {
    if (japanInfluence(x, z) > 0.5) { const jb = japanBiome(x, z, h, q(this.wNoise(x / 350, z / 350))); if (jb) return jb as Biome; } // 日本列島（96 章）
    if (h < SEA - 1) return 'ocean';
    if (h <= SEA + 1) return 'beach';
    if (h > SEA + 26) return 'mountain';
    const temp = q(this.tNoise(x / 400, z / 400));
    const wet = q(this.wNoise(x / 350, z / 350));
    // 寒い所から：雪原 → トウヒの森、暑くて かわいた所は砂漠（62 章。本家の気温と しめり気の考え方）
    if (temp < -0.45) return 'snowy';
    if (temp < -0.2) return 'taiga';
    if (temp > 0.4 && wet < 0) return 'desert';
    // 沼（63 章）：とても しめっていて、海に近い低い土地
    if (wet > B.swamp.wet && h <= SEA + B.swamp.maxAboveSea) return 'swamp';
    if (wet > 0.1) return temp > 0.2 ? 'birch_forest' : 'forest';
    return 'plains';
  }

  private spawn: [number, number] | null = null;
  /** スポーンの小屋を置くチャンク：原点から近い順に、川・海・砂浜にかからず平らな所（09 の 5章） */
  spawnChunk(): [number, number] {
    if (this.spawn) return this.spawn;
    const list: [number, number][] = [];
    for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) list.push([dx, dz]);
    list.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    this.spawn = [0, 0];
    for (const [cx, cz] of list) {
      let min = 999, max = -1, ok = true;
      // 小屋（x 4〜10, z 4〜10）と、その前のスポーン地点（z 1〜3）が乾いた土地であること
      for (let x = 3; x < 12 && ok; x++)
        for (let z = 1; z < 12 && ok; z++) {
          const wx = cx * CHUNK + x, wz = cz * CHUNK + z;
          const h = this.heightAt(wx, wz);
          const b = this.biomeAt(wx, wz, h);
          if (b === 'ocean' || b === 'beach') ok = false;
          if (x >= 4 && x < 11 && z >= 4) { min = Math.min(min, h); max = Math.max(max, h); }
        }
      if (ok && max - min <= 5) { this.spawn = [cx, cz]; break; }
    }
    return this.spawn;
  }

  generate(cx: number, cz: number): Chunk {
    const c = new Chunk(cx, cz);
    const heights = new Int16Array(CHUNK * CHUNK);
    const biomes: Biome[] = new Array(CHUNK * CHUNK);

    // 1〜4：高さ・バイオーム・地層・水
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx;
        const wz = cz * CHUNK + lz;
        const h = this.heightAt(wx, wz);
        const biome = this.biomeAt(wx, wz, h);
        heights[lz * CHUNK + lx] = h;
        biomes[lz * CHUNK + lx] = biome;
        for (let y = 0; y <= Math.max(h, SEA); y++) {
          let id = AIR;
          if (y === 0) id = ID.bedrock;
          else if (y <= h - 4) id = ID.stone;
          else if (y < h) id = biome === 'beach' || biome === 'ocean' ? ID.sand : biome === 'desert' ? (y >= h - 3 ? ID.sand : ID.sandstone) : ID.dirt;
          else if (y === h) {
            // 海の底：ところどころ砂利、まとまった所に粘土（57 章。本家も水の底に粘土の かたまり）
            if (biome === 'ocean') id = q(this.cave2(wx / 9 + 700, 3, wz / 9)) > 0.62 ? ID.clay : (wx * 7 + wz * 13) % 5 === 0 ? ID.gravel : ID.sand;
            else if (biome === 'beach' || biome === 'desert') id = ID.sand;
            else if (biome === 'mountain' && h > SEA + 34) id = h > SEA + 44 ? ID.snowyGrass : ID.stone; // 高い山の上は雪
            else if (biome === 'snowy') id = ID.snowyGrass;
            else id = ID.grass;
          } else if (y <= SEA) id = y === SEA && biome === 'snowy' ? ID.ice : ID.water; // 雪原の水面は こおる
          c.set(lx, y, lz, id);
        }
        // 沼の水たまり（63 章）：底は粘土、水面は海と同じ高さ、ところどころスイレンの葉（本家の沼と同じ考え）
        if (biome === 'swamp' && q(this.cave(wx / 14 + 300, 7, wz / 14)) > B.swamp.pondNoise) {
          for (let y = SEA - 1; y <= h; y++) c.set(lx, y, lz, y === SEA - 1 ? ID.clay : y === SEA ? ID.water : AIR);
          if (((wx * 31 + wz * 17) >>> 0) % 100 < B.swamp.lilyChance * 100) c.set(lx, SEA + 1, lz, ID.lily);
          heights[lz * CHUNK + lx] = SEA - 1;
        }
      }
    }

    // 5：洞窟（3D ノイズ2枚が両方 0 に近い所＝細長いトンネル）
    for (let lz = 0; lz < CHUNK; lz++) {
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx;
        const wz = cz * CHUNK + lz;
        const h = heights[lz * CHUNK + lx];
        const top = Math.min(h - 1, h <= SEA + 1 ? h - 6 : h - 1);
        for (let y = 4; y <= top; y++) {
          const a = q(this.cave(wx / 40, y / 28, wz / 40));
          const b = q(this.cave2(wx / 40, y / 28, wz / 40));
          if (a * a + b * b < 0.012) c.set(lx, y, lz, AIR);
        }
      }
    }

    // 5.4：地下の溶岩だまり（51 の 5章）。深い洞窟（y ≦ lava.levelY）の空きは溶岩で満たす（本家の旧地形と同じ）
    const LV = B.lava.levelY;
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++)
        for (let y = 1; y <= LV; y++) if (c.get(lx, y, lz) === AIR) c.set(lx, y, lz, ID.lava);

    // 5.5：マグマブロック（17 の 5章）。地下の深い洞窟の床に、ところどころ固まりで
    const MG = B.magma;
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++)
        for (let y = MG.minY; y <= MG.maxY; y++) {
          if (c.get(lx, y, lz) !== ID.stone || c.get(lx, y + 1, lz) !== AIR) continue;
          const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
          if (q(this.cave2(wx / 7 + 100, y / 7, wz / 7)) > MG.noise) c.set(lx, y, lz, ID.magma);
        }

    // 6：鉱石
    // 数と高さは balance.json の ores（18 の 1章）。深いほどめずらしい鉱石
    const r = rngFor(this.seed, 'ore', cx, cz);
    const O = B.ores;
    for (const [key, id] of [['coal', ID.coal], ['iron', ID.iron], ['copper', ID.copper], ['gold', ID.gold], ['crystal', ID.crystal]] as const) {
      const o = O[key];
      this.veins(c, r, id, o.count, o.minY, o.maxY, o.size[0], o.size[1]);
    }
    // レッドストーン鉱石（74 章）：今までの鉱石の場所が変わらないように、別の乱数
    { const rr0 = rngFor(this.seed, 'redstone', cx, cz), o = O.redstone; this.veins(c, rr0, blockId('redstone_ore'), o.count, o.minY, o.maxY, o.size[0], o.size[1]); }
    // 大きな鉱脈（18 の 2章）：細長くうねる帯。上の層は銅＋赤みかげ石、下の層は鉄＋灰凝石
    const V = O.veins;
    const vr = rngFor(this.seed, 'vein', cx, cz);
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        for (let y = V.iron.minY; y <= V.copper.maxY; y++) {
          const isCopper = y >= V.copper.minY;
          if (!isCopper && y > V.iron.maxY) continue;
          if (c.get(lx, y, lz) !== ID.stone) continue;
          const band = q(this.cave(wx / V.scale + 300, y / V.scale, wz / V.scale));
          if (Math.abs(band) > V.width) continue;
          if (q(this.cave2(wx / 60 + 500, y / 60, wz / 60)) < V.gate) continue; // 鉱脈があるのは一部の場所だけ
          const k = vr();
          c.set(lx, y, lz, k < V.rawChance ? (isCopper ? ID.rawCopper : ID.rawIron) : k < V.oreChance ? (isCopper ? ID.copper : ID.iron) : isCopper ? ID.granite : ID.tuff);
        }
      }

    // 6.4：エメラルド（72 章）：山の地形だけ、1つずつ
    const er = rngFor(this.seed, 'emerald', cx, cz);
    for (let i = 0; i < B.ores.emerald.tries; i++) {
      const lx = randInt(er, 0, CHUNK - 1), lz = randInt(er, 0, CHUNK - 1), y = randInt(er, B.ores.emerald.minY, B.ores.emerald.maxY);
      if (biomes[lz * CHUNK + lx] === 'mountain' && c.get(lx, y, lz) === ID.stone) c.set(lx, y, lz, blockId('emerald_ore'));
    }
    // 6.5：新しい鉱石（32 の 2章）。今までの鉱石の場所が変わらないように、別の乱数を使う
    const r2 = rngFor(this.seed, 'ore2', cx, cz);
    for (const [key, id] of [['tin', ID.tin], ['zinc', ID.zinc], ['quartz', ID.quartz], ['diamond', ID.diamond], ['mithril', ID.mithril]] as const) {
      const o = O[key] as { count: number; minY: number; maxY: number; size: number[]; chance?: number };
      if (o.chance !== undefined && r2() >= o.chance) continue;
      this.veins(c, r2, id, o.count, o.minY, o.maxY, o.size[0], o.size[1]);
    }
    // クレリア：深い洞窟の壁／オリハルコン：海の底の砂の下／ヒヒイロカネ：マグマのとなり
    const rr = rngFor(this.seed, 'rare', cx, cz);
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++) {
        for (let y = O.kureria.minY; y <= O.kureria.maxY; y++) {
          const id = c.get(lx, y, lz);
          if (id !== ID.stone) continue;
          const air = c.get(lx, y + 1, lz) === AIR || c.get(lx, y - 1, lz) === AIR || (lx > 0 && c.get(lx - 1, y, lz) === AIR) || (lx < CHUNK - 1 && c.get(lx + 1, y, lz) === AIR) || (lz > 0 && c.get(lx, y, lz - 1) === AIR) || (lz < CHUNK - 1 && c.get(lx, y, lz + 1) === AIR);
          const hot = c.get(lx, y + 1, lz) === ID.magma || c.get(lx, y - 1, lz) === ID.magma || (lx > 0 && c.get(lx - 1, y, lz) === ID.magma) || (lx < CHUNK - 1 && c.get(lx + 1, y, lz) === ID.magma) || (lz > 0 && c.get(lx, y, lz - 1) === ID.magma) || (lz < CHUNK - 1 && c.get(lx, y, lz + 1) === ID.magma);
          if (hot && rr() < O.hihiirokane.chance) c.set(lx, y, lz, ID.hihiirokane);
          else if (air && rr() < O.kureria.chance) c.set(lx, y, lz, ID.kureria);
        }
        if (biomes[lz * CHUNK + lx] === 'ocean' && rr() < O.orichalcum.chance) {
          const y = heights[lz * CHUNK + lx] - O.orichalcum.depth;
          if (y > 1) c.set(lx, y, lz, ID.orichalcum);
        }
      }

    // 6.7：自然の地下（87 章）。今までの物の場所が変わらないように、別の乱数を使う
    this.underground(c, cx, cz);

    // 6.8：古代の坑道（33 章）
    stampMines(this, c);

    // 6.9：地底都市（31 の 3章）。洞窟・鉱石より後に書き、岩盤の殻に穴が空かないようにする
    stampCities(this, c);

    // 7：木（チャンクの端から2マス内側だけに置き、隣のチャンクにはみ出さない）
    const tr = rngFor(this.seed, 'tree', cx, cz);
    const tries = 10;
    for (let i = 0; i < tries; i++) {
      const lx = randInt(tr, 2, CHUNK - 3);
      const lz = randInt(tr, 2, CHUNK - 3);
      const roll = tr();
      const biome = biomes[lz * CHUNK + lx];
      const chance = biome === 'swamp' ? 0.2 : biome === 'forest' || biome === 'birch_forest' ? 0.55 : biome === 'taiga' ? 0.5 : biome === 'plains' ? 0.06 : biome === 'mountain' ? 0.08 : biome === 'snowy' ? 0.05 : biome === 'desert' ? 0.12 : 0;
      if (roll < chance) {
        const h = heights[lz * CHUNK + lx];
        const ground = c.get(lx, h, lz);
        // 木の種類（62 章）：シラカバの森はシラカバ、森はオークとシラカバ、寒い所はトウヒ。砂漠はサボテン
        if (biome === 'desert') { if (ground === ID.sand) this.cactus(c, lx, h + 1, lz, tr); }
        else if (ground === ID.grass || ground === ID.snowyGrass) {
          if (biome === 'taiga' || biome === 'snowy') this.spruce(c, lx, h + 1, lz, tr);
          else if (biome === 'birch_forest' || (biome === 'forest' && tr() < 0.2)) this.tree(c, lx, h + 1, lz, tr, ID.birchLog, ID.birchLeaves, 5);
          else this.tree(c, lx, h + 1, lz, tr);
        }
      }
    }

    // 7.2：87 章の木と植物（サクラ・マングローブ・竹・カボチャ・スイカ・ホタルの茂み・落ち葉・粉雪・海の中）
    this.nature(c, cx, cz, heights, biomes);

    // 7.5：草（21 の 3章）。壊すとたまに小麦の種が出る
    const gr = rngFor(this.seed, 'grass', cx, cz);
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const h = heights[lz * CHUNK + lx];
        if (gr() < B.farm.tallGrassChance && c.get(lx, h, lz) === ID.grass && c.get(lx, h + 1, lz) === AIR) c.set(lx, h + 1, lz, ID.tallGrass);
        // 花（60 章）：草地と森に、まれに。種類は場所で決まる
        else if (gr() < B.flowers.chance && c.get(lx, h, lz) === ID.grass && c.get(lx, h + 1, lz) === AIR) {
          const bio = this.biomeAt(cx * CHUNK + lx, cz * CHUNK + lz, h);
          const list = bio === 'forest' ? B.flowers.forest : bio === 'plains' ? B.flowers.plains : null;
          if (list) c.set(lx, h + 1, lz, blockId(list[Math.floor(gr() * list.length)]));
        }
      }

    // 7.6：サトウキビ（65 章）：水のとなりの 砂・草の上に 1〜3マス（本家と同じ場所）
    const cr = rngFor(this.seed, 'cane', cx, cz);
    for (let lz = 1; lz < CHUNK - 1; lz++)
      for (let lx = 1; lx < CHUNK - 1; lx++) {
        const h = heights[lz * CHUNK + lx];
        if (h !== SEA + 1 && h !== SEA) continue;
        const g = c.get(lx, h, lz);
        if ((g !== ID.sand && g !== ID.grass) || c.get(lx, h + 1, lz) !== AIR) continue;
        const wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => c.get(lx + dx, h, lz + dz) === ID.water);
        if (!wet || cr() > B.cake.caneChance) continue;
        const n = randInt(cr, 1, B.cake.caneMax);
        for (let i = 1; i <= n; i++) c.set(lx, h + i, lz, ID.cane);
      }

    // 7.8：地上の遺跡（31 の 2章）。木や草のあとに書き、広場の上を空ける
    stampRuins(this, c);
    // 7.9：沈んだ神殿・天空の都（34 章）
    stampSeaSky(this, c);
    // 7.95：村・砂漠のピラミッド・見張りの塔・沼の小屋（72 章）
    stampStructures(this, c);
    // 7.96：要塞（77 章）
    stampStronghold(this, c);
    // 7.97：地面の 時空の裂け目（84 章）
    stampRifts(this, c);

    // 8：建物（13 の 6章）
    const sp = this.spawnChunk();
    const hut = placeStructure(c, this.seed, heights, biomes, cx === sp[0] && cz === sp[1]);

    // 9：湧き水（建物のあとに置く。建物の場所には置かない）（15 の 6章）。崖の側面の中に水源を置くと、横から流れ出して滝になる
    const S = B.water.spring;
    const sr = rngFor(this.seed, 'spring', cx, cz);
    // 置ける所（崖の上の端で、横が空いている所）をチャンクの中から全部探し、その中から選ぶ
    const cand: [number, number, number, number][] = [];
    for (let lz = 1; lz < CHUNK - 1; lz++)
      for (let lx = 1; lx < CHUNK - 1; lx++) {
        if (hut && lx >= 2 && lx <= 12 && lz >= 2 && lz <= 12) continue;
        const h = heights[lz * CHUNK + lx];
        const y = h - 1;
        if (y < SEA + S.minAboveSea) continue;
        // 富士山（104 章）は 水が しみこむ 山なので 湧き水を 置かない（置くと 急な 斜面が 滝だらけに なった）
        if (fujiHeight(cx * CHUNK + lx, cz * CHUNK + lz) > 0) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (h - heights[(lz + dz) * CHUNK + lx + dx] < S.minCliff) continue;
          if (c.get(lx + dx, y, lz + dz) !== AIR || c.get(lx, y, lz) === AIR || c.get(lx, y + 1, lz) === AIR) continue;
          cand.push([lx, y, lz, 0]);
          break;
        }
      }
    for (let i = 0; i < S.tries && cand.length; i++) {
      if (sr() >= S.chance) continue;
      const [lx, y, lz] = cand.splice(randInt(sr, 0, cand.length - 1), 1)[0];
      c.set(lx, y, lz, ID.water);
      c.springs.push([cx * CHUNK + lx, y, cz * CHUNK + lz]);
    }

    c.dirty = true;
    return c;
  }

  private veins(c: Chunk, r: Rand, id: number, count: number, minY: number, maxY: number, minSize: number, maxSize: number) {
    for (let i = 0; i < count; i++) {
      let x = randInt(r, 0, CHUNK - 1);
      let y = randInt(r, minY, maxY);
      let z = randInt(r, 0, CHUNK - 1);
      const size = randInt(r, minSize, maxSize);
      for (let k = 0; k < size; k++) {
        if (c.get(x, y, z) === ID.stone) c.set(x, y, z, id);
        x = Math.min(CHUNK - 1, Math.max(0, x + randInt(r, -1, 1)));
        y = Math.min(maxY, Math.max(Math.max(1, minY), y + randInt(r, -1, 1))); // 決めた高さの外に出ない（18 の 1章）
        z = Math.min(CHUNK - 1, Math.max(0, z + randInt(r, -1, 1)));
      }
    }
  }

  /** トウヒ（62 章）：細長い とんがり形 */
  /** 87 章：地下。深層岩の層・晶洞（アメジスト）・鍾乳洞 */
  private underground(c: Chunk, cx: number, cz: number) {
    const N = B.nature;
    const stone = ID.stone, deep = blockId('deepslate');
    // 深層岩：決まった高さより下の石を置きかえる（さかいめは少しなみうつ）
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        const top = N.deepslateY + Math.round(q(this.cave(wx / 23 + 900, 1, wz / 23)) * N.deepslateBlend * 2);
        for (let y = 1; y <= top; y++) if (c.get(lx, y, lz) === stone) c.set(lx, y, lz, deep);
      }
    // 晶洞：外から なめらかな玄武岩 → 方解石 → アメジスト、中は空っぽ。ところどころ芽生えたアメジストと結晶
    const gr = rngFor(this.seed, 'geode', cx, cz);
    if (gr() < N.geodeChance) {
      const ox = randInt(gr, 6, 9), oz = randInt(gr, 6, 9), oy = randInt(gr, N.geodeMinY, N.geodeMaxY), R = randInt(gr, 4, 5);
      const ids = { basalt: blockId('smooth_basalt'), calcite: blockId('calcite'), am: blockId('amethyst_block'), bud: blockId('budding_amethyst'), cl: blockId('amethyst_cluster') };
      for (let dy = -R - 1; dy <= R + 1; dy++) for (let dz = -R - 1; dz <= R + 1; dz++) for (let dx = -R - 1; dx <= R + 1; dx++) {
        const x = ox + dx, y = oy + dy, z = oz + dz;
        if (x < 0 || x >= CHUNK || z < 0 || z >= CHUNK || y < 2) continue;
        const d = Math.hypot(dx, dy * 1.1, dz);
        if (d > R + 1 || c.get(x, y, z) === ID.magma || c.get(x, y - 1, z) === ID.magma) continue; // マグマの上はあけておく
        c.set(x, y, z, d > R ? ids.basalt : d > R - 1 ? ids.calcite : d > R - 2 ? (gr() < 0.12 ? ids.bud : ids.am) : AIR);
      }
      // 結晶：中の床と かべに
      for (let i = 0; i < 14; i++) {
        const x = ox + randInt(gr, -R + 2, R - 2), z = oz + randInt(gr, -R + 2, R - 2);
        for (let y = oy; y > oy - R; y--) if (c.get(x, y, z) === AIR && (c.get(x, y - 1, z) === ids.am || c.get(x, y - 1, z) === ids.bud)) { c.set(x, y, z, ids.cl); break; }
      }
    }
    // 鍾乳洞：決まった場所の洞窟の床と天井に 鍾乳石
    const dr = rngFor(this.seed, 'drip', cx, cz);
    const db = blockId('dripstone_block'), dp = blockId('pointed_dripstone');
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const wx = cx * CHUNK + lx, wz = cz * CHUNK + lz;
        if (q(this.cave2(wx / 30 + 1300, 2, wz / 30)) < N.dripNoise) continue;
        for (let y = N.dripMinY; y <= N.dripMaxY; y++) {
          const id = c.get(lx, y, lz);
          if (id !== stone && id !== deep) continue;
          if (c.get(lx, y + 1, lz) === AIR) { c.set(lx, y, lz, db); if (dr() < 0.15) c.set(lx, y + 1, lz, dp); }
          else if (c.get(lx, y - 1, lz) === AIR) { c.set(lx, y, lz, db); if (dr() < 0.15 && c.get(lx, y - 2, lz) === AIR) c.set(lx, y - 1, lz, dp); }
        }
      }
  }

  /** 87 章：地上と海の新しい自然 */
  private nature(c: Chunk, cx: number, cz: number, heights: Int16Array, biomes: Biome[]) {
    const N = B.nature;
    const r = rngFor(this.seed, 'nature', cx, cz);
    const at = (lx: number, lz: number) => lz * CHUNK + lx;
    const ids = {
      cherryLog: blockId('cherry_log'), cherryLeaves: blockId('cherry_leaves'), mLog: blockId('mangrove_log'), mLeaves: blockId('mangrove_leaves'), roots: blockId('mangrove_roots'),
      bamboo: blockId('bamboo'), pumpkin: blockId('pumpkin'), melon: blockId('melon'), bush: blockId('firefly_bush'), litter: blockId('leaf_litter'),
      powder: blockId('powder_snow'), packed: blockId('packed_ice'), kelp: blockId('kelp'), sponge: blockId('wet_sponge'), water: blockId('water'),
    };
    const coral = ['red', 'yellow', 'blue'].map((k) => [blockId('coral_' + k), blockId('coral_fan_' + k)]);
    const wx0 = cx * CHUNK, wz0 = cz * CHUNK;
    // 木：サクラの林（草原・森の一部）、マングローブ（沼）
    for (let i = 0; i < 6; i++) {
      const lx = randInt(r, 2, CHUNK - 3), lz = randInt(r, 2, CHUNK - 3), roll = r();
      const bio = biomes[at(lx, lz)], h = heights[at(lx, lz)];
      const g = c.get(lx, h, lz);
      if (g !== ID.grass || c.get(lx, h + 1, lz) !== AIR) continue;
      const sakura = (bio === 'plains' || bio === 'forest') && q(this.cave(( wx0 + lx) / 90 + 1700, 4, (wz0 + lz) / 90)) > N.cherryNoise;
      if (sakura && roll < 0.5) this.tree(c, lx, h + 1, lz, r, ids.cherryLog, ids.cherryLeaves, 5);
    }
    for (let i = 0; i < 4; i++) {
      const lx = randInt(r, 2, CHUNK - 3), lz = randInt(r, 2, CHUNK - 3);
      if (biomes[at(lx, lz)] !== 'swamp' || r() > 0.4) continue;
      // 水の中でも立つ：根っこを水の底から水面の上まで、その上に幹
      let y = SEA + 1; while (y > 1 && (c.get(lx, y - 1, lz) === AIR || c.get(lx, y - 1, lz) === ids.water)) y--;
      if (y < SEA - 3) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let yy = y; yy <= SEA + 1; yy++) if (c.get(lx + dx, yy, lz + dz) === AIR || c.get(lx + dx, yy, lz + dz) === ids.water) c.set(lx + dx, yy, lz + dz, ids.roots);
      for (let yy = y; yy <= SEA + 1; yy++) c.set(lx, yy, lz, ids.roots);
      this.tree(c, lx, SEA + 2, lz, r, ids.mLog, ids.mLeaves, 4);
    }
    for (let lz = 0; lz < CHUNK; lz++)
      for (let lx = 0; lx < CHUNK; lx++) {
        const i = at(lx, lz), bio = biomes[i], h = heights[i], wx = wx0 + lx, wz = wz0 + lz;
        const g = c.get(lx, h, lz), up = c.get(lx, h + 1, lz);
        // 竹やぶ（森の一部）
        if (bio === 'forest' && g === ID.grass && up === AIR && q(this.cave2(wx / 50 + 2100, 3, wz / 50)) > N.bambooNoise && r() < N.bambooChance) {
          const n = randInt(r, 4, N.bambooMax);
          for (let k = 1; k <= n && c.get(lx, h + k, lz) === AIR; k++) c.set(lx, h + k, lz, ids.bamboo);
          continue;
        }
        if (g === ID.grass && up === AIR) {
          const k = r();
          if (bio === 'plains' && k < N.pumpkinChance) { c.set(lx, h + 1, lz, ids.pumpkin); continue; }
          if (bio === 'forest' && k < N.melonChance) { c.set(lx, h + 1, lz, ids.melon); continue; }
          if ((bio === 'swamp' || bio === 'forest') && r() < N.fireflyBushChance * (bio === 'swamp' ? 1 : 0.3)) { c.set(lx, h + 1, lz, ids.bush); continue; }
          if ((bio === 'forest' || bio === 'birch_forest') && r() < N.leafLitterChance) { c.set(lx, h + 1, lz, ids.litter); continue; }
        }
        // 雪原：粉雪のわな と 氷塊
        if (bio === 'snowy' && g === ID.snowyGrass) {
          const n2 = q(this.cave(wx / 12 + 2500, 5, wz / 12));
          if (n2 > N.powderNoise) { c.set(lx, h, lz, ids.powder); if (n2 > N.powderNoise + 0.1) c.set(lx, h - 1, lz, ids.powder); }
          else if (n2 < -N.packedIceNoise) c.set(lx, h, lz, ids.packed);
        }
        // 海の中：コンブ、あたたかい所にサンゴ、深い所にまれにぬれたスポンジ
        if (bio === 'ocean' && h < SEA - 2) {
          const top = h + 1;
          if (q(this.cave2(wx / 40 + 2900, 6, wz / 40)) > N.coralNoise && h > SEA - 9) {
            const [blk, fan] = coral[Math.abs(wx * 3 + wz * 7) % 3];
            c.set(lx, h, lz, blk);
            if (r() < N.coralFanChance && c.get(lx, top, lz) === ids.water) c.set(lx, top, lz, fan);
          } else if (r() < N.kelpChance) {
            const n = Math.min(randInt(r, 2, N.kelpMaxH), SEA - 1 - top);
            for (let k = 0; k < n; k++) if (c.get(lx, top + k, lz) === ids.water) c.set(lx, top + k, lz, ids.kelp);
          } else if (h < SEA - 10 && r() < N.spongeChance) c.set(lx, h, lz, ids.sponge);
        }
      }
  }

  private spruce(c: Chunk, x: number, y: number, z: number, r: Rand) {
    const trunk = randInt(r, 6, 8);
    for (let i = 0; i < trunk; i++) c.set(x, y + i, z, ID.spruceLog);
    for (let dy = 2; dy <= trunk; dy++) {
      const ly = y + dy;
      const rad = dy === trunk ? 0 : (trunk - dy) % 2 === 0 ? 1 : dy < trunk - 3 ? 2 : 1;
      for (let dx = -rad; dx <= rad; dx++)
        for (let dz = -rad; dz <= rad; dz++) {
          if (rad === 2 && Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
          if (c.get(x + dx, ly, z + dz) === AIR) c.set(x + dx, ly, z + dz, ID.spruceLeaves);
        }
    }
    if (c.get(x, y + trunk, z) === AIR || c.get(x, y + trunk, z) === ID.spruceLeaves) c.set(x, y + trunk, z, ID.spruceLeaves);
    c.set(x, y + trunk + 1, z, ID.spruceLeaves);
  }

  /** サボテン（62 章）：1〜3マス。となりにブロックがあると置かない（本家と同じ） */
  private cactus(c: Chunk, x: number, y: number, z: number, r: Rand) {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (c.get(x + dx, y, z + dz) !== AIR) return;
    const hgt = randInt(r, 1, 3);
    for (let i = 0; i < hgt; i++) c.set(x, y + i, z, ID.cactus);
  }

  private tree(c: Chunk, x: number, y: number, z: number, r: Rand, log = ID.log, leaves = ID.leaves, minTrunk = 4) {
    const trunk = randInt(r, minTrunk, minTrunk + 2);
    for (let dy = -2; dy <= 1; dy++) {
      const ly = y + trunk + dy;
      const rad = dy >= 0 ? 1 : 2;
      for (let dx = -rad; dx <= rad; dx++)
        for (let dz = -rad; dz <= rad; dz++) {
          if (Math.abs(dx) === rad && Math.abs(dz) === rad && (dy === 1 || r() < 0.4)) continue;
          if (c.get(x + dx, ly, z + dz) === AIR) c.set(x + dx, ly, z + dz, leaves);
        }
    }
    for (let i = 0; i < trunk; i++) c.set(x, y + i, z, log);
  }
}
