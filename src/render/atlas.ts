// ブロックの絵柄（テクスチャ）をプログラムで描いて1枚の画像（アトラス）にまとめる。
// すべてオリジナル。本家の画像は使わない・まねない（11 素材制作仕様書 1章）
import { B } from '../core/balance';
import { makeRng, type Rand } from '../core/rng';
import { QUALITY } from './quality';

export const TILE = 16;
export const COLS = 16;
export const ROWS = 24;

export const TILE_NAMES = [
  'grass_top', 'grass_side', 'dirt', 'stone', 'cobblestone', 'log_side', 'log_top', 'planks',
  'leaves', 'sand', 'gravel', 'water', 'coal_ore', 'iron_ore', 'glass', 'bedrock',
  'bomb_top', 'bomb_small', 'bomb_mid', 'bomb_big', 'table_top', 'table_side', 'chest_side', 'chest_top',
  'crack0', 'crack1', 'crack2', 'crack3', 'crack4', 'crack5', 'crack6', 'crack7', 'crack8', 'crack9',
  'repair_top', 'repair_side', 'magma',
  'copper_ore', 'gold_ore', 'crystal_ore', 'red_granite', 'gray_tuff', 'raw_iron_block', 'raw_copper_block',
  'furnace_top', 'furnace_front',
  'farmland', 'wheat_a', 'wheat_b', 'wheat_c', 'wheat_d', 'tall_grass',
  'torch', 'torch_top', 'bed_top', 'bed_side', 'door', 'enhance_top', 'enhance_side',
  'ruin_brick', 'mossy_ruin_brick', 'deep_brick', 'ancient_rock', 'hikari_ishi',
  'tin_ore', 'zinc_ore', 'quartz_ore', 'diamond_ore', 'mithril_ore', 'kureria_ore', 'orichalcum_ore', 'hihiirokane_ore',
  'sea_brick', 'sky_brick', 'cloud_stone', 'kureria_block',
  'tower_brick', 'kinoko_stem', 'kinoko_cap', 'ladder',
  'lava', 'obsidian',
  'clay', 'bricks', 'stone_bricks', 'smooth_stone', 'sandstone_top', 'sandstone_side', 'wata_block', 'trapdoor',
  'dandelion', 'poppy', 'cornflower', 'allium', 'oxeye_daisy', 'orange_tulip',
  'wata_red', 'wata_orange', 'wata_yellow', 'wata_green', 'wata_blue', 'wata_purple', 'wata_black',
  'terracotta', 'terracotta_white', 'terracotta_red', 'terracotta_orange', 'terracotta_yellow', 'terracotta_green', 'terracotta_blue', 'terracotta_purple', 'terracotta_black',
  'birch_log_side', 'birch_log_top', 'birch_planks', 'birch_leaves', 'spruce_log_side', 'spruce_log_top', 'spruce_planks', 'spruce_leaves',
  'snow', 'snowy_grass_side', 'ice', 'cactus_side', 'cactus_top', 'lily_pad',
  'carrot_a', 'carrot_b', 'carrot_c', 'carrot_d', 'potato_a', 'potato_b', 'potato_c', 'potato_d', 'beetroot_a', 'beetroot_b', 'beetroot_c', 'beetroot_d',
  'sugar_cane', 'cake_top', 'cake_side', 'cake_bottom',
  'barrel_top', 'barrel_side', 'anvil', 'grindstone', 'lantern', 'glowstone', 'iron_block',
  'bookshelf', 'painting_back', 'emerald_ore',
  'rail_ns', 'rail_ew', 'rail_ne', 'rail_nw', 'rail_se', 'rail_sw', 'gold_rail_ns', 'gold_rail_ew',
  'redstone_ore', 'wire_off', 'wire_on', 'lever_off', 'lever_on', 'rtorch_on', 'rtorch_top_on', 'rtorch_off', 'rtorch_top_off', 'repeater_off', 'repeater_on', 'redstone_block', 'lamp_off', 'lamp_on',
  'piston_side', 'piston_face', 'sticky_face', 'piston_back', 'piston_inner', 'observer_side', 'observer_face', 'observer_back', 'hopper', 'dispenser_face', 'dropper_face',
  'netherrack', 'soul_sand', 'nether_quartz_ore', 'nether_gold_ore', 'debris_top', 'debris_side', 'nether_bricks', 'portal', 'moon_rock', 'star_ore', 'hull_plate', 'rift', 'meteorite', 'present_top', 'present_side', 'wart_0', 'wart_1', 'wart_2', 'wart_3', 'brewing', 'smithing_top', 'smithing_side',
  'end_stone', 'end_stone_bricks', 'purpur', 'end_rod', 'frame_top', 'frame_top_eye', 'frame_side', 'end_portal', 'crystal_glow', 'dragon_egg', 'chorus', 'shulker_top', 'shulker_side', 'mossy_stone_bricks',
  // 87 章：自然と天気
  'fire', 'cherry_log_top', 'cherry_log_side', 'cherry_planks', 'cherry_leaves', 'mangrove_log_top', 'mangrove_log_side', 'mangrove_planks', 'mangrove_leaves', 'mangrove_roots',
  'bamboo', 'bamboo_planks', 'pumpkin_top', 'pumpkin_side', 'jack_face', 'melon_top', 'melon_side', 'stem', 'stem_ripe',
  'amethyst_block', 'budding_amethyst', 'amethyst_cluster', 'calcite', 'smooth_basalt', 'tinted_glass', 'deepslate_top', 'deepslate', 'cobbled_deepslate', 'deepslate_bricks',
  'dripstone_block', 'pointed_dripstone', 'powder_snow', 'packed_ice', 'kelp', 'coral_red', 'coral_yellow', 'coral_blue', 'coral_fan_red', 'coral_fan_yellow', 'coral_fan_blue',
  'sponge', 'wet_sponge', 'firefly_bush', 'leaf_litter',
  // 88〜90 章：作業台・道具・建物
  'cauldron_top', 'cauldron_side', 'cauldron_bottom', 'cauldron_water_top', 'composter_top', 'composter_side', 'composter_ready_top', 'stonecutter_top', 'stonecutter_side', 'smoker_top', 'smoker_side', 'blast_top', 'blast_side', 'loom_top', 'loom_side', 'banner_white', 'banner_red', 'banner_orange', 'banner_yellow', 'banner_green', 'banner_blue', 'banner_purple', 'banner_black', 'banner_white_mark', 'banner_red_mark', 'banner_orange_mark', 'banner_yellow_mark', 'banner_green_mark', 'banner_blue_mark', 'banner_purple_mark', 'banner_black_mark', 'lectern_top', 'lectern_side', 'bell', 'scaffold_top', 'scaffold_side', 'beacon', 'armor_stand', 'anchor_top_0', 'anchor_top_lit', 'anchor_side', 'suspicious_sand', 'suspicious_gravel', 'note_block', 'jukebox_top', 'jukebox_side', 'flower_pot', 'concrete_white', 'concrete_red', 'concrete_orange', 'concrete_yellow', 'concrete_green', 'concrete_blue', 'concrete_purple', 'concrete_black', 'cpowder_white', 'cpowder_red', 'cpowder_orange', 'cpowder_yellow', 'cpowder_green', 'cpowder_blue', 'cpowder_purple', 'cpowder_black', 'gold_block', 'diamond_block', 'emerald_block', 'copper_block', 'netherite_block', 'prismarine', 'prismarine_bricks', 'dark_prismarine', 'sea_lantern', 'tuff_bricks', 'trial_spawner', 'vault', 'blackstone', 'pblackstone_bricks', 'gilded_blackstone', 'dark_planks',
] as const;

export function tileIndex(name: string): number {
  const i = (TILE_NAMES as readonly string[]).indexOf(name);
  if (i < 0) throw new Error('unknown tile ' + name);
  return i;
}

/** アトラスの中でのタイルの位置（UV 座標 0〜1）。にじみ防止に半ドット内側を使う */
export function tileUV(i: number): [number, number, number, number] {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const W = COLS * TILE;
  const H = ROWS * TILE;
  const e = 0.5;
  const u0 = (col * TILE + e) / W;
  const u1 = ((col + 1) * TILE - e) / W;
  // 画像の上が v=1
  const v1 = 1 - (row * TILE + e) / H;
  const v0 = 1 - ((row + 1) * TILE - e) / H;
  return [u0, v0, u1, v1];
}

type RGBA = [number, number, number, number];

/** 色を target に t の割合で近づける（明るさのもようは残す） */
function tint(c: RGBA, target: [number, number, number], t: number): RGBA {
  const l = (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 128;
  return [Math.min(255, Math.round(c[0] * (1 - t) + target[0] * l * t)), Math.min(255, Math.round(c[1] * (1 - t) + target[1] * l * t)), Math.min(255, Math.round(c[2] * (1 - t) + target[2] * l * t)), c[3]];
}

function hex(h: string, a = 255): RGBA {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}
function vary(c: RGBA, r: Rand, amt: number): RGBA {
  const k = 1 + (r() * 2 - 1) * amt;
  return [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k), c[3]];
}

class Painter {
  constructor(private img: ImageData, private ox: number, private oy: number) {}
  px(x: number, y: number, c: RGBA) {
    if (x < 0 || y < 0 || x >= TILE || y >= TILE) return;
    const i = ((this.oy + y) * this.img.width + this.ox + x) * 4;
    this.img.data[i] = c[0];
    this.img.data[i + 1] = c[1];
    this.img.data[i + 2] = c[2];
    this.img.data[i + 3] = c[3];
  }
  /** 描いた絵の色を変える（62 章：木の種類の色ちがい） */
  map(f: (c: RGBA, x: number, y: number) => RGBA) {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const i = ((this.oy + y) * this.img.width + this.ox + x) * 4;
      const d = this.img.data;
      const c = f([d[i], d[i + 1], d[i + 2], d[i + 3]], x, y);
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3];
    }
  }
  fill(f: (x: number, y: number) => RGBA | null) {
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const c = f(x, y);
      if (c) this.px(x, y, c);
    }
  }
}


// ---- 絵を描く道具（44 の 1章）：かたまりのあるゆらぎ・石ころの形・色の段 ----
/** なめらかなゆらぎ（0〜1）。cell ドットごとの点をつないだもの。タイルのはしで右と左・上と下がつながる */
function tileNoise(r: Rand, cell: number): (x: number, y: number) => number {
  const n = Math.max(1, Math.round(TILE / cell));
  const g: number[] = [];
  for (let i = 0; i < n * n; i++) g.push(r());
  const v = (i: number, j: number) => g[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
    const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * tx;
    const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}
/** 色の段から選ぶ（t は 0〜1） */
function pal(colors: string[], t: number): RGBA {
  return hex(colors[Math.max(0, Math.min(colors.length - 1, Math.floor(t * colors.length)))]);
}
const shade = (c: RGBA, k: number): RGBA => [Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k), c[3]];
/** 石ころの形（ボロノイ）。タイルのはしでつながる。i＝どの石、d1・d2＝近い順の点までのきょり、dy＝石の中心からの上下 */
function stones(r: Rand, count: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < count; i++) pts.push([r() * TILE, r() * TILE]);
  return (x: number, y: number) => {
    let d1 = 1e9, d2 = 1e9, id = 0, dy = 0;
    for (let i = 0; i < pts.length; i++) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const px = pts[i][0] + ox * TILE, py = pts[i][1] + oy * TILE;
      const d = Math.hypot(x + 0.5 - px, y + 0.5 - py);
      if (d < d1) { d2 = d1; d1 = d; id = i; dy = y + 0.5 - py; } else if (d < d2) d2 = d;
    }
    return { id, d1, d2, dy };
  };
}
const GRASS = ['#55a034', '#5aa737', '#60ad3a', '#66b33e', '#6dba43', '#7cc64e'];
const DIRT = ['#6a472c', '#704b2f', '#765032', '#7c5535', '#835a38'];
const STONE = ['#808186', '#85868b', '#8a8b90', '#8f9095', '#95969b'];

/** 花の絵：まん中のくき、葉っぱ、上に花（60 章） */
function flower(p: Painter, petal: string, center: string, kind: 'round' | 'star' | 'ball' | 'cup') {
  const top = kind === 'ball' ? 3 : 4;
  p.fill((x, y) => {
    if ((x === 7 || x === 8) && y >= top + 3) return hex(y % 4 ? '#4e9a2c' : '#3e7a22');
    if (y === 11 && (x === 5 || x === 6)) return hex('#5aaa34');
    if (y === 9 && (x === 9 || x === 10)) return hex('#5aaa34');
    const dx = x - 7.5, dy = y - (top + 1);
    if (kind === 'cup') return Math.abs(dx) <= 2 && dy >= -2 && dy <= 1 && !(dy === -2 && Math.abs(dx) < 1) ? hex(dy > 0 ? center : petal) : null;
    if (kind === 'ball') return dx * dx + dy * dy <= 7 ? hex((x + y) % 2 ? petal : center) : null;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return hex(center);
    if (kind === 'star') return (Math.abs(dx) < 1 && Math.abs(dy) <= 3) || (Math.abs(dy) < 1 && Math.abs(dx) <= 3) || (Math.abs(Math.abs(dx) - Math.abs(dy)) < 0.6 && Math.abs(dx) <= 2) ? hex(petal) : null;
    return dx * dx + dy * dy <= 6.5 ? hex(petal) : null;
  });
}

function paint(name: string, p: Painter, r: Rand) {
  const noisy = (base: string, amt: number) => p.fill(() => vary(hex(base), r, amt));
  // 色つきのわた・テラコッタ（60 章）：同じもようを色だけ変える
  const COL: Record<string, string> = { white: '#f4f4f0', red: '#b83228', orange: '#e87a1e', yellow: '#f0c828', green: '#4e8a2c', blue: '#2e4aa8', purple: '#7a3aa8', black: '#24242a' };
  // 88 章：旗・コンクリート・コンクリートパウダー
  const m2 = /^(banner|concrete|cpowder)_(white|red|orange|yellow|green|blue|purple|black)(_mark)?$/.exec(name);
  if (m2) {
    const base = hex(COL[m2[2]]);
    if (m2[1] === 'concrete') { p.fill(() => vary(base, r, 0.015)); return; }
    if (m2[1] === 'cpowder') { p.fill(() => vary(shade(base, 1.08), r, 0.07)); return; }
    const dark = m2[2] === 'black' ? hex('#e8e8e8') : hex('#24242a');
    p.fill((x, y) => {
      if (y < 2) return x >= 1 && x <= 14 ? hex('#7a5633') : null; // 横の棒
      if (x < 3 || x > 12) return x === 7 || x === 8 ? hex('#7a5633') : null;
      if (y > 14) return null;
      if (m2[3] && (Math.abs(x - 7.5) < 1 || Math.abs(y - 8) < 1 || Math.abs(Math.abs(x - 7.5) - Math.abs(y - 8)) < 0.7)) return dark;
      return vary(y === 14 && x % 2 ? shade(base, 0.8) : base, r, 0.03);
    });
    return;
  }
  const m = /^(wata|terracotta)_(\w+)$/.exec(name);
  if (m && COL[m[2]]) {
    const base = hex(COL[m[2]]);
    const mix = (c: RGBA, t: number): RGBA => [Math.round(c[0] * t), Math.round(c[1] * t), Math.round(c[2] * t), 255];
    if (m[1] === 'wata') p.fill((x, y) => { const d = (x * 7 + y * 11) % 9; return vary(mix(base, d === 0 ? 0.88 : d < 3 ? 1.04 : 0.97), r, 0.03); });
    else p.fill(() => vary(mix(base, 0.78), r, 0.035));
    return;
  }
  switch (name) {
    case 'dirt': {
      // 土：かたまりのある色むら＋小石（上が明るく、下に影）
      const a = tileNoise(r, 4), b = tileNoise(r, 2);
      p.fill((x, y) => pal(DIRT, a(x, y) * 0.7 + b(x, y) * 0.3 + (r() - 0.5) * 0.06));
      for (let i = 0; i < 3; i++) { const cx = Math.floor(r() * 15), cy = Math.floor(r() * 14); p.px(cx, cy, hex('#94714f')); p.px(cx + 1, cy, hex('#8c6a49')); p.px(cx, cy + 1, hex('#5f3f27')); p.px(cx + 1, cy + 1, hex('#5f3f27')); }
      break;
    }
    case 'grass_top': {
      // 草の上：かたまりの色むら＋短い草の葉（上が明るく下が暗い2ドット）
      const a = tileNoise(r, 4), b = tileNoise(r, 2);
      p.fill((x, y) => pal(GRASS, (a(x, y) * 0.7 + b(x, y) * 0.3) + (r() - 0.5) * 0.06));
      for (let i = 0; i < 8; i++) { const cx = Math.floor(r() * 16), cy = Math.floor(r() * 15); p.px(cx, cy, hex('#86cc56')); p.px(cx, cy + 1, hex('#4f9630')); }
      break;
    }
    case 'grass_side': {
      // 草の横：土の上に、ふちが不ぞろいにたれた草。たれた先の下に うすい影
      paint('dirt', p, r);
      const e = tileNoise(r, 3);
      for (let x = 0; x < TILE; x++) {
        let d = 2 + Math.floor(e(x, 0) * 3);
        if (r() < 0.25) d += 1 + Math.floor(r() * 2);
        for (let y = 0; y < d; y++) p.px(x, y, y === 0 ? pal(GRASS, 0.75 + r() * 0.25) : pal(GRASS, 0.25 + r() * 0.45));
        p.px(x, d, shade(pal(DIRT, 0.2), 0.93));
      }
      break;
    }
    case 'stone': {
      // 石：大きなむら＋細かいむら＋ひび2本
      const a = tileNoise(r, 8), b = tileNoise(r, 2);
      p.fill((x, y) => pal(STONE, a(x, y) * 0.7 + b(x, y) * 0.3 + (r() - 0.5) * 0.05));
      for (let k = 0; k < 2; k++) {
        let x = Math.floor(r() * 16), y = Math.floor(r() * 16);
        for (let i = 0; i < 5 + Math.floor(r() * 3); i++) { p.px(x, y, hex('#727378')); p.px(x, y - 1, hex('#9a9ba0')); x += r() < 0.6 ? 1 : 0; y += r() < 0.5 ? 1 : -1; x = (x + 16) % 16; y = Math.max(1, Math.min(15, y)); }
      }
      break;
    }
    case 'cobblestone': {
      // 丸石：石ころの形。石の上側は明るく、下側は暗く、すき間は濃い灰色
      const st = stones(r, 9);
      const tone: number[] = [];
      for (let i = 0; i < 9; i++) tone.push(0.2 + r() * 0.6);
      p.fill((x, y) => {
        const c = st(x, y);
        if (c.d2 - c.d1 < 0.9) return hex('#4b4c50');
        return shade(pal(STONE, tone[c.id] + (r() - 0.5) * 0.12), 1.12 - Math.max(-0.2, Math.min(0.3, c.dy * 0.06)));
      });
      break;
    }
    case 'log_side': {
      // 木の皮：たてのみぞ（ゆれながら下へ）と、出っぱりの明るいすじ
      const w = tileNoise(r, 4);
      p.fill((x, y) => {
        const k = (x + Math.round(w(0, y) * 2) + 16) % 4;
        // 丸太の丸み（45 の 2章）：面のまん中を明るく、左右のはしを暗く
        const round = 1.1 - Math.pow(Math.abs(x - 7.5) / 7.5, 2) * 0.3;
        return shade(vary(hex(k === 0 ? '#4a321d' : k === 1 ? '#7d5935' : k === 2 ? '#6e4b2c' : '#644429'), r, 0.03), round);
      });
      break;
    }
    case 'log_top': p.fill((x, y) => {
      const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
      return vary(hex(d > 6.5 ? '#5a3c22' : Math.floor(d) % 2 ? '#b88d58' : '#a47a48'), r, 0.06);
    }); break;
    case 'planks': {
      // 板：4枚の板。板ごとに少し色を変え、木目のすじ、板のさかいに影、はしにくぎ
      const g = tileNoise(r, 4);
      const tone = [0, 1, 2, 3].map(() => 0.9 + r() * 0.2);
      p.fill((x, y) => {
        const b = y >> 2;
        if (y % 4 === 3) return hex('#6a4a2a');
        const grain = Math.sin((x + g(x, y) * 6 + b * 5) * 1.3) > 0.82;
        return shade(vary(hex(grain ? '#9a7044' : y % 4 === 0 ? '#c49660' : '#b58852'), r, 0.05), tone[b]);
      });
      for (let b = 0; b < 4; b++) { const x = (b % 2 ? 1 : 14); p.px(x, b * 4 + 1, hex('#4a3420')); }
      break;
    }
    case 'leaves': {
      // 葉っぱ：葉のかたまり（左上が明るい）と、かたまりのすき間（向こうがすける）
      const a = tileNoise(r, 3), b = tileNoise(r, 2);
      p.fill((x, y) => {
        const v = a(x, y) * 0.6 + b(x, y) * 0.4;
        if (v < 0.36 && r() < 0.82) return [0, 0, 0, 0]; // すき間を 本家なみに 多く（78 章）
        const nearHole = a(x, y + 1) * 0.6 + b(x, y + 1) * 0.4 < 0.36 ? -0.12 : 0; // すき間の上は 影で こく
        // 葉のかたまりを丸くふくらんで見せる（45 の 2章）：まん中が明るく、まわりが暗い
        const lit = a(x - 1, y - 1) < a(x, y) ? 0.1 : -0.05;
        const puff = 0.12 - (Math.hypot(x - 7.5, y - 7.5) / 10.6) * 0.24;
        return pal(['#285f1e', '#2f6b23', '#37792b', '#3f8a30', '#4a9737', '#57a840', '#66b84a'], Math.max(0, Math.min(0.99, v * 0.7 + 0.15 + lit + puff + nearHole + (r() - 0.5) * 0.08)));
      });
      break;
    }
    case 'sand': {
      // 砂：風のもよう（ななめのゆるい波）＋細かい粒
      const a = tileNoise(r, 4);
      p.fill((x, y) => {
        const wave = Math.sin((x * 0.6 + y) * 0.9 + a(x, y) * 4) * 0.5 + 0.5;
        return pal(['#cfb980', '#d9c58d', '#e2d29b', '#eadca8', '#f1e4b4'], wave * 0.55 + a(x, y) * 0.25 + r() * 0.2);
      });
      break;
    }
    case 'gravel': {
      // 砂利：小さな石ころ。石ごとに色をかえ、すき間は暗く、上側を明るく
      const st = stones(r, 16);
      const cols = ['#8a8580', '#6f6a66', '#a19c96', '#7d746c', '#968c84'];
      const pick: string[] = [];
      for (let i = 0; i < 16; i++) pick.push(cols[Math.floor(r() * cols.length)]);
      p.fill((x, y) => {
        const c = st(x, y);
        if (c.d2 - c.d1 < 0.7) return hex('#4f4a46');
        return shade(vary(hex(pick[c.id]), r, 0.05), c.dy < -0.8 ? 1.15 : c.dy > 1 ? 0.88 : 1);
      });
      break;
    }
    case 'water': p.fill((x, y) => vary(hex((x + y * 2) % 7 === 0 ? '#5b8ff0' : '#3d6fd6', 190), r, 0.04)); break;
    case 'coal_ore':
      paint('stone', p, r);
      for (let i = 0; i < 5; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#26262a')); p.px(cx + 1, cy, hex('#36363b')); p.px(cx, cy + 1, hex('#36363b')); }
      break;
    case 'iron_ore':
      paint('stone', p, r);
      for (let i = 0; i < 5; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#d9a777')); p.px(cx + 1, cy, hex('#c08a5a')); p.px(cx, cy + 1, hex('#e6bc90')); }
      break;
    // 鉱石と鉱脈の岩（18 の 1〜2章。すべてオリジナルの絵）
    case 'copper_ore':
      paint('stone', p, r);
      for (let i = 0; i < 6; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#e07a45')); p.px(cx + 1, cy, hex('#3fa58a')); p.px(cx, cy + 1, hex('#c35f2f')); }
      break;
    case 'gold_ore':
      paint('stone', p, r);
      for (let i = 0; i < 5; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#ffe066')); p.px(cx + 1, cy, hex('#e3b21e')); p.px(cx, cy + 1, hex('#fff3b0')); }
      break;
    case 'crystal_ore':
      paint('stone', p, r);
      for (let i = 0; i < 4; i++) { const cx = 3 + Math.floor(r() * 10), cy = 3 + Math.floor(r() * 10); p.px(cx, cy, hex('#7fd7ff')); p.px(cx + 1, cy, hex('#3a8fe0')); p.px(cx, cy + 1, hex('#3a8fe0')); p.px(cx + 1, cy + 1, hex('#d6f4ff')); }
      break;
    case 'red_granite': p.fill(() => vary(hex(r() < 0.25 ? '#c98a70' : r() < 0.5 ? '#9d5b45' : '#b4705a'), r, 0.08)); break;
    case 'gray_tuff': p.fill(() => vary(hex(r() < 0.3 ? '#6f7268' : '#5d6058'), r, 0.1)); p.fill(() => (r() < 0.05 ? hex('#8c8f84') : null)); break;
    case 'raw_iron_block': p.fill(() => vary(hex(r() < 0.4 ? '#c99c74' : '#a87b55'), r, 0.12)); break;
    case 'raw_copper_block': p.fill(() => vary(hex(r() < 0.4 ? '#d97a4a' : '#b75a30'), r, 0.12)); p.fill(() => (r() < 0.06 ? hex('#3fa58a') : null)); break;
    // かまど（19 の 4章）：丸石の箱、正面に焚き口
    case 'furnace_top': paint('cobblestone', p, r); p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#4a4a4f') : null)); break;
    case 'furnace_front':
      paint('cobblestone', p, r);
      p.fill((x, y) => (x >= 4 && x <= 11 && y >= 8 && y <= 13 ? hex(y >= 11 ? '#ff8a2a' : '#1d1d20') : x >= 3 && x <= 12 && y === 7 ? hex('#5a5a60') : null));
      break;
    // 畑と作物・草（21 の 3章）。植物は透ける部分のある絵（すき間は描かない）
    case 'farmland': p.fill((x, y) => vary(hex(y % 4 === 0 ? '#4a2f1a' : '#6b4527'), r, 0.12)); break;
    // ニンジン・ジャガイモ・ビーツ（64 章）：葉っぱが育ち、最後に根の頭が見える
    case 'carrot_a': case 'carrot_b': case 'carrot_c': case 'carrot_d':
    case 'potato_a': case 'potato_b': case 'potato_c': case 'potato_d':
    case 'beetroot_a': case 'beetroot_b': case 'beetroot_c': case 'beetroot_d': {
      const kind = name.split('_')[0], stage = 'abcd'.indexOf(name.slice(-1));
      const top = 15 - (3 + stage * 2);
      const leaf = kind === 'beetroot' ? ['#4f9a2a', '#8a2a3a'] : kind === 'potato' ? ['#5aa834', '#3e8a24'] : ['#62b43a', '#4a9a2a'];
      const root = kind === 'carrot' ? '#e8781e' : kind === 'potato' ? '#c8a060' : '#8a1a2a';
      p.fill((x, y) => {
        if (stage === 3 && y >= 13 && x % 5 >= 1 && x % 5 <= 3) return hex(root);
        return (x % 5 === 2 || (x % 5 === 1 && y > top + 2) || (x % 5 === 3 && y > top + 1)) && y >= top && y < (stage === 3 ? 13 : 16) ? hex(leaf[(x + y) % 2]) : null;
      });
      break;
    }
    case 'wheat_a': case 'wheat_b': case 'wheat_c': case 'wheat_d': {
      const stage = 'abcd'.indexOf(name.slice(-1));
      const top = 15 - (4 + stage * 3);
      const col = stage < 3 ? ['#7ccf3f', '#4f9a2a'] : ['#d9b43c', '#b08a22'];
      p.fill((x, y) => (x % 3 === 1 && y >= top ? hex(y < top + 3 && stage === 3 ? '#e8c860' : col[(x + y) % 2]) : null));
      break;
    }
    case 'tall_grass': p.fill((x, y) => ((x * 5 + 3) % 4 === 0 && y >= 4 + ((x * 7) % 6) ? hex((x + y) % 2 ? '#6bbf3a' : '#4e9a2c') : null)); break;
    // たいまつ（22 の 2章）：まん中2列が持ち手、上に炎
    case 'torch': p.fill((x, y) => (x === 7 || x === 8 ? (y >= 8 ? hex(y % 3 ? '#7a5633' : '#5e3f22') : y >= 6 ? hex(x === 7 ? '#ffe070' : '#ffb030') : null) : null)); break;
    case 'torch_top': p.fill((x, y) => (x >= 7 && x <= 8 && y >= 7 && y <= 8 ? hex('#fff0a0') : null)); break;
    // わらのベッド：わらの黄色、頭の側に白い枕
    case 'bed_top': p.fill((x, y) => (y <= 4 && x >= 2 && x <= 13 ? vary(hex('#f4f0e4'), r, 0.04) : vary(hex((x + y * 3) % 5 ? '#e3c25a' : '#c9a23e'), r, 0.08))); break;
    case 'bed_side': p.fill((x, y) => (y < 7 ? null : y < 11 ? vary(hex('#e3c25a'), r, 0.08) : vary(hex(x === 0 || x === 15 ? '#5e3f22' : '#8d6639'), r, 0.06))); break;
    // 木のドア（23 の 2章）：縦の板、上に小さな窓、取っ手
    case 'ladder': p.fill((x, y) => (x === 2 || x === 3 || x === 12 || x === 13 ? vary(hex(x === 2 || x === 12 ? '#6b4a2a' : '#8a6238'), r, 0.06) : x > 3 && x < 12 && (y % 4 === 1 || y % 4 === 2) ? vary(hex(y % 4 === 1 ? '#9a7044' : '#6b4a2a'), r, 0.05) : null)); break;
    case 'door': p.fill((x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? hex('#5e3f22') : y >= 2 && y <= 5 && x >= 4 && x <= 11 ? hex('#bfe4f0', 200) : x === 12 && (y === 9 || y === 10) ? hex('#d6d6dc') : vary(hex(x % 4 === 0 ? '#7a5633' : '#9a7044'), r, 0.06))); break;
    // 強化台（27 の 2章）：上は青晶石の模様、横は濃い木に紫の線
    case 'enhance_top': p.fill((x, y) => { const cx = Math.abs(x - 7.5), cy = Math.abs(y - 7.5); return cx + cy < 5 ? hex((x + y) % 3 ? '#48c8ff' : '#a8ecff') : x === 0 || y === 0 || x === 15 || y === 15 ? hex('#2a1f3d') : vary(hex('#4a3660'), r, 0.06); }); break;
    case 'enhance_side': p.fill((x, y) => (y < 3 ? vary(hex('#4a3660'), r, 0.06) : y === 3 || y === 12 ? hex('#b47cff') : vary(hex(x % 4 === 0 ? '#5e3f22' : '#7a5633'), r, 0.06))); break;
    case 'glass': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#cfe9f2') : x === y + 3 || x === y + 4 ? hex('#ffffff', 140) : [0, 0, 0, 0])); break;
    // 新しい鉱石（32 の 2章。すべてオリジナルの絵）
    case 'tin_ore': paint('stone', p, r); for (let i = 0; i < 6; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#c8ccd4')); p.px(cx + 1, cy, hex('#9aa0aa')); p.px(cx, cy + 1, hex('#e4e8ee')); } break;
    case 'zinc_ore': paint('stone', p, r); for (let i = 0; i < 6; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#8fa8b8')); p.px(cx + 1, cy, hex('#c9b27a')); p.px(cx, cy + 1, hex('#6f8898')); } break;
    case 'quartz_ore': paint('stone', p, r); for (let i = 0; i < 4; i++) { const cx = 2 + Math.floor(r() * 11), cy = 3 + Math.floor(r() * 10); for (let k = 0; k < 3; k++) p.px(cx + (k === 1 ? 1 : 0), cy - k, hex(k === 2 ? '#ffffff' : '#ece8f4')); } break;
    case 'diamond_ore': paint('stone', p, r); for (let i = 0; i < 4; i++) { const cx = 3 + Math.floor(r() * 10), cy = 3 + Math.floor(r() * 10); p.px(cx, cy, hex('#f0ffff')); p.px(cx + 1, cy, hex('#8ff0f8')); p.px(cx, cy + 1, hex('#5fd8e8')); p.px(cx + 1, cy + 1, hex('#bff8ff')); } break;
    case 'mithril_ore': paint('stone', p, r); for (let i = 0; i < 5; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#f4f8ff')); p.px(cx + 1, cy, hex('#b8c8e8')); p.px(cx, cy + 1, hex('#d8e4ff')); } p.fill((x, y) => ((x * 7 + y * 3) % 23 === 0 ? hex('#ffffff') : null)); break;
    case 'kureria_ore': p.fill(() => vary(hex('#4a4a56'), r, 0.1)); for (let i = 0; i < 5; i++) { const cx = 3 + Math.floor(r() * 10), cy = 3 + Math.floor(r() * 10); p.px(cx, cy, hex('#ffffff')); p.px(cx + 1, cy, hex('#c8d8f0')); p.px(cx, cy + 1, hex('#e8f0ff')); p.px(cx + 1, cy + 1, hex('#9fd8ff')); } break;
    case 'orichalcum_ore': paint('sand', p, r); p.fill(() => (r() < 0.3 ? vary(hex('#8c8d90'), r, 0.1) : null)); for (let i = 0; i < 5; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#ff8a4a')); p.px(cx + 1, cy, hex('#e8c050')); p.px(cx, cy + 1, hex('#c85a2a')); } break;
    case 'hihiirokane_ore': p.fill(() => vary(hex('#3a2a28'), r, 0.12)); for (let i = 0; i < 6; i++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); p.px(cx, cy, hex('#ff3a1a')); p.px(cx + 1, cy, hex('#ffb040')); p.px(cx, cy + 1, hex('#ff6a2a')); } break;
    // 遺跡のモチーフ（37 章）
    case 'tower_brick': p.fill((x, y) => { const row = y >> 2, off = row % 2 ? 3 : 0; return (y % 4 === 3 || (x + off) % 6 === 5) ? hex('#121016') : vary(hex((x * 5 + y * 3) % 13 === 0 ? '#3a2a3a' : '#2a2430'), r, 0.1); }); break;
    case 'kinoko_stem': p.fill((x) => vary(hex(x % 5 === 0 ? '#d8d0c0' : '#f0ece0'), r, 0.05)); break;
    case 'kinoko_cap': p.fill(() => vary(hex(r() < 0.12 ? '#f4ecd8' : '#d8c8a0'), r, 0.06)); break;
    // 沈んだ神殿・天空の都（34 章）
    case 'sea_brick': p.fill((x, y) => { const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? hex('#1f5a5a') : vary(hex((x * 3 + y) % 7 === 0 ? '#5fb8a8' : '#3f8a82'), r, 0.08); }); break;
    case 'sky_brick': p.fill((x, y) => { const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? hex('#b8c0d8') : vary(hex('#f0f2fa'), r, 0.04); }); p.fill((x, y) => ((x + y * 5) % 29 === 0 ? hex('#9fd8ff') : null)); break;
    case 'cloud_stone': p.fill(() => vary(hex(r() < 0.5 ? '#e8ecf4' : '#d4dae8'), r, 0.05)); p.fill(() => (r() < 0.06 ? hex('#ffffff') : null)); break;
    case 'kureria_block': p.fill((x, y) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); return d > 6.5 ? hex('#8fa8c8') : vary(hex((x + y) % 4 === 0 ? '#ffffff' : '#d8e4f8'), r, 0.05); }); break;
    // 遺跡と地底都市（31 章）
    case 'ruin_brick': p.fill((x, y) => { const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? hex('#8f8672') : vary(hex('#c9bc98'), r, 0.07); }); break;
    case 'mossy_ruin_brick': paint('ruin_brick', p, r); p.fill((x, y) => (r() < 0.32 + (y > 10 ? 0.25 : 0) ? vary(hex(r() < 0.5 ? '#5f8f3a' : '#4a7a2e'), r, 0.1) : null)); break;
    case 'deep_brick': p.fill((x, y) => { const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? hex('#151a26') : vary(hex('#2c3448'), r, 0.08); }); p.fill(() => (r() < 0.03 ? hex('#3fbfb0') : null)); break;
    case 'ancient_rock': p.fill((x, y) => ((x * 3 + y * 5) % 11 === 0 ? hex('#4ff0e0', 255) : vary(hex(r() < 0.5 ? '#1c1a24' : '#2a2633'), r, 0.15))); break;
    case 'hikari_ishi': p.fill((x, y) => { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); return d < 3 ? hex('#ffffff') : d < 6 ? vary(hex('#9ff8ec'), r, 0.05) : vary(hex('#4fd8c8'), r, 0.08); }); break;
    case 'bedrock': p.fill(() => vary(hex(r() < 0.5 ? '#3a3a3c' : '#56565a'), r, 0.2)); break;
    // 爆弾：黒っぽい樽に色の帯（小=青緑・中=だいだい・大=紫）。本家の赤白の帯模様にしない
    case 'bomb_top': p.fill((x, y) => {
      const d = Math.hypot(x - 7.5, y - 7.5);
      return d < 2 ? hex('#d8c070') : d < 3 ? hex('#5a4a30') : vary(hex('#3a3b40'), r, 0.06);
    }); break;
    case 'bomb_small': case 'bomb_mid': case 'bomb_big': {
      const band = name === 'bomb_small' ? '#2fb5a8' : name === 'bomb_mid' ? '#f0a020' : '#9a4de0';
      const bandH = name === 'bomb_small' ? 2 : name === 'bomb_mid' ? 4 : 6;
      p.fill((x, y) => {
        if (y === 0 || y === 15) return hex('#222326');
        if (Math.abs(y - 7.5) < bandH / 2 + 0.5) return vary(hex(band), r, 0.05);
        return vary(hex(x % 5 === 0 ? '#2c2d31' : '#3a3b40'), r, 0.05);
      });
      // 「！」マーク（大きさで威力がわかる）
      for (let y = 5; y <= 9; y++) if (y !== 9 - 0) p.px(7, y, hex('#ffffff'));
      p.px(7, 11, hex('#ffffff'));
      break;
    }
    case 'table_top': paint('planks', p, r); p.fill((x, y) => (x === 5 || x === 10 || y === 5 || y === 10 ? hex('#5e3f22') : null)); break;
    case 'table_side': paint('planks', p, r); for (let i = 3; i < 13; i++) p.px(i, 3, hex('#4a4a50')); for (let i = 3; i < 13; i++) p.px(8, i, hex('#6b4a2c')); break;
    case 'chest_side': p.fill((x, y) => (y === 6 || y === 7 ? hex('#3b2714') : vary(hex('#9a6a36'), r, 0.06))); p.px(7, 7, hex('#d8d0b0')); p.px(8, 7, hex('#d8d0b0')); break;
    case 'chest_top': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#5a3c1f') : vary(hex('#a3733d'), r, 0.06))); break;
    // 修理台：石の台に鉄の板、横に金づちの印（オリジナル）
    // マグマブロック（17 の 5章）：黒い岩に赤オレンジのひび
    case 'magma': p.fill((x, y) => {
      const crack = (x * 7 + y * 3) % 11 === 0 || (x + y * 5) % 13 === 0 || r() < 0.08;
      return vary(hex(crack ? (r() < 0.5 ? '#ffb02e' : '#ff6a1a') : r() < 0.3 ? '#5a1d10' : '#3a1a14'), r, 0.08);
    }); break;
    // 溶岩（51 の 7章）：明るい橙のうねりに、黄色い明るい筋（オリジナル）
    case 'lava': p.fill((x, y) => {
      const w = Math.sin((x + Math.sin(y * 0.7) * 2.2) * 0.8) + Math.sin((y + Math.cos(x * 0.6) * 2) * 0.9);
      return vary(hex(w > 1.1 ? '#ffd23a' : w > 0.2 ? '#ff9a1e' : w > -0.8 ? '#e8651a' : '#b8401a'), r, 0.04);
    }); break;
    // 黒曜石：黒むらさきの石に、すこし明るいむらさきの欠け（オリジナル）
    case 'obsidian': p.fill(() => vary(hex(r() < 0.1 ? '#3d2a5c' : r() < 0.35 ? '#1a1226' : '#0f0b17'), r, 0.06)); break;
    // 建築ブロック（57 章）。どれもオリジナルの絵
    case 'clay': p.fill((x, y) => vary(hex(((x * 5 + y * 3) % 13 === 0) ? '#8e95a6' : '#a3a9b8'), r, 0.05)); break;
    case 'bricks': p.fill((x, y) => { const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? vary(hex('#b8b0a4'), r, 0.05) : vary(hex(r() < 0.3 ? '#8f3e2c' : '#a64a34'), r, 0.06); }); break;
    case 'stone_bricks': p.fill((x, y) => { const row = y >> 3, off = row % 2 ? 4 : 0; return (y % 8 === 7 || (x + off) % 8 === 7) ? hex('#5c5c62') : (y % 8 === 0 || (x + off) % 8 === 0) ? vary(hex('#9a9aa2'), r, 0.04) : vary(hex('#7f7f86'), r, 0.06); }); break;
    case 'smooth_stone': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15) ? hex('#8a8a90') : vary(hex('#a2a2a8'), r, 0.025)); break;
    case 'sandstone_top': p.fill((x, y) => vary(hex((x === 0 || y === 0 || x === 15 || y === 15) ? '#cfc08a' : '#e0d3a0'), r, 0.04)); break;
    case 'sandstone_side': p.fill((x, y) => vary(hex(y < 3 ? '#e2d6a4' : y === 3 || y === 12 ? '#c4b47c' : y > 12 ? '#d2c48e' : (y % 3 === 0 ? '#d6c892' : '#dccf9a')), r, 0.04)); break;
    case 'wata_block': p.fill((x, y) => { const d = ((x * 7 + y * 11) % 9); return vary(hex(d === 0 ? '#e4e0d8' : d < 3 ? '#fbfaf6' : '#f2efe8'), r, 0.03); }); break;
    // トラップドア（59 章）：板に 四角い穴2つと 鉄の ちょうつがい
    case 'trapdoor': paint('planks', p, r); p.fill((x, y) => ((x >= 3 && x <= 6 || x >= 9 && x <= 12) && (y >= 3 && y <= 6 || y >= 9 && y <= 12) ? hex('#3a2a18', 0) : (y === 0 || y === 15) && (x < 3 || x > 12) ? hex('#6e6e78') : null)); break;
    // 素焼きのテラコッタ（60 章）
    case 'terracotta': p.fill(() => vary(hex('#a8644a'), r, 0.035)); break;
    // 花（60 章）：くき＋花びら（オリジナルのドット絵）
    case 'dandelion': flower(p, '#f0c828', '#f8e070', 'round'); break;
    case 'poppy': flower(p, '#c8281e', '#1a1a1a', 'round'); break;
    case 'cornflower': flower(p, '#3a5ad8', '#7a9af0', 'star'); break;
    case 'allium': flower(p, '#a858d8', '#d8a0f0', 'ball'); break;
    case 'oxeye_daisy': flower(p, '#f4f4f0', '#f0c828', 'star'); break;
    case 'orange_tulip': flower(p, '#e87a1e', '#f8a858', 'cup'); break;
    // 木の種類（62 章）：オークの絵を色がえ。シラカバは白い皮に黒いもよう
    case 'birch_log_side': p.fill((x, y) => { const mark = ((y * 5 + (x >> 2) * 3) % 7 === 0 && x % 4 !== 3) || (y % 6 === 2 && x > 5 && x < 9); return vary(hex(mark ? '#2a2a26' : (x + y) % 5 === 0 ? '#c8c4b4' : '#e4e0d2'), r, 0.03); }); break;
    case 'birch_log_top': paint('log_top', p, r); p.map((c) => tint(c, [216, 200, 150], 0.55)); break;
    case 'birch_planks': paint('planks', p, r); p.map((c) => tint(c, [222, 206, 150], 0.55)); break;
    case 'birch_leaves': paint('leaves', p, r); p.map((c) => (c[3] ? tint(c, [120, 168, 70], 0.45) : c)); break;
    case 'spruce_log_side': paint('log_side', p, r); p.map((c) => tint(c, [58, 38, 22], 0.5)); break;
    case 'spruce_log_top': paint('log_top', p, r); p.map((c) => tint(c, [120, 86, 50], 0.5)); break;
    case 'spruce_planks': paint('planks', p, r); p.map((c) => tint(c, [118, 82, 46], 0.55)); break;
    case 'spruce_leaves': paint('leaves', p, r); p.map((c) => (c[3] ? tint(c, [40, 82, 60], 0.5) : c)); break;
    // 雪・氷・サボテン（62 章）
    case 'snow': p.fill(() => vary(hex(r() < 0.12 ? '#e4ecf4' : '#f8fbff'), r, 0.02)); break;
    case 'snowy_grass_side': { paint('dirt', p, r); for (let x = 0; x < TILE; x++) { const d = 3 + ((x * 7) % 3); for (let y = 0; y < d; y++) p.px(x, y, vary(hex(y === d - 1 ? '#dfe8f0' : '#f6faff'), r, 0.02)); } break; }
    case 'ice': p.fill((x, y) => vary(hex(((x + y * 2) % 11 === 0) ? '#e8f6ff' : (x * 3 - y) % 13 === 0 ? '#8ab8e0' : '#a8d0f0'), r, 0.03)); break;
    case 'cactus_side': p.fill((x, y) => (x === 0 || x === 15 ? null : ((x % 4 === 1) && (y % 4 === 2)) ? hex('#e8e8c0') : vary(hex(x % 4 === 0 ? '#2e6a24' : '#3e8a30'), r, 0.04))); break;
    case 'cactus_top': p.fill((x, y) => (x === 0 || x === 15 || y === 0 || y === 15 ? null : vary(hex(Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) > 5 ? '#2e6a24' : '#4e9a3a'), r, 0.04))); break;
    // スイレンの葉（63 章）：丸い葉に切れこみ
    case 'lily_pad': p.fill((x, y) => { const dx = x - 7.5, dy = y - 7.5; if (dx * dx + dy * dy > 52) return null; if (dx > 0 && Math.abs(dy) < Math.max(0.6, dx * 0.35)) return null; return vary(hex((Math.abs(Math.atan2(dy, dx) * 3) % 1) < 0.15 ? '#3e7a2a' : '#4e9a34'), r, 0.04); }); break;
    // サトウキビ・ケーキ（65 章）
    case 'sugar_cane': p.fill((x, y) => { const col = x % 6; if (col !== 1 && col !== 2 && col !== 4) return null; if (y % 5 === 0) return hex('#7aa850'); return vary(hex(col === 4 ? '#8ac860' : '#a0d870'), r, 0.04); }); break;
    case 'cake_top': p.fill((x, y) => vary(hex(((x * 3 + y * 5) % 11 === 0) ? '#e83a3a' : '#f8f4ec'), r, 0.02)); break;
    case 'cake_side': p.fill((x, y) => (y < 4 ? vary(hex(y === 3 && x % 3 === 0 ? '#f8f4ec' : '#f4f0e8'), r, 0.02) : y === 10 ? hex('#e8d8c0') : vary(hex('#b8743a'), r, 0.05))); break;
    case 'cake_bottom': p.fill(() => vary(hex('#a8642e'), r, 0.04)); break;
    // 70 章：樽・金床・砥石・ランタン・光る石・鉄ブロック（オリジナルの絵）
    case 'barrel_top': p.fill((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d > 7 ? hex('#4a3a2a') : d < 2.5 ? hex('#5a3c1f') : vary(hex((x + y) % 5 === 0 ? '#8a5c30' : '#9a6a38'), r, 0.05); }); break;
    case 'barrel_side': p.fill((x, y) => (y === 2 || y === 13 ? hex('#5a5a62') : x % 4 === 0 ? hex('#6a4626') : vary(hex('#946436'), r, 0.06))); break;
    case 'anvil': p.fill((x, y) => vary(hex((x + y) % 7 === 0 ? '#5a5c64' : '#46484f'), r, 0.05)); break;
    case 'grindstone': p.fill((x, y) => (x < 3 || x > 12 ? vary(hex('#8a6436'), r, 0.05) : vary(hex(y % 3 === 0 ? '#a8a8ac' : '#8e8e94'), r, 0.06))); break;
    case 'lantern': p.fill((x, y) => (y < 2 || y > 13 || x < 2 || x > 13 ? hex('#3a3c44') : (x === 7 || x === 8) && y > 3 && y < 12 ? hex('#fff2a8') : vary(hex('#ffc860'), r, 0.08))); break;
    case 'glowstone': p.fill((x, y) => { const v = Math.sin(x * 1.7 + y * 0.9) + Math.cos(y * 1.3 - x * 0.6); return vary(hex(v > 1 ? '#fff4b0' : v > 0 ? '#f0c860' : '#b07a30'), r, 0.06); }); break;
    case 'rail_ns': case 'rail_ew': case 'gold_rail_ns': case 'gold_rail_ew': case 'rail_ne': case 'rail_nw': case 'rail_se': case 'rail_sw': {
      const gold = name.startsWith('gold'), ew = name.endsWith('_ew'), curve = /_(ne|nw|se|sw)$/.test(name);
      const iron = gold ? '#f2c83a' : '#a8aab2', wood = '#7a5633';
      const cn = name.slice(-2);
      p.fill((x, y) => {
        let u = ew ? y : x, v = ew ? x : y;
        if (curve) {
          // 曲がり：角を中心にした4分の1の円
          const ox = cn.includes('e') ? 15 : 0, oy = cn.includes('n') ? 0 : 15;
          const d = Math.hypot(x - ox, y - oy);
          if (Math.abs(d - 4) < 1 || Math.abs(d - 11) < 1) return hex(iron);
          return Math.round(Math.atan2(y - oy, x - ox) * 6) % 3 === 0 && d > 3 && d < 12 ? hex(wood) : null;
        }
        if (u === 3 || u === 12) return hex(iron);
        if (v % 4 === 1 && u > 1 && u < 14) return hex(gold && v % 8 === 1 ? '#d8303a' : wood);
        return null;
      });
      break;
    }
    // 74 章：レッドストーン（オリジナルの絵）
    case 'redstone_ore': paint('stone', p, r); p.fill((x, y) => ((x * 5 + y * 7) % 13 < 2 && x > 1 && x < 14 && y > 1 && y < 14 ? hex((x + y) % 2 ? '#ff3a2a' : '#a8141a') : null)); break;
    case 'wire_off': case 'wire_on': { const c = name === 'wire_on' ? '#ff2a1a' : '#5a1010'; p.fill((x, y) => ((x >= 6 && x <= 9) || (y >= 6 && y <= 9) ? hex(c) : null)); break; }
    case 'lever_off': case 'lever_on': p.fill((x, y) => (x > 3 && x < 12 && y > 2 && y < 13 ? hex(y < 5 && name === 'lever_on' ? '#ff3a2a' : '#7a7a80') : null)); break;
    case 'rtorch_on': case 'rtorch_off': p.fill((x, y) => (x >= 7 && x <= 8 ? (y < 6 ? hex(name === 'rtorch_on' ? '#ff3a2a' : '#5a1a1a') : y < 16 ? hex('#7a5633') : null) : null)); break;
    case 'rtorch_top_on': case 'rtorch_top_off': p.fill((x, y) => (x >= 7 && x <= 8 && y >= 7 && y <= 8 ? hex(name === 'rtorch_top_on' ? '#ff6a4a' : '#5a1a1a') : null)); break;
    case 'repeater_off': case 'repeater_on': p.fill((x, y) => (x >= 7 && x <= 8 && y > 1 && y < 14 ? hex(name === 'repeater_on' ? '#ff3a2a' : '#6a1a1a') : vary(hex('#b8b8bc'), r, 0.03))); break;
    case 'redstone_block': p.fill((x, y) => vary(hex((x + y) % 5 === 0 ? '#ff5a3a' : '#c81a14'), r, 0.06)); break;
    case 'lamp_off': case 'lamp_on': p.fill((x, y) => (x % 5 === 0 || y % 5 === 0 ? hex('#5a3a20') : vary(hex(name === 'lamp_on' ? '#ffe080' : '#7a5a30'), r, 0.06))); break;
    case 'piston_side': p.fill((x, y) => (y < 4 ? vary(hex('#a3733d'), r, 0.05) : vary(hex('#7a7a80'), r, 0.06))); break;
    case 'piston_face': case 'piston_inner': p.fill((x, y) => (name === 'piston_inner' ? (x > 5 && x < 10 && y > 5 && y < 10 ? hex('#a3733d') : vary(hex('#6a6a70'), r, 0.05)) : x < 1 || y < 1 || x > 14 || y > 14 ? hex('#7a5633') : vary(hex('#b8844a'), r, 0.05))); break;
    case 'sticky_face': p.fill((x, y) => (x > 2 && x < 13 && y > 2 && y < 13 ? vary(hex('#6fd06a'), r, 0.08) : vary(hex('#b8844a'), r, 0.05))); break;
    case 'piston_back': p.fill((x, y) => (x > 5 && x < 10 && y > 5 && y < 10 ? hex('#3a3a40') : vary(hex('#7a7a80'), r, 0.06))); break;
    case 'observer_side': p.fill((x, y) => (y === 7 || y === 8 ? hex('#3a3a40') : vary(hex('#6a6a70'), r, 0.05))); break;
    case 'observer_face': p.fill((x, y) => ((x >= 3 && x <= 6 || x >= 9 && x <= 12) && y >= 6 && y <= 9 ? hex('#1a1a1e') : vary(hex('#5a5a62'), r, 0.05))); break;
    case 'observer_back': p.fill((x, y) => (x >= 6 && x <= 9 && y >= 6 && y <= 9 ? hex('#8a1a1a') : vary(hex('#5a5a62'), r, 0.05))); break;
    case 'hopper': p.fill((x, y) => (x < 2 || x > 13 || y < 2 || y > 13 ? hex('#4a4a50') : vary(hex('#2e2e34'), r, 0.05))); break;
    case 'dispenser_face': case 'dropper_face': paint('cobblestone', p, r); p.fill((x, y) => (name === 'dispenser_face' ? ((x - 7.5) ** 2 + (y - 7.5) ** 2 < 10 ? hex('#1a1a1e') : null) : x > 4 && x < 11 && y > 4 && y < 11 ? hex('#1a1a1e') : null)); break;
    // 75 章：ネザー（オリジナルの絵）
    case 'netherrack': p.fill((x, y) => vary(hex((x * 3 + y * 5) % 7 < 2 ? '#7a2a28' : (x + y) % 5 === 0 ? '#5a1a1a' : '#6a2422'), r, 0.08)); break;
    case 'soul_sand': p.fill((x, y) => { const f = (x % 6 === 2 || x % 6 === 3) && (y % 6 === 2 || y % 6 === 3); return f ? hex('#2a1e16') : vary(hex('#5a4434'), r, 0.08); }); break;
    case 'nether_quartz_ore': paint('netherrack', p, r); p.fill((x, y) => ((x * 7 + y * 3) % 9 < 2 && x > 1 && x < 14 && y > 1 && y < 14 ? hex((x + y) % 2 ? '#f4f0e8' : '#d8d0c4') : null)); break;
    case 'nether_gold_ore': paint('netherrack', p, r); p.fill((x, y) => ((x * 5 + y * 9) % 11 < 2 && x > 1 && x < 14 && y > 1 && y < 14 ? hex('#f2c83a') : null)); break;
    case 'debris_top': p.fill((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return vary(hex(d < 3 ? '#6a4a3a' : d < 5 ? '#4a3228' : '#3a2820'), r, 0.06); }); break;
    case 'debris_side': p.fill((x, y) => vary(hex((y + (x % 3)) % 4 === 0 ? '#2a1c16' : '#4a3228'), r, 0.08)); break;
    case 'nether_bricks': p.fill((x, y) => { const row = y >> 2, off = row % 2 ? 4 : 0; return (y % 4 === 3 || (x + off) % 8 === 7) ? hex('#1a0a0c') : vary(hex('#3a1418'), r, 0.06); }); break;
    // 82 章：宇宙・流れ星・プレゼント
    case 'moon_rock': { const a = tileNoise(r, 4); p.fill((x, y) => pal(['#7a7a80', '#85858c', '#90909a', '#9c9ca4', '#a8a8b0'], a(x, y) * 0.8 + r() * 0.2)); for (let k = 0; k < 3; k++) { const cx = 2 + Math.floor(r() * 12), cy = 2 + Math.floor(r() * 12); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) p.px(cx + dx, cy + dy, hex(dy < 0 || dx < 0 ? '#6a6a70' : '#b4b4bc')); } break; }
    case 'star_ore': paint('moon_rock', p, r); for (const [x, y] of [[4, 4], [11, 6], [6, 11], [12, 12], [2, 9]]) { p.px(x, y, hex('#fff3a0')); p.px(x + 1, y, hex('#ffd23a')); p.px(x, y + 1, hex('#ffd23a')); p.px(x - 1, y, hex('#e8a020')); p.px(x, y - 1, hex('#ffffff')); } break;
    case 'hull_plate': p.fill((x, y) => hex(x % 8 === 0 || y % 8 === 0 ? '#5a6070' : (x % 8 === 1 && y % 8 === 1) || (x % 8 === 6 && y % 8 === 6) ? '#c8d0dc' : y % 8 < 4 ? '#9aa4b4' : '#8a94a4')); break;
    case 'rift': p.fill((x, y) => { const v = Math.sin(x * 1.3 + y * 0.6) * Math.cos(y * 0.9 - x * 0.3); return hex(v > 0.5 ? '#ffffff' : v > 0.1 ? '#c8a0ff' : v > -0.4 ? '#5a2ad0' : '#1a0a40'); }); break;
    case 'meteorite': { const a = tileNoise(r, 3); p.fill((x, y) => pal(['#2a2428', '#3a3236', '#4a4044', '#5a4a48'], a(x, y) * 0.8 + r() * 0.2)); for (let k = 0; k < 4; k++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), hex('#ff8a3a')); break; }
    case 'present_side': p.fill((x, y) => hex(x === 7 || x === 8 ? '#f2d040' : (x + y) % 6 === 0 ? '#e85060' : '#d8303a')); break;
    case 'present_top': p.fill((x, y) => hex(x === 7 || x === 8 || y === 7 || y === 8 ? '#f2d040' : (x + y) % 6 === 0 ? '#e85060' : '#d8303a')); for (const [x, y] of [[5, 5], [10, 5], [5, 10], [10, 10], [6, 6], [9, 6], [6, 9], [9, 9]]) p.px(x, y, hex('#ffe878')); break;
    case 'portal': p.fill((x, y) => { const v = Math.sin(x * 0.9 + y * 0.4) + Math.cos(y * 0.7 - x * 0.5); return hex(v > 0.8 ? '#c070ff' : v > -0.5 ? '#8a30d8' : '#5a1aa0'); }); break;
    case 'wart_0': case 'wart_1': case 'wart_2': case 'wart_3': { const st = Number(name.slice(-1)); p.fill((x, y) => (y > 13 - st * 3 && (x % 4 === 1 || x % 4 === 2) ? hex(st === 3 ? '#c8202a' : '#8a2a2a') : null)); break; }
    case 'brewing': p.fill((x, y) => (y < 3 ? vary(hex('#6a6a70'), r, 0.05) : x === 7 || x === 8 ? hex('#f2c040') : vary(hex('#9a9aa2'), r, 0.05))); break;
    case 'smithing_top': p.fill((x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? hex('#2a2a30') : vary(hex('#4a4a52'), r, 0.06))); break;
    case 'smithing_side': p.fill((x, y) => (y < 4 ? hex('#3a3a42') : y === 9 ? hex('#2a2a30') : vary(hex('#8a5c30'), r, 0.06))); break;
    // 77 章：ジ・エンド（オリジナルの絵）
    case 'end_stone': p.fill((x, y) => vary(hex((x * 7 + y * 3) % 11 < 2 ? '#c8c48a' : '#e4e0a8'), r, 0.06)); break;
    case 'end_stone_bricks': p.fill((x, y) => { const row = y >> 3, off = row % 2 ? 4 : 0; return (y % 8 === 7 || (x + off) % 8 === 7) ? hex('#a8a470') : vary(hex('#e4e0a8'), r, 0.04); }); break;
    case 'purpur': p.fill((x, y) => (x % 8 === 0 || y % 8 === 0 ? hex('#8a5a8a') : vary(hex('#b888b8'), r, 0.05))); break;
    case 'end_rod': p.fill((x, y) => (x >= 7 && x <= 8 ? hex('#fff8f0') : null)); break;
    case 'frame_top': case 'frame_top_eye': p.fill((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return name === 'frame_top_eye' && d < 3 ? hex(d < 1.5 ? '#1a3a2a' : '#3ad08a') : d < 4 ? hex('#1a4a3a') : vary(hex('#4a7a68'), r, 0.06); }); break;
    case 'frame_side': p.fill((x, y) => (y < 4 ? vary(hex('#4a7a68'), r, 0.05) : vary(hex('#e4e0a8'), r, 0.05))); break;
    case 'end_portal': p.fill((x, y) => hex((x * 13 + y * 7) % 17 === 0 ? '#9af0ff' : (x * 5 + y * 11) % 23 === 0 ? '#ffffff' : '#0a1020')); break;
    case 'crystal_glow': p.fill((x, y) => hex((x + y) % 4 === 0 ? '#ffffff' : (x * y) % 3 === 0 ? '#f0a0ff' : '#c060f0')); break;
    case 'dragon_egg': p.fill((x, y) => vary(hex((x * 3 + y) % 7 === 0 ? '#5a2a7a' : '#1a0a24'), r, 0.06)); break;
    case 'chorus': p.fill((x, y) => vary(hex((x + y) % 4 === 0 ? '#8a6a9a' : '#5a3a6a'), r, 0.08)); break;
    case 'shulker_top': p.fill((x, y) => (x < 1 || y < 1 || x > 14 || y > 14 ? hex('#6a4a7a') : vary(hex('#a878b0'), r, 0.05))); break;
    case 'shulker_side': p.fill((x, y) => (y === 6 || y === 7 ? hex('#5a3a6a') : vary(hex('#a878b0'), r, 0.05))); break;
    case 'mossy_stone_bricks': paint('stone_bricks', p, r); p.fill((x, y) => ((x * 3 + y * 5) % 7 < 2 ? vary(hex('#5a7a3a'), r, 0.1) : null)); break;
    case 'emerald_ore': paint('stone', p, r); p.fill((x, y) => ((x * 7 + y * 3) % 11 < 2 && x > 1 && x < 14 && y > 1 && y < 14 ? hex((x + y) % 2 ? '#3ae08a' : '#1a9a5a') : null)); break;
    case 'bookshelf': p.fill((x, y) => { if (y < 2 || y > 13 || y === 7 || y === 8) return vary(hex('#a3733d'), r, 0.05); const cols = ['#a83a3a', '#3a6aa8', '#3a8a4a', '#c8a03a', '#7a4aa0']; return x % 3 === 2 ? hex('#3a2714') : hex(cols[((x / 3) | 0) % 5 + (y > 8 ? 1 : 0) - (y > 8 && ((x / 3) | 0) % 5 === 4 ? 5 : 0)]); }); break;
    case 'painting_back': p.fill((x, y) => vary(hex('#8a6436'), r, 0.06)); break;
    case 'iron_block': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#a8aab2') : vary(hex(y < 3 ? '#f2f3f6' : '#dcdee4'), r, 0.03))); break;
    case 'repair_top': p.fill((x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? hex('#5e5f64') : vary(hex((x + y) % 6 === 0 ? '#c9ccd4' : '#aeb2bb'), r, 0.05))); break;
    case 'repair_side':
      p.fill((x, y) => (y < 3 ? hex('#aeb2bb') : y < 5 ? hex('#4a4b50') : vary(hex('#7d7e82'), r, 0.1)));
      for (let i = 5; i < 12; i++) p.px(8, i, hex('#7a5633'));
      for (let x = 5; x <= 11; x++) { p.px(x, 6, hex('#d6d6dc')); p.px(x, 7, hex('#8f8f99')); }
      break;
    // ---- 87 章：自然と天気 ----
    case 'fire': p.fill((x, y) => { const h = 6 + ((x * 7 + 3) % 5) + (x % 3 === 0 ? 3 : 0); const t = 15 - y; if (t > h) return null; const k = t / h; return hex(k > 0.75 ? '#ffe680' : k > 0.45 ? '#ffaa22' : k > 0.2 ? '#f06a12' : '#c83a0a', 235); }); break;
    case 'cherry_log_side': paint('log_side', p, r); p.map((c) => tint(c, [70, 34, 44], 0.6)); break;
    case 'cherry_log_top': paint('log_top', p, r); p.map((c) => tint(c, [200, 140, 140], 0.45)); break;
    case 'cherry_planks': paint('planks', p, r); p.map((c) => tint(c, [232, 190, 186], 0.6)); break;
    case 'cherry_leaves': paint('leaves', p, r); p.map((c) => (c[3] ? tint(c, [246, 178, 206], 0.75) : c)); break;
    case 'mangrove_log_side': paint('log_side', p, r); p.map((c) => tint(c, [84, 62, 46], 0.5)); break;
    case 'mangrove_log_top': paint('log_top', p, r); p.map((c) => tint(c, [150, 64, 56], 0.55)); break;
    case 'mangrove_planks': paint('planks', p, r); p.map((c) => tint(c, [140, 54, 50], 0.6)); break;
    case 'mangrove_leaves': paint('leaves', p, r); p.map((c) => (c[3] ? tint(c, [90, 140, 40], 0.4) : c)); break;
    case 'mangrove_roots': p.fill((x, y) => ((x + y * 3) % 7 < 2 || (x * 2 - y + 16) % 9 < 2 ? vary(hex('#5c4434'), r, 0.06) : null)); break;
    case 'bamboo': p.fill((x, y) => (x >= 6 && x <= 9 ? (y % 6 === 0 ? hex('#7a9a30') : vary(hex(x === 6 ? '#9cc84a' : x === 9 ? '#6a9a28' : '#86b83c'), r, 0.03)) : (y % 6 === 0 && (x === 10 || x === 11) ? hex('#5e9a2e') : null))); break;
    case 'bamboo_planks': p.fill((x, y) => vary(hex(y % 4 === 3 ? '#a88e3a' : x % 8 === 0 ? '#b8a04a' : '#d8c26a'), r, 0.04)); break;
    case 'pumpkin_top': p.fill((x, y) => { const d = Math.hypot(x - 7.5, y - 7.5); return d < 2 ? hex('#6a5a22') : vary(hex(d < 3 ? '#c86a10' : '#e0861a'), r, 0.04); }); break;
    case 'pumpkin_side': p.fill((x) => vary(hex(x % 4 === 0 ? '#b8600e' : x % 4 === 2 ? '#f0a030' : '#e0861a'), r, 0.04)); break;
    case 'jack_face': paint('pumpkin_side', p, r); p.fill((x, y) => { const eye = (y >= 4 && y <= 6) && ((x >= 3 && x <= 5) || (x >= 10 && x <= 12)) && Math.abs(y - 5) <= (x < 8 ? x - 3 : 12 - x); const mouth = (y === 10 && x >= 3 && x <= 12) || (y === 11 && x >= 4 && x <= 11 && x % 3 !== 0) || (y === 9 && (x === 5 || x === 10)); return eye || mouth ? hex('#ffe066') : null; }); break;
    case 'melon_top': p.fill((x, y) => vary(hex(Math.hypot(x - 7.5, y - 7.5) < 2 ? '#a8b83a' : (x + y) % 5 === 0 ? '#5a8a20' : '#7aa830'), r, 0.04)); break;
    case 'melon_side': p.fill((x, y) => vary(hex((x + Math.floor(Math.sin(y * 0.7) * 1.5)) % 5 < 2 ? '#2e5a14' : '#6a9a28'), r, 0.04)); break;
    case 'stem': p.fill((x, y) => (Math.abs(x - 7.5 - Math.sin(y * 0.6) * 1.2) < 1 && y >= 6 ? hex('#8ab840') : (y === 9 && x >= 9 && x <= 11 ? hex('#7aa834') : null))); break;
    case 'stem_ripe': p.fill((x, y) => (Math.abs(x - 7.5 - Math.sin(y * 0.6) * 1.2) < 1 && y >= 3 ? hex(y < 8 ? '#a8823a' : '#8a9a3a') : ((y === 6 || y === 11) && x >= 9 && x <= 12 ? hex('#7a8a30') : null))); break;
    case 'amethyst_block': p.fill((x, y) => { const t = tileNoise(r, 4)(x, y); return vary(pal(['#5a3a8a', '#7a52b0', '#9a6ad0', '#b88ae8', '#d8b4ff'], t), r, 0.03); }); break;
    case 'budding_amethyst': paint('amethyst_block', p, r); for (const [x, y] of [[3, 4], [11, 3], [7, 9], [2, 12], [12, 12]]) { p.px(x, y, hex('#2a1a44')); p.px(x + 1, y, hex('#f0dcff')); } break;
    case 'amethyst_cluster': p.fill((x, y) => { for (const [cx2, w, top] of [[7.5, 2.2, 1], [4, 1.4, 6], [11.5, 1.5, 5]] as const) { if (y >= top && Math.abs(x - cx2) <= w * (y - top + 2) / (16 - top)) return hex(x < cx2 ? '#e4c4ff' : '#a070e0'); } return null; }); break;
    case 'calcite': p.fill(() => vary(hex(r() < 0.1 ? '#d4d6d2' : '#eceeea'), r, 0.02)); break;
    case 'smooth_basalt': p.fill(() => vary(hex('#4a4a50'), r, 0.05)); break;
    case 'tinted_glass': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#3a2e44') : hex('#2a2230', 200))); break;
    case 'deepslate': p.fill((x, y) => vary(hex(y % 4 === 0 ? '#3c3c42' : (x + y * 3) % 9 === 0 ? '#5a5a62' : '#4a4a52'), r, 0.05)); break;
    case 'deepslate_top': p.fill((x, y) => vary(hex(((x >> 2) + (y >> 2)) % 2 ? '#46464e' : '#505058'), r, 0.06)); break;
    case 'cobbled_deepslate': { const st = stones(r, 9); p.fill((x, y) => { const s2 = st(x, y); return s2.d2 - s2.d1 < 1 ? hex('#26262c') : shade(hex('#4a4a52'), 0.9 + (s2.id % 3) * 0.08 - s2.dy * 0.02); }); break; }
    case 'deepslate_bricks': p.fill((x, y) => { const off = (y >> 2) % 2 ? 4 : 0; return y % 4 === 3 || (x + off) % 8 === 7 ? hex('#26262c') : vary(hex('#4e4e56'), r, 0.05); }); break;
    case 'dripstone_block': p.fill((x, y) => vary(hex((y + (x % 3)) % 4 === 0 ? '#7a5e48' : '#9a7a5e'), r, 0.05)); break;
    case 'pointed_dripstone': p.fill((x, y) => (Math.abs(x - 7.5) <= (16 - y) * 0.22 + 0.3 && y >= 1 ? hex(x < 8 ? '#b8987a' : '#8a6c52') : null)); break;
    case 'powder_snow': p.fill(() => vary(hex(r() < 0.2 ? '#eef4fc' : '#fbfdff'), r, 0.015)); break;
    case 'packed_ice': p.fill((x, y) => vary(hex((x * 3 + y * 5) % 17 === 0 ? '#d8ecff' : '#86b2e2'), r, 0.03)); break;
    case 'kelp': p.fill((x, y) => { const c2 = 7.5 + Math.sin(y * 0.5) * 2; return Math.abs(x - c2) < 1.4 ? hex('#4a7a28') : Math.abs(x - c2 - 2.5) < 1 && y % 5 < 3 ? hex('#5e9a30') : null; }); break;
    case 'coral_red': case 'coral_yellow': case 'coral_blue': { const col = name === 'coral_red' ? '#d8405a' : name === 'coral_yellow' ? '#e8d03a' : '#3a6ae0'; p.fill((x, y) => vary(shade(hex(col), (x * 7 + y * 3) % 5 === 0 ? 0.7 : 1), r, 0.05)); break; }
    case 'coral_fan_red': case 'coral_fan_yellow': case 'coral_fan_blue': { const col = name.endsWith('red') ? '#e0506a' : name.endsWith('yellow') ? '#f0d848' : '#4a7af0'; p.fill((x, y) => { const dx = x - 7.5, dy = 15 - y; return dy > 0 && dy < 13 && Math.abs(dx) < dy * 0.6 && (Math.abs(dx) < 1 || (x + y) % 3 === 0 || dy > 9) ? hex(col) : null; }); break; }
    case 'sponge': p.fill((x, y) => vary(hex((x * 5 + y * 3) % 7 === 0 ? '#a89a2a' : '#d4c844'), r, 0.05)); break;
    case 'wet_sponge': p.fill((x, y) => vary(hex((x * 5 + y * 3) % 7 === 0 ? '#5a6a1a' : '#9aa034'), r, 0.05)); break;
    case 'firefly_bush': p.fill((x, y) => { if ((x * 5 + y * 3) % 23 === 0 && y < 9) return hex('#fff27a'); return y >= 5 && Math.abs(x - 7.5) < (y - 4) * 0.9 && (x + y * 2) % 3 !== 0 ? hex(y > 11 ? '#3e6a22' : '#4e8030') : null; }); break;
    case 'leaf_litter': p.fill((x, y) => { const k = (x * 7 + y * 13) % 11; return k < 4 ? hex(k === 0 ? '#c8862a' : k === 1 ? '#a86a22' : k === 2 ? '#d8a040' : '#8a5a20') : null; }); break;
    // ---- 88〜90 章：作業台・道具・建物 ----
    case 'cauldron_side': p.fill((x, y) => vary(hex(y < 2 || y > 13 ? '#3a3a40' : (x === 0 || x === 15) ? '#2a2a30' : '#4a4a52'), r, 0.05)); break;
    case 'cauldron_bottom': p.fill(() => vary(hex('#3a3a40'), r, 0.05)); break;
    case 'cauldron_top': p.fill((x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? vary(hex('#4a4a52'), r, 0.05) : hex('#1e1e24'))); break;
    case 'cauldron_water_top': p.fill((x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? vary(hex('#4a4a52'), r, 0.05) : vary(hex((x + y) % 5 === 0 ? '#6aa8f0' : '#3a78d8'), r, 0.04))); break;
    case 'composter_side': p.fill((x, y) => vary(hex(x % 5 === 0 || y === 0 || y === 15 ? '#6a4a2a' : '#9a7044'), r, 0.05)); break;
    case 'composter_top': p.fill((x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? vary(hex('#9a7044'), r, 0.05) : vary(hex('#5a3e22'), r, 0.1))); break;
    case 'composter_ready_top': p.fill((x, y) => (x < 2 || y < 2 || x > 13 || y > 13 ? vary(hex('#9a7044'), r, 0.05) : vary(hex((x * 3 + y) % 4 ? '#4a3a1a' : '#e8e0c8'), r, 0.08))); break;
    case 'stonecutter_top': p.fill((x, y) => (y === 7 || y === 8 ? (x > 3 && x < 12 ? hex('#c8c8d0') : vary(hex('#7f7f86'), r, 0.05)) : vary(hex('#8a8a90'), r, 0.05))); break;
    case 'stonecutter_side': p.fill((x, y) => (y < 7 ? null : y < 9 ? hex('#5a5a60') : vary(hex('#7f7f86'), r, 0.05))); break;
    case 'smoker_top': p.fill((x, y) => vary(hex(x % 8 === 0 || y % 8 === 0 ? '#3a3a40' : '#5a5a62'), r, 0.06)); break;
    case 'smoker_side': p.fill((x, y) => (y > 5 && y < 11 && x > 3 && x < 12 ? hex(y > 8 ? '#ff9a2a' : '#2a2a2e') : vary(hex(y < 3 ? '#6a4a2a' : '#5a5a62'), r, 0.06))); break;
    case 'blast_top': p.fill((x, y) => vary(hex((x + y) % 6 === 0 ? '#8a8a92' : '#6a6a72'), r, 0.05)); break;
    case 'blast_side': p.fill((x, y) => (y > 5 && y < 11 && x > 3 && x < 12 ? hex(x % 2 ? '#2a2a2e' : y > 8 ? '#ff7a1a' : '#3a3a40') : vary(hex(y > 13 ? '#4a4a50' : '#8a8a92'), r, 0.05))); break;
    case 'loom_top': p.fill((x, y) => vary(hex(x % 3 === 0 ? '#d8c8a8' : '#a07a4a'), r, 0.04)); break;
    case 'loom_side': p.fill((x, y) => (y < 6 && x > 2 && x < 13 ? hex(x % 2 ? '#e8e0d0' : '#c8b8a0') : vary(hex('#8a6a3a'), r, 0.05))); break;
    case 'lectern_top': p.fill((x, y) => (x > 2 && x < 13 && y > 3 && y < 13 ? hex(x === 7 || x === 8 ? '#8a6a3a' : '#f0e8d0') : vary(hex('#9a7044'), r, 0.05))); break;
    case 'lectern_side': p.fill((x, y) => vary(hex(y % 4 === 0 ? '#6a4a2a' : '#9a7044'), r, 0.05)); break;
    case 'bell': p.fill((x, y) => vary(hex(y < 2 ? '#a8822a' : y > 12 ? '#e8c84a' : x < 5 ? '#f8e070' : '#d8b03a'), r, 0.04)); break;
    case 'scaffold_side': p.fill((x, y) => (x < 2 || x > 13 || y < 2 || y > 13 || Math.abs(x - y) < 1.2 ? vary(hex('#d8c26a'), r, 0.05) : null)); break;
    case 'scaffold_top': p.fill((x, y) => (x < 2 || x > 13 || y < 2 || y > 13 ? vary(hex('#c8b25a'), r, 0.05) : (x + y) % 4 === 0 ? hex('#b8a24a') : null)); break;
    case 'beacon': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#d8f4ff') : x > 4 && x < 11 && y > 4 && y < 11 ? hex((x + y) % 2 ? '#a8ffff' : '#e8ffff') : hex('#5ad8d8', 120))); break;
    case 'armor_stand': p.fill((x, y) => ((x === 7 || x === 8) || (y === 3 && x > 2 && x < 13) || (y === 14 && x > 3 && x < 12) ? hex('#a07a4a') : null)); break;
    case 'anchor_side': p.fill((x, y) => vary(hex((x * 3 + y) % 7 === 0 ? '#6a2ac8' : '#2a1a3a'), r, 0.06)); break;
    case 'anchor_top_0': p.fill((x, y) => vary(hex(Math.hypot(x - 7.5, y - 7.5) < 4 ? '#1a1024' : '#2a1a3a'), r, 0.06)); break;
    case 'anchor_top_lit': p.fill((x, y) => vary(hex(Math.hypot(x - 7.5, y - 7.5) < 4 ? '#c87aff' : '#2a1a3a'), r, 0.06)); break;
    case 'suspicious_sand': paint('sand', p, r); for (const [x, y] of [[4, 5], [10, 9], [6, 12]]) { p.px(x, y, hex('#9a7a4a')); p.px(x + 1, y, hex('#7a5a2a')); } break;
    case 'suspicious_gravel': paint('gravel', p, r); for (const [x, y] of [[4, 5], [10, 9], [6, 12]]) { p.px(x, y, hex('#c8a86a')); p.px(x + 1, y, hex('#8a6a3a')); } break;
    case 'note_block': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#5a3a22') : ((x === 10 && y >= 4 && y <= 10) || (y === 4 && x >= 10 && x <= 12) || (Math.hypot(x - 8.5, y - 10.5) < 1.6)) ? hex('#2a1a0a') : vary(hex('#8a5a32'), r, 0.05))); break;
    case 'jukebox_side': p.fill((x, y) => vary(hex(x === 0 || x === 15 ? '#4a2e1a' : '#7a4e2a'), r, 0.05)); break;
    case 'jukebox_top': p.fill((x, y) => (y === 7 || y === 8 ? (x > 2 && x < 13 ? hex('#1a1a1a') : hex('#4a2e1a')) : vary(hex('#7a4e2a'), r, 0.05))); break;
    case 'flower_pot': p.fill((x, y) => vary(hex(y < 2 ? '#8a3e22' : '#a84e2e'), r, 0.05)); break;
    case 'gold_block': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#c89a1a') : vary(hex(y < 3 ? '#fff0a0' : '#f4d03a'), r, 0.03))); break;
    case 'diamond_block': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#3ab8b0') : vary(hex(y < 3 ? '#d8fff8' : '#7aeee4'), r, 0.03))); break;
    case 'emerald_block': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#1a8a3a') : vary(hex((x + y) % 4 === 0 ? '#7af0a0' : '#3ad86a'), r, 0.03))); break;
    case 'copper_block': p.fill((x, y) => vary(hex((x * 3 + y * 5) % 9 === 0 ? '#f0a070' : '#c8704a'), r, 0.04)); break;
    case 'netherite_block': p.fill((x, y) => vary(hex(x % 5 === 0 || y % 5 === 0 ? '#2a2628' : '#4a4446'), r, 0.04)); break;
    case 'prismarine': p.fill((x, y) => { const t = tileNoise(r, 4)(x, y); return vary(pal(['#3a7a6a', '#4a9a84', '#5ab09a', '#6ac0aa'], t), r, 0.03); }); break;
    case 'prismarine_bricks': p.fill((x, y) => { const off = (y >> 3) % 2 ? 4 : 0; return y % 8 === 7 || (x + off) % 8 === 7 ? hex('#2a5a4a') : vary(hex('#6ab0a0'), r, 0.04); }); break;
    case 'dark_prismarine': p.fill((x, y) => (y % 8 === 7 || x % 8 === 7 ? hex('#1a3a32') : vary(hex('#2e5e50'), r, 0.04))); break;
    case 'sea_lantern': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#8ac8b8') : vary(hex((x + y) % 3 ? '#e8fff8' : '#c8f0e8'), r, 0.03))); break;
    case 'tuff_bricks': p.fill((x, y) => { const off = (y >> 2) % 2 ? 4 : 0; return y % 4 === 3 || (x + off) % 8 === 7 ? hex('#4a4a44') : vary(hex('#6e6e66'), r, 0.05); }); break;
    case 'trial_spawner': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 || x % 5 === 0 || y % 5 === 0 ? hex('#3a3a40') : x > 4 && x < 11 && y > 4 && y < 11 ? hex('#e8a03a', 200) : hex('#c8702a', 90))); break;
    case 'vault': p.fill((x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? hex('#4a4a52') : Math.hypot(x - 7.5, y - 7.5) < 3 ? hex('#5af0f0') : vary(hex('#7a7a84'), r, 0.05))); break;
    case 'blackstone': p.fill(() => vary(hex(r() < 0.15 ? '#3a3440' : '#2a2630'), r, 0.06)); break;
    case 'pblackstone_bricks': p.fill((x, y) => { const off = (y >> 2) % 2 ? 4 : 0; return y % 4 === 3 || (x + off) % 8 === 7 ? hex('#1a1820') : vary(hex('#3a3442'), r, 0.04); }); break;
    case 'gilded_blackstone': paint('blackstone', p, r); for (let i = 0; i < 14; i++) p.px(Math.floor(r() * 16), Math.floor(r() * 16), hex('#f0c83a')); break;
    case 'dark_planks': paint('planks', p, r); p.map((c) => tint(c, [62, 42, 24], 0.65)); break;
    default:
      if (name.startsWith('crack')) {
        const stage = Number(name.slice(5));
        p.fill(() => [0, 0, 0, 0]);
        const cr = makeRng('crack');
        const lines = 2 + stage * 2;
        for (let l = 0; l < lines; l++) {
          let x = 8, y = 8;
          const len = 3 + stage;
          const ang = cr() * Math.PI * 2;
          for (let k = 0; k < len; k++) {
            x += Math.cos(ang) + (cr() - 0.5);
            y += Math.sin(ang) + (cr() - 0.5);
            p.px(Math.round(x), Math.round(y), [20, 20, 20, 220]);
          }
        }
      }
  }
}

/** アトラス画像を作る（ブラウザでのみ動く） */
/** アトラスの1ドットが、画面用の絵の何ドットになるか（画質「中」「高」は 2＝32×32） */
export const TEX_SCALE = QUALITY.texScale;

export function buildAtlasCanvas(scale = TEX_SCALE): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = COLS * TILE;
  cv.height = ROWS * TILE;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(cv.width, cv.height);
  TILE_NAMES.forEach((name, i) => {
    const p = new Painter(img, (i % COLS) * TILE, Math.floor(i / COLS) * TILE);
    paint(name, p, makeRng('tex:' + name));
  });
  ctx.putImageData(img, 0, 0);
  return scale > 1 ? refine(img, scale) : cv;
}

// 細かい絵（28 の 2章、42 の 1章）：16×16 の絵を「Scale2x」で 2倍ずつ広げる（k＝2 なら 32、4 なら 64）。
// Scale2x はドットの形を見て、ななめのふちをなめらかにする広げ方（ぼかさないのでドットの感じは残る）。
// そのあと ①細かい「ざらつき」を2段の大きさでつける ②面の上と左のふちを明るく、下と右を暗くして角を立てる
const NO_BEVEL = new Set<string>(['sugar_cane', 'carrot_a', 'carrot_b', 'carrot_c', 'carrot_d', 'potato_a', 'potato_b', 'potato_c', 'potato_d', 'beetroot_a', 'beetroot_b', 'beetroot_c', 'beetroot_d', 'ladder', 'water', 'glass', 'leaves', 'birch_leaves', 'spruce_leaves', 'cactus_side', 'cactus_top', 'lily_pad', 'torch', 'torch_top', 'tall_grass', 'wheat_a', 'wheat_b', 'wheat_c', 'wheat_d', 'door', 'bed_side', 'fire', 'cherry_leaves', 'mangrove_leaves', 'mangrove_roots', 'bamboo', 'stem', 'stem_ripe', 'amethyst_cluster', 'pointed_dripstone', 'kelp', 'coral_fan_red', 'coral_fan_yellow', 'coral_fan_blue', 'firefly_bush', 'leaf_litter', 'tinted_glass', 'scaffold_side', 'scaffold_top', 'armor_stand', 'beacon', 'banner_white', 'banner_white_mark', 'banner_red', 'banner_red_mark', 'banner_orange', 'banner_orange_mark', 'banner_yellow', 'banner_yellow_mark', 'banner_green', 'banner_green_mark', 'banner_blue', 'banner_blue_mark', 'banner_purple', 'banner_purple_mark', 'banner_black', 'banner_black_mark']);
/** なめらかにしない絵（ひびは形が細かいので、そのまま広げる） */
const NO_SMOOTH = (name: string) => !B.graphics.texSmooth || name.startsWith('crack') || name.endsWith('leaves');

/** 94 章：決まった乱数（場所が同じなら いつも同じ 0〜1） */
export function hash2(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 94 章：絵の名前から 材質の なかま（細かいもようの つけ方）を決める */
export function family(name: string): string {
  if (/water|lava|glass|torch|fire|portal|crack|cloud|sky|banner|beacon|scaffold|armor_stand|kelp|coral_fan|_leaves$|^leaves$|flower|tulip|poppy|daisy|dandelion|cornflower|allium|wheat|carrot|potato|beetroot|stem|sapling|tall_grass|cane|ladder|door|rail|lily|firefly|leaf_litter/.test(name)) return '';
  if (/ore|amethyst|diamond|emerald|lapis|quartz|crystal|prismarine|sea_lantern|gilded/.test(name)) return 'gem';
  if (/gold_block|iron_block|copper|netherite|cauldron|anvil|hull|bell|lantern/.test(name)) return 'metal';
  if (/wata|wool|terracotta|concrete_|carpet|bed_/.test(name)) return 'cloth';
  if (/log_side|_log$|bark|bamboo$|mangrove_roots/.test(name)) return 'bark';
  if (/planks|bookshelf|crafting|chest|barrel|composter|loom|lectern|note_block|jukebox|fence|trapdoor|log_top/.test(name)) return 'wood';
  if (/grass|moss|mycel|snow_grass|snowy/.test(name)) return 'grass';
  if (/sand|gravel|cpowder|powder_snow|snow$|snow_block/.test(name)) return 'sand';
  if (/dirt|farmland|mud|clay|soul|netherrack|path/.test(name)) return 'soil';
  if (/stone|cobble|deepslate|brick|andesite|granite|diorite|tuff|calcite|basalt|blackstone|obsidian|end_|purpur|dripstone|furnace|smoker|blast|bedrock|magma|ice/.test(name)) return 'stone';
  return 'stone';
}

/** 1枚の絵（幅 w・高さ h、RGBA）を Scale2x で 2倍にする */
export function scale2x(src: Uint8ClampedArray, w: number, h: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(w * h * 16);
  const W2 = w * 2;
  const get = (x: number, y: number) => ((Math.min(h - 1, Math.max(0, y)) * w) + Math.min(w - 1, Math.max(0, x))) * 4;
  const same = (a: number, b: number) => src[a] === src[b] && src[a + 1] === src[b + 1] && src[a + 2] === src[b + 2] && src[a + 3] === src[b + 3];
  const put = (x: number, y: number, s: number) => { const o = (y * W2 + x) * 4; out[o] = src[s]; out[o + 1] = src[s + 1]; out[o + 2] = src[s + 2]; out[o + 3] = src[s + 3]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const E = get(x, y), Bv = get(x, y - 1), D = get(x - 1, y), F = get(x + 1, y), H = get(x, y + 1);
    let e0 = E, e1 = E, e2 = E, e3 = E;
    if (!same(Bv, H) && !same(D, F)) {
      if (same(D, Bv)) e0 = D;
      if (same(Bv, F)) e1 = F;
      if (same(D, H)) e2 = D;
      if (same(H, F)) e3 = F;
    }
    put(x * 2, y * 2, e0); put(x * 2 + 1, y * 2, e1); put(x * 2, y * 2 + 1, e2); put(x * 2 + 1, y * 2 + 1, e3);
  }
  return out;
}

function refine(src: ImageData, k: number): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = src.width * k;
  cv.height = src.height * k;
  const ctx = cv.getContext('2d')!;
  const out = ctx.createImageData(cv.width, cv.height);
  const T = TILE * k;
  TILE_NAMES.forEach((name, ti) => {
    const ox = (ti % COLS) * TILE, oy = Math.floor(ti / COLS) * TILE;
    // 1タイルだけ切り出して広げる（となりのタイルの色がまざらないように）
    let tile: Uint8ClampedArray = new Uint8ClampedArray(TILE * TILE * 4);
    for (let y = 0; y < TILE; y++) tile.set(src.data.subarray(((oy + y) * src.width + ox) * 4, ((oy + y) * src.width + ox + TILE) * 4), y * TILE * 4);
    let size = TILE;
    while (size < T) {
      if (NO_SMOOTH(name)) {
        const big = new Uint8ClampedArray(size * size * 16);
        for (let y = 0; y < size * 2; y++) for (let x = 0; x < size * 2; x++) big.set(tile.subarray(((y >> 1) * size + (x >> 1)) * 4, ((y >> 1) * size + (x >> 1)) * 4 + 4), (y * size * 2 + x) * 4);
        tile = big;
      } else tile = scale2x(tile, size, size);
      size *= 2;
    }
    const r = makeRng('fine:' + name);
    const crack = name.startsWith('crack');
    const bevel = !crack && !NO_BEVEL.has(name);
    // 2段の大きさのざらつき：4ドットごとのゆらぎ＋1ドットごとのゆらぎ
    const coarse: number[] = [];
    const cs = Math.max(1, k);
    for (let i = 0; i < (T / cs + 1) ** 2; i++) coarse.push(r() * 2 - 1);
    const edge = Math.max(1, k >> 1);
    // 94 章：きめ細かく。もとの1ドットの中に、材質に合った 細かい もよう と 小さな かげ をつける
    const fam = crack ? '' : family(name);
    const M = B.graphics.fine, sub = T / TILE; // sub＝もとの1ドットが 何ドットになったか
    const lum = (i: number) => tile[i] * 0.3 + tile[i + 1] * 0.59 + tile[i + 2] * 0.11;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const si = (y * T + x) * 4;
      const di = ((oy * k + y) * cv.width + ox * k + x) * 4;
      const a = tile[si + 3];
      let f = 1;
      // 細かいざらつきは「汚れ」に見えるので、ごく弱く（45 の 1章）
      if (!crack && a !== 0) f += coarse[Math.floor(y / cs) * (T / cs + 1) + Math.floor(x / cs)] * 0.012;
      if (bevel && a === 255) {
        if (x < edge || y < edge) f *= 1.05;
        else if (x >= T - edge || y >= T - edge) f *= 0.94;
      }
      if (fam && a !== 0 && sub > 1) {
        const px = x % sub, py = y % sub;
        // ドットの小さなかげ：となりのドットより 明るいドットは 上と左のふちが光り、暗いドットは 下と右に かげ
        if (M.pixelBevel > 0 && x >= sub && y >= sub && x < T - sub && y < T - sub) {
          const me = lum(si), up = lum(si - sub * T * 4), lf = lum(si - sub * 4), dn = lum(si + sub * T * 4), rt = lum(si + sub * 4);
          if (py === 0 && me > up + 6) f *= 1 + M.pixelBevel;
          if (px === 0 && me > lf + 6) f *= 1 + M.pixelBevel * 0.7;
          if (py === sub - 1 && me > dn + 6) f *= 1 - M.pixelBevel;
          if (px === sub - 1 && me > rt + 6) f *= 1 - M.pixelBevel * 0.7;
        }
        // 材質ごとの 細かいもよう
        const h = hash2(x + ti * 977, y), h2 = hash2(y * 7 + ti, Math.floor(x / 2));
        if (fam === 'stone') f *= 1 + (h - 0.5) * M.stone + (h > 0.97 ? M.stone : 0);
        else if (fam === 'soil') f *= 1 + (h - 0.5) * M.soil + (h > 0.92 ? -M.soil : 0);
        else if (fam === 'sand') f *= 1 + (h - 0.5) * M.sand + (h > 0.95 ? M.sand * 0.8 : 0);
        else if (fam === 'wood') f *= 1 + (hash2(ti * 13, y) - 0.5) * M.wood + (h - 0.5) * M.wood * 0.4;
        else if (fam === 'bark') f *= 1 + (hash2(x + ti * 31, ti) - 0.5) * M.wood * 1.2 + (h - 0.5) * M.wood * 0.4;
        else if (fam === 'grass') f *= 1 + (h2 - 0.5) * M.grass + (py === 0 && h > 0.85 ? M.grass * 0.6 : 0);
        else if (fam === 'gem') f *= 1 + (h > 0.985 ? M.sparkle : (h - 0.5) * M.stone * 0.5);
        else if (fam === 'metal') f *= 1 + (hash2(Math.floor((x + y) / 2) + ti, ti) - 0.5) * M.metal + (h > 0.99 ? M.sparkle * 0.6 : 0);
        else if (fam === 'cloth') f *= 1 + ((x + y) % 2 ? 1 : -1) * M.cloth * 0.5 + (h - 0.5) * M.cloth;
      }
      out.data[di] = Math.min(255, tile[si] * f);
      out.data[di + 1] = Math.min(255, tile[si + 1] * f);
      out.data[di + 2] = Math.min(255, tile[si + 2] * f);
      out.data[di + 3] = a;
    }
  });
  ctx.putImageData(out, 0, 0);
  return cv;
}

/** 1タイルを小さな画像として取り出す（ホットバーのアイコン用） */
export function tileDataURL(atlas: HTMLCanvasElement, name: string, size = 48): string {
  const i = tileIndex(name);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const k = atlas.width / (COLS * TILE); // 細かい絵なら 2
  ctx.drawImage(atlas, (i % COLS) * TILE * k, Math.floor(i / COLS) * TILE * k, TILE * k, TILE * k, 0, 0, size, size);
  return cv.toDataURL();
}
