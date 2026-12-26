// メッシュ作成：ブロックの並び → 3D の形（04 技術設計書 3.2）
// ・隣にブロックがある面は描かない ・角に影（アンビエントオクルージョン）をつける
import { visualBoxes } from '../world/connect';
import { B, CHUNK, HEIGHT } from '../core/balance';
import { AIR, allBlocks, block, isLiquid, liquidHeight } from '../core/registry';
import { tileIndex, tileUV } from './atlas';
import type { World } from '../world/world';
import { computeLight } from '../world/light';
import { QUALITY } from './quality';

export interface MeshData {
  positions: Float32Array;
  uvs: Float32Array;
  colors: Float32Array;
  /** 明るさ（空, ブロック）を 0〜1 で。22 の 1章 */
  light: Float32Array;
  /** 水の見た目の流れ（x, 下向き, z）。水のメッシュだけ（42 の 3章） */
  flow?: Float32Array;
  /** 風でゆれる強さ（0〜1）。草花の上の頂点と葉っぱ（78 章） */
  sway: Float32Array;
  indices: Uint32Array;
}

// ブロック番号 → 面ごとのタイル番号（FACES の順：東・西・上・下・南・北）。向きのある正面・背面（74 章）
const faceTiles: number[][] = [];
const FACE_DIR = ['e', 'w', 'u', 'd', 's', 'n'] as const;
const OPP_DIR: Record<string, string> = { e: 'w', w: 'e', u: 'd', d: 'u', s: 'n', n: 's' };
for (const b of allBlocks()) {
  const t = b.textures;
  const side = tileIndex(t.side ?? t.all!), top = tileIndex(t.top ?? t.all ?? t.side!), bottom = tileIndex(t.bottom ?? t.all ?? t.side!);
  faceTiles[b.id] = FACE_DIR.map((d) => {
    if (b.facing && t.front && d === b.facing) return tileIndex(t.front);
    if (b.facing && t.back && d === OPP_DIR[b.facing]) return tileIndex(t.back);
    return d === 'u' ? top : d === 'd' ? bottom : side;
  });
}

// 6方向の面：法線、4つの角、面の明るさ（向きで変える）
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], shade: 0.8, tile: 2 },
  { n: [-1, 0, 0], c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], shade: 0.8, tile: 2 },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1.0, tile: 0 },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.5, tile: 1 },
  { n: [0, 0, 1], c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], shade: 0.65, tile: 2 },
  { n: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], shade: 0.65, tile: 2 },
] as const;
// 横の面は v（上下）の向きを合わせる：角0=下、角1=上
const UVCORNER = [[0, 0], [0, 1], [1, 1], [1, 0]];

const P = CHUNK + 2; // 隣の1列も含めた幅

/** 隣のチャンクの1列も含めて、一度に配列へ写す（毎回 World に聞くと遅いため） */
function padded(world: World, cx: number, cz: number): Uint16Array {
  const out = new Uint16Array(P * P * HEIGHT);
  for (let dz = -1; dz <= 1; dz++)
    for (let dx = -1; dx <= 1; dx++) {
      const c = world.getChunk(cx + dx, cz + dz);
      if (!c) continue;
      const x0 = dx < 0 ? CHUNK - 1 : 0, x1 = dx > 0 ? 0 : CHUNK - 1;
      const z0 = dz < 0 ? CHUNK - 1 : 0, z1 = dz > 0 ? 0 : CHUNK - 1;
      for (let y = 0; y < HEIGHT; y++)
        for (let lz = z0; lz <= z1; lz++)
          for (let lx = x0; lx <= x1; lx++) {
            const px = lx + dx * CHUNK + 1;
            const pz = lz + dz * CHUNK + 1;
            out[(y * P + pz) * P + px] = c.blocks[(y * CHUNK + lz) * CHUNK + lx];
          }
    }
  return out;
}

export function buildChunkMesh(world: World, cx: number, cz: number): { opaque: MeshData; water: MeshData; glow: MeshData } {
  const vox = padded(world, cx, cz);
  const at = (x: number, y: number, z: number) => (y < 0 || y >= HEIGHT ? AIR : vox[(y * P + (z + 1)) * P + (x + 1)]);
  const occ = (x: number, y: number, z: number) => {
    const id = at(x, y, z);
    if (id === AIR) return 0;
    const b = block(id);
    return b && b.solid && !b.transparent ? 1 : 0;
  };

  const out = { opaque: newBuf(), water: newBuf(), glow: newBuf() };
  const L = computeLight(world, cx, cz);

  for (let y = 0; y < HEIGHT; y++)
    for (let z = 0; z < CHUNK; z++)
      for (let x = 0; x < CHUNK; x++) {
        const id = at(x, y, z);
        if (id === AIR) continue;
        const def = block(id);
        if (!def) continue;
        const isWater = isLiquid(id);
        // 光るブロック（マグマなど）は別にして、夜でも暗くしない（17 の 1章）
        const buf = isWater ? out.water : def.light > 0 ? out.glow : out.opaque;
        // 植木鉢の花（88 章）：鉢の箱＋花の板
        if (def.potted) { shapedOne(buf, [5, 0, 5, 11, 6, 11].map((v) => v / 16), id, x, y, z, cx, cz, L.at(x, y, z), faceTiles[POT]); crossPlant(buf, id, x, y + 0.3, z, cx, cz, L.at(x, y, z), 0.3); continue; }
        if (def.shape) { shapedBox(buf, def, id, x, y, z, cx, cz, L.at(x, y, z)); if (def.shape === 'cauldron_full') shapedOne(buf, [2, 4, 2, 14, 13, 14].map((v) => v / 16), id, x, y, z, cx, cz, L.at(x, y, z), faceTiles[WATER_ID]); continue; }
        // となりとつながる形（59 章）
        // 草花・作物（78 章）：本家と同じく ななめに交わる2まいの板。上のはしが 風でゆれる
        if (def.plant || def.crop !== undefined || def.key === 'sugar_cane' || def.key.startsWith('nether_wart')) { crossPlant(buf, id, x, y, z, cx, cz, L.at(x, y, z), def.key === 'sugar_cane' ? 0.25 : 1); continue; }
        if (def.connect) { for (const bx of visualBoxes(at, x, y, z, id)) shapedOne(buf, bx.map((v) => v / 16), id, x, y, z, cx, cz, L.at(x, y, z)); continue; }
        // 水面の高さ（15 の 2章）。上も水なら上までつなげる
        const lv = def.lava;
        // 溶岩の面の高さ（51 の 7章）：上も溶岩ならつなげる。源 0.9、流れは段階ごとに低く
        const top = isWater ? (isLiquid(at(x, y + 1, z)) ? 1 : liquidHeight(id)) : lv ? (block(at(x, y + 1, z))?.lava ? 1 : lv.falling || lv.level === 0 ? 0.9 : (4 - lv.level) / 4.5) : 1;
        const flow = isWater ? waterFlow(world, at, id, x, y, z, cx * CHUNK + x, cz * CHUNK + z) : null;
        const leafSway = def.key.endsWith('leaves') ? 0.35 : 0; // 葉っぱは 少しだけ ゆれる
        for (let fi = 0; fi < 6; fi++) {
          const f = FACES[fi];
          const nx = x + f.n[0], ny = y + f.n[1], nz = z + f.n[2];
          const nid = at(nx, ny, nz);
          if (nid === id && def.transparent) continue; // 同じ透明ブロック同士の間は描かない
          if (isWater && isLiquid(nid)) continue; // 水と水の間は描かない
          if (nid !== AIR) {
            const nd = block(nid);
            if (nd && !nd.transparent) continue; // 隣が中身の詰まったブロックなら見えない
            if (isWater && nid !== AIR && !nd?.transparent) continue;
          }
          if (isWater && f.n[1] !== 1 && nid !== AIR) continue;
          const tile = faceTiles[id][fi];
          const [u0, v0, u1, v1] = tileUV(tile);
          const base = buf.pos.length / 3;
          // 面の明るさ：面が向いている先のマス（透明な小物は自分のマス）
          const [ls, lb] = def.solid && !def.transparent ? L.at(nx, ny, nz) : L.at(x, y, z);
          const aos: number[] = [];
          for (let k = 0; k < 4; k++) {
            const c = f.c[k];
            const vx = x + c[0], vy = y + c[1], vz = z + c[2];
            buf.pos.push(cx * CHUNK + vx, (isWater || lv) && c[1] === 1 ? y + top : vy, cz * CHUNK + vz);
            buf.sw.push(leafSway);
            const uv = UVCORNER[k];
            buf.uv.push(uv[0] ? u1 : u0, uv[1] ? v1 : v0);
            // 角の影：その角に接する3つのマスを調べる
            let ao = 3;
            let vls = ls, vlb = lb;
            // 葉っぱも角の影をつける（本家と同じ。43 の 4章）
            if (!def.transparent || def.solid) {
              const a = f.n.map((v, i) => (v !== 0 ? 0 : c[i] === 1 ? 1 : -1));
              const ax = [0, 1, 2].filter((i) => f.n[i] === 0);
              const s1 = [nx, ny, nz];
              const s2 = [nx, ny, nz];
              const cr = [nx, ny, nz];
              s1[ax[0]] += a[ax[0]];
              s2[ax[1]] += a[ax[1]];
              cr[ax[0]] += a[ax[0]];
              cr[ax[1]] += a[ax[1]];
              const o1 = occ(s1[0], s1[1], s1[2]);
              const o2 = occ(s2[0], s2[1], s2[2]);
              const o3 = occ(cr[0], cr[1], cr[2]);
              ao = o1 && o2 ? 0 : 3 - (o1 + o2 + o3);
              // なめらかな明るさ（28 の 1章）：角に接する空きマスの明るさの平均
              if (QUALITY.smooth) {
                let ss = ls, sb = lb, n = 1;
                const add = (p: number[]) => { const [a1, a2] = L.at(p[0], p[1], p[2]); ss += a1; sb += a2; n++; };
                if (!o1) add(s1);
                if (!o2) add(s2);
                if (!o3 && !(o1 && o2)) add(cr);
                vls = ss / n; vlb = sb / n;
              }
            }
            aos.push(ao);
            // 角の影の濃さ（43 の 4章）：すみほど暗く、地形をやわらかく見せる
            const l = f.shade * B.graphics.aoLevels[ao];
            buf.col.push(l, l, l);
            buf.lt.push(vls / 15, vlb / 15);
            // 横に流れるすじは水面（上の面）だけ。滝のすじは横の面にも
            if (flow) { const top = f.n[1] === 1; buf.fl.push(top ? flow[0] : 0, flow[1] > 0.5 && !top ? 1 : 0, top ? flow[2] : 0); }
          }
          // 影の向きで四角の分け方を変えると、すじが出にくい
          if (aos[0] + aos[2] > aos[1] + aos[3]) buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
          else buf.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
        }
      }
  return { opaque: finish(out.opaque), water: finish(out.water), glow: finish(out.glow) };
}

const WATER_ID = (() => { try { return allBlocks().find((b) => b.key === 'water')?.id ?? 0; } catch { return 0; } })();
const POT = (() => { try { return allBlocks().find((b) => b.key === 'flower_pot')?.id ?? 0; } catch { return 0; } })();
const FALLING_ID = (() => { try { return allBlocks().find((b) => b.key === 'falling_water')?.id ?? -1; } catch { return -1; } })();

/** 水の見た目の流れ（42 の 3章）。流れる水：となりの低い水の方へ。落ちる水：下向き。川の水源：川の帯にそった向きを弱めに */
function waterFlow(world: World, at: (x: number, y: number, z: number) => number, id: number, x: number, y: number, z: number, wx: number, wz: number): [number, number, number] {
  if (id === FALLING_ID) return [0, 1, 0];
  const h = liquidHeight(id);
  let fx = 0, fz = 0;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = at(x + dx, y, z + dz);
    if (isLiquid(n)) { const d = h - (n === FALLING_ID ? 0 : liquidHeight(n)); fx += dx * d; fz += dz * d; }
    else if (n === AIR && at(x + dx, y - 1, z + dz) === AIR) { fx += dx; fz += dz; }
  }
  const len = Math.hypot(fx, fz);
  if (len > 0.01) return [fx / len, 0, fz / len];
  if (isLiquid(at(x, y + 1, z))) return [0, 0, 0];
  const r = world.gen.riverFlow(wx, wz);
  return r ? [r[0] * 0.55, 0, r[1] * 0.55] : [0, 0, 0];
}

// 箱でない形の大きさ（16分の1マス単位）：[x0,y0,z0,x1,y1,z1]
const SHAPES = { torch: [7, 0, 7, 9, 10, 9], bed: [0, 0, 0, 16, 9, 16], door_x: [0, 0, 0, 16, 16, 3], door_z: [0, 0, 0, 3, 16, 16],
  // はしご（39 の 2章）：はりつくかべの側に うすい板。n＝北（-z）のかべ、s＝南、e＝東（+x）、w＝西
  ladder_n: [0, 0, 0, 16, 16, 1.5], ladder_s: [0, 0, 14.5, 16, 16, 16], ladder_e: [14.5, 0, 0, 16, 16, 16], ladder_w: [0, 0, 0, 1.5, 16, 16],
  // ハーフブロックと階段（58 章）。階段は「高い側」が向きの方（n＝北 -z）
  slab_bottom: [0, 0, 0, 16, 8, 16], slab_top: [0, 8, 0, 16, 16, 16],
  stairs_n: [[0, 0, 0, 16, 8, 16], [0, 8, 0, 16, 16, 8]], stairs_s: [[0, 0, 0, 16, 8, 16], [0, 8, 8, 16, 16, 16]],
  stairs_e: [[0, 0, 0, 16, 8, 16], [8, 8, 0, 16, 16, 16]], stairs_w: [[0, 0, 0, 16, 8, 16], [0, 8, 0, 8, 16, 16]],
  // 看板（61 章）：棒の上に板。文字は板の向いている側
  sign_n: [[7, 0, 7, 9, 8, 9], [0, 8, 7, 16, 16, 9]], sign_s: [[7, 0, 7, 9, 8, 9], [0, 8, 7, 16, 16, 9]],
  sign_e: [[7, 0, 7, 9, 8, 9], [7, 8, 0, 9, 16, 16]], sign_w: [[7, 0, 7, 9, 8, 9], [7, 8, 0, 9, 16, 16]],
  // サボテン（62 章）：少し細い
  cactus: [1, 0, 1, 15, 16, 15],
  // スイレンの葉（63 章）：水面にうすい板
  lily: [0, 0, 0, 16, 0.5, 16],
  // 87 章：竹は細い柱、落ち葉は地面にうすく
  bamboo: [6, 0, 6, 10, 16, 10], leaf_litter: [0, 0, 0, 16, 0.25, 16],
  // 88 章：大釜・石切台・旗・書見台・鐘・防具立て・植木鉢
  cauldron: [[0, 0, 0, 16, 4, 16], [0, 4, 0, 2, 16, 16], [14, 4, 0, 16, 16, 16], [2, 4, 0, 14, 16, 2], [2, 4, 14, 14, 16, 16]],
  cauldron_full: [[0, 0, 0, 16, 4, 16], [0, 4, 0, 2, 16, 16], [14, 4, 0, 16, 16, 16], [2, 4, 0, 14, 16, 2], [2, 4, 14, 14, 16, 16]],
  stonecutter: [0, 0, 0, 16, 9, 16], banner: [0, 0, 7.5, 16, 16, 8.5],
  lectern: [[0, 0, 0, 16, 2, 16], [4, 2, 4, 12, 13, 12], [0, 13, 0, 16, 15, 16]], bell: [[7, 12, 7, 9, 16, 9], [4, 2, 4, 12, 12, 12], [3, 0, 3, 13, 2, 13]],
  armor_stand: [[7, 0, 7, 9, 15, 9], [2, 12, 7, 14, 13.5, 9], [4, 7, 7, 12, 8, 9], [4, 0, 4, 12, 1, 12]], pot: [5, 0, 5, 11, 6, 11],
  // ケーキ（65 章）：食べるほど 西から欠ける
  cake_0: [1, 0, 1, 15, 8, 15], cake_1: [3, 0, 1, 15, 8, 15], cake_2: [5, 0, 1, 15, 8, 15], cake_3: [7, 0, 1, 15, 8, 15], cake_4: [9, 0, 1, 15, 8, 15], cake_5: [11, 0, 1, 15, 8, 15], cake_6: [13, 0, 1, 15, 8, 15],
  // 70 章：金床・砥石・ランタン
  // 71 章：額縁・絵画（かべに うすい板。n＝北のかべ）
  rail: [0, 0, 0, 16, 1, 16],
  // 75 章：ネザー
  brewing: [[0, 0, 0, 16, 2, 16], [7, 2, 7, 9, 14, 9], [2, 2, 2, 5, 8, 5], [11, 2, 2, 14, 8, 5], [6, 2, 11, 10, 8, 14]],
  end_rod: [7, 0, 7, 9, 16, 9], frame: [0, 0, 0, 16, 13, 16], frame_eye: [[0, 0, 0, 16, 13, 16], [4, 13, 4, 12, 16, 12]], end_portal: [0, 12, 0, 16, 13, 16], crystal: [3, 2, 3, 13, 12, 13], egg: [[3, 0, 3, 13, 12, 13], [5, 12, 5, 11, 15, 11]], chorus: [4, 0, 4, 12, 16, 12],
  rift_floor: [0, 0, 0, 16, 11, 16], // 地面の裂け目（84 章）：まわりより 少し ひくい
  portal_x: [0, 0, 6, 16, 16, 10], portal_z: [6, 0, 0, 10, 16, 16], soul: [0, 0, 0, 16, 14, 16],
  // 74 章：レッドストーン
  wire: [0, 0, 0, 16, 0.5, 16], lever: [[5, 0, 4, 11, 3, 12], [7, 3, 7, 9, 10, 9]], button: [5, 0, 6, 11, 2, 10], button_on: [5, 0, 6, 11, 1, 10], plate: [1, 0, 1, 15, 1, 15], plate_on: [1, 0, 1, 15, 0.5, 15], hopper: [[0, 10, 0, 16, 16, 16], [4, 4, 4, 12, 10, 12], [6, 0, 6, 10, 4, 10]], piston_base_n: [0, 0, 4, 16, 16, 16], piston_base_s: [0, 0, 0, 16, 16, 12], piston_base_e: [0, 0, 0, 12, 16, 16], piston_base_w: [4, 0, 0, 16, 16, 16], piston_base_u: [0, 0, 0, 16, 12, 16], piston_base_d: [0, 4, 0, 16, 16, 16], piston_head_n: [[0, 0, 0, 16, 16, 4], [6, 6, 4, 10, 10, 16]], piston_head_s: [[0, 0, 12, 16, 16, 16], [6, 6, 0, 10, 10, 12]], piston_head_e: [[12, 0, 0, 16, 16, 16], [0, 6, 6, 12, 10, 10]], piston_head_w: [[0, 0, 0, 4, 16, 16], [4, 6, 6, 16, 10, 10]], piston_head_u: [[0, 12, 0, 16, 16, 16], [6, 0, 6, 10, 12, 10]], piston_head_d: [[0, 0, 0, 16, 4, 16], [6, 4, 6, 10, 16, 10]], repeater_n: [[0, 0, 0, 16, 2, 16], [7, 2, 3, 9, 6, 5], [7, 2, 11, 9, 6, 13]], repeater_s: [[0, 0, 0, 16, 2, 16], [7, 2, 11, 9, 6, 13], [7, 2, 3, 9, 6, 5]], repeater_e: [[0, 0, 0, 16, 2, 16], [11, 2, 7, 13, 6, 9], [3, 2, 7, 5, 6, 9]], repeater_w: [[0, 0, 0, 16, 2, 16], [3, 2, 7, 5, 6, 9], [11, 2, 7, 13, 6, 9]],
  deco_n: [1, 1, 0, 15, 15, 1], deco_s: [1, 1, 15, 15, 15, 16], deco_e: [15, 1, 1, 16, 15, 15], deco_w: [0, 1, 1, 1, 15, 15],
  anvil: [[2, 0, 2, 14, 4, 14], [4, 4, 5, 12, 10, 11], [0, 10, 3, 16, 16, 13]], grindstone: [[4, 0, 4, 12, 2, 12], [2, 4, 3, 14, 14, 13]], lantern: [[5, 0, 5, 11, 7, 11], [6, 7, 6, 10, 9, 10]] } as const;

/** たいまつ・ベッドのような小さな箱を描く（22 の 2章）。タイルは箱の大きさに合わせて切り取る */
function shapedBox(buf: ReturnType<typeof newBuf>, def: { shape?: keyof typeof SHAPES }, id: number, x: number, y: number, z: number, cx: number, cz: number, light: [number, number]) {
  const sh = SHAPES[def.shape!] as readonly (number | readonly number[])[];
  const list = (typeof sh[0] === 'number' ? [sh] : sh) as readonly (readonly number[])[];
  for (const bx of list) shapedOne(buf, bx.map((v) => v / 16), id, x, y, z, cx, cz, light);
}
function shapedOne(buf: ReturnType<typeof newBuf>, b: number[], id: number, x: number, y: number, z: number, cx: number, cz: number, light: [number, number], tiles?: number[]) {
  for (let fi = 0; fi < 6; fi++) {
    const f = FACES[fi];
    const [u0, v0, u1, v1] = tileUV((tiles ?? faceTiles[id])[fi]);
    const base = buf.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      const c = f.c[k];
      const p = [0, 1, 2].map((i) => (c[i] ? b[i + 3] : b[i]));
      buf.pos.push(cx * CHUNK + x + p[0], y + p[1], cz * CHUNK + z + p[2]);
      buf.sw.push(0);
      // 横の面：u は横、v は高さ。上下の面：u は x、v は z
      const fu = f.n[1] !== 0 ? p[0] : f.n[0] !== 0 ? p[2] : p[0];
      const fv = f.n[1] !== 0 ? p[2] : p[1];
      buf.uv.push(u0 + (u1 - u0) * fu, v0 + (v1 - v0) * fv);
      buf.col.push(f.shade, f.shade, f.shade);
      buf.lt.push(light[0] / 15, light[1] / 15);
    }
    buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

/** 草花：ななめの板2まい（表と裏）。sway は 上のはしの ゆれの強さ */
function crossPlant(buf: ReturnType<typeof newBuf>, id: number, x: number, y: number, z: number, cx: number, cz: number, light: [number, number], sway: number) {
  const [u0, v0, u1, v1] = tileUV(faceTiles[id][0]);
  const X = cx * CHUNK + x, Z = cz * CHUNK + z, a = 0.15, b = 0.85;
  for (const [x0, z0, x1, z1] of [[a, a, b, b], [a, b, b, a]]) for (const back of [false, true]) {
    const base = buf.pos.length / 3;
    for (const [px, py, pz, u, v] of [[x0, 0, z0, u0, v0], [x1, 0, z1, u1, v0], [x1, 1, z1, u1, v1], [x0, 1, z0, u0, v1]]) {
      buf.pos.push(X + px, y + py, Z + pz); buf.uv.push(u, v); buf.col.push(0.92, 0.92, 0.92); buf.lt.push(light[0] / 15, light[1] / 15); buf.sw.push(py * sway);
    }
    if (back) buf.idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else buf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

function newBuf() {
  return { pos: [] as number[], uv: [] as number[], col: [] as number[], lt: [] as number[], idx: [] as number[], fl: [] as number[], sw: [] as number[] };
}
function finish(b: ReturnType<typeof newBuf>): MeshData {
  return {
    positions: new Float32Array(b.pos),
    uvs: new Float32Array(b.uv),
    colors: new Float32Array(b.col),
    light: new Float32Array(b.lt),
    sway: new Float32Array(b.sw),
    indices: new Uint32Array(b.idx),
    ...(b.fl.length ? { flow: new Float32Array(b.fl) } : {}),
  };
}
