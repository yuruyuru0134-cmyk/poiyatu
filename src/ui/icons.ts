// 道具のアイコン（16×16 ドットをプログラムで描く。すべてオリジナル）
const HANDLE = '#7a5633';
const IRON = '#d6d6dc';
const IRON_D = '#8f8f99';

type Draw = (px: (x: number, y: number, c: string) => void) => void;

const HANDLE_D = '#4e3420';
/** 柄：左下→右上の ななめ1列。明るい木と こい木を くりかえし（巻いた革のように見える） */
const haft = (px: (x: number, y: number, c: string) => void, from: number, to: number, ox = 0) => { for (let i = from; i <= to; i++) px(i + ox, 15 - i, i % 2 ? HANDLE : HANDLE_D); };
/** ななめの向き（右上）と、それに直角な向き */
const DIR = [Math.SQRT1_2, -Math.SQRT1_2], PERP = [Math.SQRT1_2, Math.SQRT1_2];

/** 文字の絵：# 金属 d 金属の影 h 柄 k 柄の こい所 g つば */
const grid = (rows: string[]): Draw => (px) => rows.forEach((row, y) => [...row].forEach((ch, x) => { const c = ch === '#' ? IRON : ch === 'd' ? IRON_D : ch === 'h' ? HANDLE : ch === 'k' ? HANDLE_D : ch === 'g' ? '#5a5a62' : null; if (c) px(x, y, c); }));

const ICONS: Record<string, Draw> = {
  // 79 章のつるはし：柄の先に、弓なりの頭（左は とがり、右は 下へ まがる）
  iron_pickaxe: grid([
    '................',
    '...ddddd........',
    '..d#####dd......',
    '...dddd###d.....',
    '.......dd##d....',
    '........k.##d...',
    '.......h..d##d..',
    '......k....d#d..',
    '.....h.....d##d.',
    '....k.......d#d.',
    '...h........d#d.',
    '..k..........dd.',
    '.h..............',
    'k...............',
  ]),
  iron_hammer: (px) => {
    for (let y = 6; y <= 15; y++) { px(7, y, y % 2 ? HANDLE : HANDLE_D); px(8, y, HANDLE); }
    for (let x = 2; x <= 13; x++) for (let y = 1; y <= 5; y++) px(x, y, x === 2 || x === 13 || y === 5 ? IRON_D : y === 1 ? IRON : (x === 7 || x === 8) && y === 3 ? IRON_D : IRON);
  },
  igniter: (px) => {
    for (let x = 3; x <= 9; x++) for (let y = 7; y <= 13; y++) px(x, y, (x + y) % 3 ? '#6d6e73' : '#55565b');
    for (let x = 10; x <= 13; x++) px(x, 10, IRON_D), px(x, 11, IRON);
    px(11, 5, '#ffd34d'); px(12, 4, '#ff9a2e'); px(13, 6, '#ffd34d'); px(10, 3, '#fff1a8');
  },
  // シャベル：先の丸い さじ形。まん中に すじ
  iron_shovel: (px) => {
    haft(px, 1, 9);
    for (let u = 0; u <= 6; u += 0.25) for (let v = -2.4; v <= 2.4; v += 0.25) {
      if ((v * v) / 5.8 + Math.max(0, u - 3.2) ** 2 / 9 > 1) continue;
      const x = 9.5 + DIR[0] * u + PERP[0] * v, y = 5.5 + DIR[1] * u + PERP[1] * v;
      px(Math.round(x), Math.round(y), Math.abs(v) > 1.6 ? IRON_D : Math.abs(v) < 0.4 && u > 1 ? IRON_D : IRON);
    }
  },
  // 剣：はばのある刃（まん中に みぞ）、つば、巻いた柄、金のつか頭
  iron_sword: (px) => {
    for (let i = 0; i < 9; i++) { px(5 + i, 10 - i, IRON); px(6 + i, 10 - i, i % 2 ? IRON_D : IRON); px(6 + i, 11 - i, IRON); }
    px(14, 1, IRON); px(15, 0, IRON);
    for (let i = 0; i < 5; i++) px(2 + i, 8 + i, '#5a5a62'); // つば
    px(1, 7, '#5a5a62'); px(7, 13, '#5a5a62');
    for (let i = 0; i < 3; i++) px(2 + i, 13 - i, i % 2 ? HANDLE_D : HANDLE), px(3 + i, 13 - i, i % 2 ? HANDLE : HANDLE_D);
    px(1, 14, '#c9a24a'); px(0, 15, '#a8822a');
  },
  // 弓：木の弓と白い弦、にぎりに 布
  bow: (px) => {
    for (let i = 0; i < 14; i++) {
      const x = 3 + Math.round(5 - Math.abs(i - 6.5) * 0.85), y = 1 + i;
      px(x + 4, y, i % 4 === 0 ? '#5e3f22' : '#8d6639');
      if (Math.abs(i - 6.5) < 4) px(x + 5, y, '#6e4a28');
    }
    for (let y = 2; y <= 13; y++) px(6, y, '#e8e8e8');
    for (let y = 6; y <= 9; y++) px(12, y, y % 2 ? '#c84a3a' : '#a83228');
  },
  // 斧：柄の先の かた側に、まっすぐな刃の くさび
  iron_axe: grid([
    '................',
    '.......dd.......',
    '......d##dk.....',
    '.....d####kd....',
    '....d####k##d...',
    '....d###k####d..',
    '.....d#kd###d...',
    '......k..ddd....',
    '.....h..........',
    '....k...........',
    '...h............',
    '..k.............',
    '.h..............',
    'k...............',
  ]),
};


// 木・石の道具は、鉄の道具の絵の色を替えて作る（19 の 2章）
const TIER_COLORS: Record<string, [string, string]> = { wooden: ['#b48a52', '#8a6538'], stone: ['#9a9aa0', '#6e6e75'] };
for (const [pre, [c1, c2]] of Object.entries(TIER_COLORS))
  for (const tool of ['pickaxe', 'axe', 'shovel', 'sword']) {
    const base = ICONS[`iron_${tool}`];
    if (base) ICONS[`${pre}_${tool}`] = (px) => base((x, y, c) => px(x, y, c === IRON ? c1 : c === IRON_D ? c2 : c));
  }
// 素材（19 の 2章）：すべてオリジナルのドット絵
const lump = (a: string, b: string, c: string): Draw => (px) => {
  for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 / 16 + (y - 8) ** 2 / 10 < 1) px(x, y, (x * 3 + y) % 5 === 0 ? c : (x + y) % 3 ? a : b);
};
const ingot = (a: string, b: string): Draw => (px) => {
  for (let y = 6; y <= 10; y++) for (let x = 3 + (10 - y); x <= 12 - (y - 6) + 2; x++) px(x, y, y === 6 ? b : a);
};
Object.assign(ICONS, {
  stick: ((px) => { for (let i = 0; i < 10; i++) px(4 + i, 12 - i, i % 3 ? HANDLE : '#5e3f22'); }) as Draw,
  iron_ingot: ingot('#cfcfd6', '#f4f4f8'),
  copper_ingot: ingot('#d9773f', '#f0a070'),
  gold_ingot: ingot('#e8bd2c', '#fff09a'),
  raw_iron: lump('#c99c74', '#a87b55', '#e6bc90'),
  raw_copper: lump('#d97a4a', '#b75a30', '#3fa58a'),
  raw_gold: lump('#e8bd2c', '#c99a1a', '#fff09a'),
  gunpowder: ((px) => { for (let y = 8; y <= 12; y++) for (let x = 8 - (y - 7); x <= 8 + (y - 7); x++) px(x, y, (x + y) % 3 ? '#6a6a70' : '#4a4a50'); }) as Draw,
  shadow_thread: ((px) => { for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 4; px(Math.round(8 + Math.cos(t) * (2 + a / 10)), Math.round(8 + Math.sin(t) * (2 + a / 10)), a % 4 ? '#7a4fb0' : '#c9a6ff'); } }) as Draw,
  blue_crystal: ((px) => { for (let y = 3; y <= 13; y++) { const w = y < 8 ? y - 3 : 13 - y; for (let x = 8 - w; x <= 8 + w; x++) px(x, y, x < 8 ? '#3a8fe0' : x === 8 ? '#d6f4ff' : '#7fd7ff'); } }) as Draw,
});

// クワ（21 の 3章）：L字の刃
ICONS.iron_hoe = (px) => {
  haft(px, 1, 11);
  for (let x = 6; x <= 13; x++) { px(x, 2, x < 8 ? IRON_D : IRON); px(x, 3, x === 13 ? IRON : IRON_D); }
  px(5, 3, IRON_D); px(5, 4, IRON_D);
};
for (const [pre, [c1, c2]] of Object.entries(TIER_COLORS)) ICONS[`${pre}_hoe`] = (px) => ICONS.iron_hoe((x, y, c) => px(x, y, c === IRON ? c1 : c === IRON_D ? c2 : c));
// 魚（29 の 4章）
const fishIcon = (a: string, b: string): Draw => (px) => { for (let y = 6; y <= 10; y++) for (let x = 3; x <= 11; x++) if ((x - 7) ** 2 / 16 + (y - 8) ** 2 / 4 < 1) px(x, y, a); for (const [x, y] of [[12, 6], [12, 10], [13, 5], [13, 11], [12, 8]]) px(x, y, b); px(5, 7, '#111111'); };
// 食べ物と畑の物（21 章）
const meat = (a: string, b: string, bone: boolean): Draw => (px) => {
  for (let y = 5; y <= 11; y++) for (let x = 3; x <= 11; x++) if ((x - 7) ** 2 / 18 + (y - 8) ** 2 / 9 < 1) px(x, y, (x + y) % 4 ? a : b);
  if (bone) for (let i = 0; i < 4; i++) px(11 + i, 9 + (i >> 1), '#f2ecdc');
};
Object.assign(ICONS, {
  apple: ((px) => { for (let y = 5; y <= 13; y++) for (let x = 3; x <= 12; x++) if ((x - 7.5) ** 2 + (y - 9) ** 2 < 19) px(x, y, x < 6 && y < 9 ? '#ff8a7a' : (x + y) % 5 ? '#d8302a' : '#b01f1a'); px(8, 3, '#5e3f22'); px(8, 4, '#5e3f22'); px(9, 3, '#4caf3a'); px(10, 2, '#4caf3a'); }) as Draw,
  bread: ((px) => { for (let y = 6; y <= 11; y++) for (let x = 2; x <= 13; x++) if ((x - 7.5) ** 2 / 36 + (y - 8.5) ** 2 / 7 < 1) px(x, y, y < 8 ? '#c98a3a' : '#e0a95a'); for (const x of [5, 8, 11]) px(x, 7, '#f3d38c'); }) as Draw,
  raw_moko: meat('#f2a0a0', '#e07c86', true),
  raw_gyu: meat('#d8545a', '#b83a44', false),
  cooked_gyu: meat('#8a4a28', '#6a3418', false),
  raw_wata: meat('#e88a8a', '#cf6a70', true),
  cooked_wata: meat('#9a5a34', '#7a4222', true),
  raw_usa: meat('#f0b0a0', '#d8907e', false),
  cooked_usa: meat('#b0703a', '#8a5226', false),
  raw_sakana: fishIcon('#a7a58f', '#7f7d68'),
  cooked_sakana: fishIcon('#b0783a', '#8a5a26'),
  raw_sake: fishIcon('#d8604a', '#3f6a5a'),
  cooked_sake: fishIcon('#b86a3a', '#8a4a26'),
  fugu: ((px) => { for (let y = 4; y <= 12; y++) for (let x = 4; x <= 12; x++) if ((x - 8) ** 2 + (y - 8) ** 2 <= 16) px(x, y, (x + y) % 3 ? '#e8c84a' : '#d89a2a'); for (const [x, y] of [[8, 2], [8, 14], [2, 8], [14, 8], [4, 4], [12, 12]]) px(x, y, '#f7f2d0'); }) as Draw,
  ikasumi: ((px) => { for (let y = 5; y <= 12; y++) for (let x = 5; x <= 11; x++) if ((x - 8) ** 2 + (y - 9) ** 2 <= 10) px(x, y, '#1a1a24'); px(7, 7, '#5a5a70'); }) as Draw,
  hikari_sumi: ((px) => { for (let y = 5; y <= 12; y++) for (let x = 5; x <= 11; x++) if ((x - 8) ** 2 + (y - 9) ** 2 <= 10) px(x, y, (x + y) % 2 ? '#3fd8c8' : '#8ff8e8'); }) as Draw,
  hane: ((px) => { for (let i = 0; i < 10; i++) { px(4 + i, 13 - i, '#f2f2f2'); px(5 + i, 13 - i, '#d8d8d8'); px(3 + i, 13 - i, i > 2 ? '#e8e8e8' : '#c8c8c8'); } }) as Draw,
  golden_apple: ((px) => { for (let y = 5; y <= 13; y++) for (let x = 3; x <= 12; x++) if ((x - 7.5) ** 2 + (y - 9) ** 2 < 19) px(x, y, x < 6 && y < 9 ? '#fff3a8' : (x + y) % 5 ? '#f2c230' : '#c8951a'); px(8, 3, '#5e3f22'); px(8, 4, '#5e3f22'); px(9, 3, '#4caf3a'); px(10, 2, '#4caf3a'); }) as Draw,
  glass_bottle: ((px) => { for (let y = 2; y <= 4; y++) { px(7, y, '#cfe9f2'); px(8, y, '#9fd0e0'); } for (let y = 5; y <= 13; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 / 14 + (y - 9.5) ** 2 / 20 < 1) px(x, y, x === 4 || x === 11 || y === 13 ? '#8fc4d6' : x < 6 ? '#e8f7fc' : 'rgba(200,235,245,0.55)'); }) as Draw,
  healing_potion: ((px) => { for (let y = 2; y <= 4; y++) { px(7, y, '#cfe9f2'); px(8, y, '#9fd0e0'); } px(7, 1, '#8a5a2b'); px(8, 1, '#8a5a2b'); for (let y = 5; y <= 13; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 / 14 + (y - 9.5) ** 2 / 20 < 1) px(x, y, x === 4 || x === 11 || y === 13 ? '#8fc4d6' : y < 8 ? '#e8f7fc' : x < 6 ? '#ff9ab0' : (x + y) % 4 ? '#e8395a' : '#c22545'); }) as Draw,
  mitsu: ((px) => { for (let y = 5; y <= 12; y++) for (let x = 4; x <= 12; x++) px(x, y, (x + y) % 3 ? '#f2b62e' : '#ffd86a'); }) as Draw,
  kairyu_uroko: ((px) => { for (let y = 3; y <= 13; y++) { const w = Math.max(0, 5 - Math.abs(y - 7)); for (let x = 8 - w; x <= 8 + w; x++) px(x, y, x === 8 - w || y < 5 ? '#9fe0d0' : (x + y) % 3 ? '#1f6f7a' : '#2f8f9a'); } }) as Draw,
  leather: ((px) => { for (let y = 4; y <= 12; y++) for (let x = 3; x <= 12; x++) if (!((x === 3 || x === 12) && (y === 4 || y === 12))) px(x, y, (x + y) % 3 ? '#a8643a' : '#8c4e2a'); }) as Draw,
  wata: ((px) => { for (const [cx, cy, r] of [[6, 8, 3], [10, 7, 3], [8, 10, 3]]) for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) px(x, y, (x + y) % 4 ? '#ffffff' : '#e6e6e0'); }) as Draw,
  usa_foot: ((px) => { for (let y = 5; y <= 12; y++) for (let x = 6; x <= 9; x++) px(x, y, '#c9a27a'); for (const x of [5, 7, 9, 10]) px(x, 4, '#e8d0b0'); px(7, 13, '#8a6a4a'); }) as Draw,
  yoroi_kara: ((px) => { for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) px(x, y, y % 2 ? '#b47d7a' : '#8f5a58'); }) as Draw,
  kame_kara: ((px) => { for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 / 16 + (y - 8) ** 2 / 10 < 1) px(x, y, (x + y) % 3 ? '#3f7a3a' : '#2f5f2b'); }) as Draw,
  ryu_uroko: ((px) => { for (let y = 3; y <= 13; y++) { const w = Math.max(0, 5 - Math.abs(y - 7)); for (let x = 8 - w; x <= 8 + w; x++) px(x, y, x === 8 - w || y < 5 ? '#ff6a5a' : (x + y) % 3 ? '#a8242a' : '#c8343a'); } px(8, 5, '#ffd84a'); }) as Draw,
  cooked_moko: meat('#9a5a32', '#7a4220', true),
  raw_bird: meat('#f6c2b0', '#e8a090', false),
  cooked_bird: meat('#c8843c', '#a0602a', false),
  torch: ((px) => { for (let i = 0; i < 9; i++) px(5 + Math.floor(i / 2), 14 - i, HANDLE), px(6 + Math.floor(i / 2), 14 - i, '#5e3f22'); px(10, 4, '#ffb030'); px(11, 4, '#ffe070'); px(10, 3, '#ffe070'); px(11, 3, '#fff3b0'); px(11, 2, '#ffb030'); }) as Draw,
  wheat: ((px) => { for (let i = 0; i < 3; i++) { const bx = 5 + i * 3; for (let y = 6; y <= 14; y++) px(bx, y, '#b89a3a'); for (let y = 2; y <= 6; y++) px(bx + (y % 2), y, '#e8c85a'); } }) as Draw,
  wheat_seeds: ((px) => { for (const [x, y] of [[5, 7], [9, 6], [7, 10], [11, 10], [4, 11], [9, 12]]) { px(x, y, '#6fa83a'); px(x + 1, y, '#4e8a24'); } }) as Draw,
});

// 鉄の防具（23 の 3章）
const shape = (rows: string[]): Draw => (px) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') px(x, y + 1, ch === '#' ? IRON : ch === 'd' ? IRON_D : '#5a5a62'); }));
Object.assign(ICONS, {
  iron_helmet: shape(['................', '................', '................', '....dddddddd....', '..dd########dd..', '.d##dddddddd##d.', '.d#d########d#d.', '.d#dd#....#dd#d.', '.d#d#......#d#d.', '.dd#d......d#dd.', '..dd........dd..']),
  iron_chestplate: shape(['.##dd......dd##.', '#ddd#d....d#ddd#', '#d###dddddd###d#', '#d############d#', '.dd###d##d###dd.', '..d###d##d###d..', '..d##########d..', '..d#dddddddd#d..', '..d##########d..', '..d###d##d###d..', '..dddddddddddd..']),
  iron_leggings: shape(['................', '..dddddddddddd..', '..d####dd####d..', '..d##########d..', '..dd###dd###dd..', '..d###d..d###d..', '..d###d..d###d..', '..d##dd..dd##d..', '..d###d..d###d..', '..d###d..d###d..', '..d###d..d###d..', '..ddddd..ddddd..']),
  cooking_kit: ((px) => { for (let x = 3; x <= 12; x++) { px(x, 9, '#55565b'); px(x, 10, '#6d6e73'); } for (let x = 4; x <= 11; x++) px(x, 11, '#3d3e42'); for (let x = 12; x <= 14; x++) px(x, 9, HANDLE); for (const x of [5, 8, 11]) { px(x, 13, '#ff9a2e'); px(x, 12, '#ffd34d'); } px(6, 7, '#e8e8e8'); px(9, 6, '#e8e8e8'); }) as Draw,
  bone: ((px) => { for (let i = 0; i < 9; i++) px(4 + i, 11 - i, i % 4 ? '#eee6d2' : '#d8cfb6'); for (const [x, y] of [[3, 11], [4, 12], [3, 12], [12, 3], [12, 2], [13, 3]]) px(x, y, '#f7f2e4'); }) as Draw,
  bone_meal: ((px) => { for (let y = 8; y <= 12; y++) for (let x = 8 - (y - 7); x <= 8 + (y - 7); x++) px(x, y, (x * 3 + y) % 4 ? '#f2eee2' : '#d9d3c2'); }) as Draw,
  bone_club: ((px) => { for (let i = 0; i < 6; i++) px(3 + i, 13 - i, HANDLE); for (let i = 0; i < 7; i++) { px(8 + i, 8 - i, '#eee6d2'); px(9 + i, 8 - i, '#d8cfb6'); } px(14, 1, '#f7f2e4'); px(15, 2, '#f7f2e4'); }) as Draw,
  ladder: ((px) => { for (let y = 1; y <= 14; y++) { px(4, y, '#6b4a2a'); px(5, y, '#8a6238'); px(10, y, '#6b4a2a'); px(11, y, '#8a6238'); if (y % 3 === 2) for (let x = 6; x <= 9; x++) px(x, y, '#9a7044'); } }) as Draw,
  wooden_door: ((px) => { for (let y = 1; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, x === 4 || x === 11 || y === 1 || y === 14 ? '#5e3f22' : y >= 3 && y <= 5 && x >= 6 && x <= 9 ? '#bfe4f0' : x % 3 ? '#9a7044' : '#7a5633'); px(10, 8, '#d6d6dc'); }) as Draw,
  iron_boots: shape(['................', '................', '................', '................', '................', '...dd......dd...', '..d#d......d#d..', '..d#d......d#d..', '..d#dd....dd#d..', '.dd##d....d##dd.', 'd####d....d####d', 'dddddd....dddddd']),
});

// 遺跡と地底都市の物（31 章）
Object.assign(ICONS, {
  ruin_coin: ((px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 21) px(x, y, d > 14 ? '#a8822a' : (x === 7 || x === 8) && y >= 5 && y <= 10 ? '#7a5a18' : '#e8c04a'); } }) as Draw,
  kodai_haguruma: ((px) => { for (let y = 1; y <= 14; y++) for (let x = 1; x <= 14; x++) { const dx = x - 7.5, dy = y - 7.5, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx); const tooth = Math.cos(a * 8) > 0.3; if (d < 2) continue; if (d <= 4.6 || (tooth && d <= 6.6)) px(x, y, d < 3 ? '#8a7a5a' : (x + y) % 3 ? '#b8a070' : '#9a845a'); } }) as Draw,
  shinsou_kessho: ((px) => { for (let y = 2; y <= 13; y++) { const w = y < 6 ? y - 2 : Math.max(0, (13 - y) >> 1); for (let x = 8 - w; x <= 8 + w; x++) px(x, y, x < 8 ? '#2fa8a0' : x === 8 ? '#e0fffa' : '#5ff0e0'); } }) as Draw,
  fuyuseki: ((px) => { for (let y = 4; y <= 11; y++) for (let x = 3; x <= 12; x++) if ((x - 7.5) ** 2 / 20 + (y - 7.5) ** 2 / 12 < 1) px(x, y, y < 6 ? '#f0f8ff' : (x + y) % 3 ? '#a8c8f0' : '#7aa0e0'); for (const x of [5, 8, 11]) px(x, 13, '#cfe4ff'); }) as Draw,
  iseki_compass: ((px) => { for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 34) px(x, y, d > 24 ? '#d9773f' : '#1c2a3a'); } for (let i = 0; i < 4; i++) { px(8, 4 + i, '#4ff0e0'); px(7, 8 + i, '#e8e8e8'); } px(7, 7, '#ffffff'); px(8, 8, '#ffffff'); }) as Draw,
  kussaku_drill: ((px) => { for (let i = 0; i < 5; i++) px(2 + i, 13 - i, HANDLE), px(3 + i, 13 - i, HANDLE); for (let y = 4; y <= 10; y++) for (let x = 5; x <= 9; x++) px(x, y, (x + y) % 3 ? '#d9773f' : '#b75a30'); for (let i = 0; i < 5; i++) for (let k = 0; k <= 4 - i; k++) px(10 + i, 5 + k, (i + k) % 2 ? IRON : IRON_D); px(8, 6, '#b8a070'); px(7, 8, '#b8a070'); }) as Draw,
});

// 新しい鉱石と道具（32 章）
const gem = (a: string, b: string, c: string): Draw => (px) => { for (let y = 3; y <= 13; y++) { const w = y < 7 ? (y - 3) + 2 : Math.max(0, 13 - y); for (let x = 8 - w; x <= 8 + w; x++) px(x, y, y === 3 || x === 8 - w ? c : (x + y) % 3 ? a : b); } };
Object.assign(ICONS, {
  raw_tin: lump('#c8ccd4', '#9aa0aa', '#e4e8ee'),
  tin_ingot: ingot('#c8ccd4', '#eef0f4'),
  raw_zinc: lump('#8fa8b8', '#6f8898', '#c9b27a'),
  zinc_ingot: ingot('#a8bccb', '#dbe6ee'),
  quartz: ((px) => { for (const [bx, h] of [[5, 8], [8, 11], [11, 7]] as const) for (let y = 14 - h; y <= 13; y++) { px(bx, y, '#ece8f4'); px(bx + 1, y, y === 14 - h ? '#ffffff' : '#cfc8dc'); } }) as Draw,
  diamond: gem('#5fd8e8', '#8ff0f8', '#f0ffff'),
  raw_mithril: lump('#d8e4ff', '#b8c8e8', '#ffffff'),
  mithril_ingot: ingot('#d8e4ff', '#ffffff'),
  kureria: gem('#c8d8f0', '#e8f0ff', '#ffffff'),
  raw_orichalcum: lump('#e07a3a', '#e8c050', '#ff9a5a'),
  orichalcum_ingot: ingot('#e8903a', '#ffd070'),
  raw_hihiirokane: lump('#ff3a1a', '#c82a10', '#ffb040'),
  hihiirokane_ingot: ingot('#ff4a20', '#ffb040'),
  bronze_ingot: ingot('#b07a3a', '#d8a868'),
  brass_ingot: ingot('#d8b040', '#fff0a0'),
  steel_ingot: ingot('#9aa4b0', '#d0d8e0'),
});
const recolor = (base: string, c1: string, c2: string): Draw => (px) => ICONS[base]((x, y, c) => px(x, y, c === IRON ? c1 : c === IRON_D ? c2 : c));
ICONS.diamond_pickaxe = recolor('iron_pickaxe', '#8ff0f8', '#3fb8c8');
ICONS.diamond_sword = recolor('iron_sword', '#8ff0f8', '#3fb8c8');
ICONS.mithril_pickaxe = recolor('iron_pickaxe', '#f4f8ff', '#a8b8d8');
ICONS.mithril_sword = recolor('iron_sword', '#f4f8ff', '#a8b8d8');
ICONS.orichalcum_pickaxe = recolor('iron_pickaxe', '#ffb060', '#c86a2a');
ICONS.orichalcum_sword = recolor('iron_sword', '#ffb060', '#c86a2a');
ICONS.hihiirokane_pickaxe = recolor('iron_pickaxe', '#ff5a2a', '#b8200a');
ICONS.hihiirokane_sword = recolor('iron_sword', '#ff5a2a', '#b8200a');
ICONS.bronze_sword = recolor('iron_sword', '#d8a868', '#9a6a30');
ICONS.kureria_hammer = recolor('iron_hammer', '#e8f0ff', '#8fb8e8');
ICONS.sensui_helmet = (px) => { recolor('iron_helmet', '#d9773f', '#b75a30')(px); for (let x = 6; x <= 9; x++) for (let y = 5; y <= 7; y++) px(x, y, '#9fd8ff'); };
ICONS.fuyu_boots = recolor('iron_boots', '#e8f0ff', '#8fa8e0');
ICONS.kureria_sword = recolor('iron_sword', '#ffffff', '#9fc8f0');

ICONS.shinsou_sword = (px) => ICONS.iron_sword((x, y, c) => px(x, y, c === IRON ? '#5ff0e0' : c === IRON_D ? '#2fa8a0' : c));

// 動物と暮らす（35 章）
const bun = (a: string, b: string): Draw => (px) => { for (let y = 6; y <= 12; y++) for (let x = 3; x <= 12; x++) if ((x - 7.5) ** 2 / 25 + (y - 9) ** 2 / 9 < 1) px(x, y, y < 8 ? b : (x + y) % 4 ? a : b); };
ICONS.ikasumi_pan = bun('#2a2a32', '#4a4a52');
ICONS.mitsu_pan = bun('#d8a048', '#ffd060');
ICONS.kura = (px) => { for (let y = 6; y <= 11; y++) for (let x = 3; x <= 12; x++) if (!(y === 6 && (x < 5 || x > 10))) px(x, y, y === 6 || x === 3 || x === 12 ? '#5e3f22' : (x + y) % 3 ? '#8d5a30' : '#7a4a26'); for (let y = 12; y <= 14; y++) { px(4, y, '#5a5a62'); px(11, y, '#5a5a62'); } };
ICONS.bucket = (px) => { for (let y = 5; y <= 13; y++) { const w = 5 - Math.floor((y - 5) / 3); for (let x = 8 - w; x <= 7 + w; x++) px(x, y, x === 8 - w || x === 7 + w || y === 13 ? IRON_D : y === 5 ? '#3a3a40' : IRON); } for (let x = 4; x <= 11; x++) px(x, 2 + Math.round(Math.abs(x - 7.5) * 0.4), '#8f8f99'); };
ICONS.milk_bucket = (px) => { ICONS.bucket(px); for (let x = 4; x <= 11; x++) px(x, 5, '#fafaf2'); for (let x = 5; x <= 10; x++) px(x, 6, '#f0f0e8'); };
ICONS.hasami = (px) => { for (let i = 0; i < 7; i++) { px(8 + i, 7 - i, IRON); px(8 + i, 9 + i, IRON_D); } for (const [cx, cy] of [[4, 5], [4, 11]]) for (let a = 0; a < 8; a++) px(Math.round(cx + Math.cos(a * Math.PI / 4) * 2), Math.round(cy + Math.sin(a * Math.PI / 4) * 2), '#c83a3a'); px(7, 8, '#3a3a40'); };
ICONS.leather_helmet = recolor('iron_helmet', '#a86a3a', '#7a4a26');
ICONS.leather_chestplate = recolor('iron_chestplate', '#a86a3a', '#7a4a26');
ICONS.leather_leggings = recolor('iron_leggings', '#a86a3a', '#7a4a26');
ICONS.leather_boots = recolor('iron_boots', '#a86a3a', '#7a4a26');
ICONS.yoroi_chest = recolor('iron_chestplate', '#b47d7a', '#8f5a58');
ICONS.kame_helmet = recolor('iron_helmet', '#4f8a3a', '#2f5f2b');
ICONS.ryu_chest = recolor('iron_chestplate', '#c8343a', '#7a1a1e');
ICONS.kairyu_legs = recolor('iron_leggings', '#2f8f9a', '#1f5f6a');
ICONS.hane_boots = recolor('iron_boots', '#f4f4f0', '#c8c8c0');
ICONS.pyon_boots = recolor('iron_boots', '#e8d0b0', '#c9a27a');

// リアルの武器6種（52 の 1章）。どれもオリジナルのドット絵
const GRIP = '#3a2a22';
const GUARD = '#c9a24a';
/** 左下→右上の斜めの刃。from〜to の長さ、太さ w（1 か 2） */
const diag = (px: (x: number, y: number, c: string) => void, from: number, to: number, w: number) => {
  for (let i = from; i <= to; i++) { px(i, 15 - i, IRON); if (w > 1) px(i + 1, 15 - i, i % 3 ? IRON : IRON_D); }
};
ICONS.iron_dagger = (px) => {
  diag(px, 7, 12, 2);
  for (let i = 0; i < 4; i++) px(4 + i, 7 + i, GUARD);
  for (let i = 3; i <= 5; i++) px(i, 15 - i, GRIP);
};
ICONS.iron_katana = (px) => {
  // 少し反った細い刃、丸いつば、黒い柄
  for (let i = 5; i <= 14; i++) { const bow = i > 9 ? 0 : -1; px(i, 15 - i + bow, IRON); px(i, 16 - i + bow, i % 4 ? '#eef0f6' : IRON_D); }
  px(4, 10, GUARD); px(5, 11, GUARD); px(3, 11, GUARD); px(4, 12, GUARD);
  for (let i = 1; i <= 3; i++) px(i, 15 - i, i % 2 ? GRIP : '#d8d0c0');
};
ICONS.iron_rapier = (px) => {
  for (let i = 5; i <= 15; i++) px(i, 15 - i, i % 4 ? IRON : IRON_D);
  // おわんのような つば
  for (const [x, y] of [[2, 9], [3, 9], [4, 9], [5, 10], [6, 11], [6, 12], [6, 13]]) px(x, y, GUARD);
  for (let i = 2; i <= 4; i++) px(i, 15 - i, GRIP);
};
ICONS.iron_spear = (px) => {
  for (let i = 1; i <= 11; i++) px(i, 15 - i, '#8d6639');
  for (const [x, y] of [[12, 3], [13, 2], [14, 1], [12, 2], [13, 3], [11, 3], [12, 4], [13, 1], [14, 2]]) px(x, y, (x + y) % 2 ? IRON : IRON_D);
  px(15, 0, IRON);
};
ICONS.iron_greatsword = (px) => {
  for (let i = 5; i <= 14; i++) { px(i - 1, 15 - i, IRON_D); px(i, 15 - i, IRON); px(i + 1, 15 - i, IRON); px(i + 1, 16 - i, IRON_D); }
  for (let i = 0; i < 7; i++) px(1 + i, 6 + i, GUARD);
  for (let i = 1; i <= 3; i++) px(i, 15 - i, GRIP), px(i + 1, 15 - i, GRIP);
};
ICONS.iron_warhammer = (px) => {
  for (let i = 1; i <= 9; i++) px(i, 15 - i, '#8d6639'), px(i + 1, 15 - i, '#6b4a2c');
  // 柄に直角な四角い頭（両側がたいらな打撃面）
  for (let a = -3; a <= 3; a++) for (let b = -1; b <= 1; b++) {
    const x = 11 + a + b, y = 4 + a - b;
    px(x, y, Math.abs(a) === 3 ? '#6e6e78' : (a + b) % 2 ? IRON : IRON_D);
    px(x + 1, y, Math.abs(a) === 3 ? '#6e6e78' : IRON_D);
  }
};

// 属性の剣（53 章）：刃の色と、まわりのしるし（火の粉・雪の結晶・風のすじ）
ICONS.flame_sword = (px) => { recolor('iron_sword', '#ffb347', '#e0401a')(px); px(12, 6, '#ffe066'); px(9, 2, '#ff7a1a'); px(15, 4, '#ffd23a'); px(10, 0, '#ffe066'); };
ICONS.ice_sword = (px) => { recolor('iron_sword', '#e8fbff', '#7fd0f0')(px); for (const [x, y] of [[11, 7], [13, 7], [12, 6], [12, 8]]) px(x, y, '#bff0ff'); px(8, 1, '#ffffff'); };
ICONS.wind_sword = (px) => { recolor('iron_sword', '#e8ffe8', '#5ac878')(px); for (let i = 0; i < 4; i++) { px(9 + i, 7, '#a8f0c0'); px(11 + i, 9, '#7ad898'); } px(6, 2, '#c8ffd8'); };

// クレリアの防具（52 の 3章。イースへのオマージュ）：銀に うす青。英雄の防具：青い金属に金のふち（オリジナル）
for (const part of ['helmet', 'chestplate', 'leggings', 'boots']) {
  ICONS[`kureria_${part}`] = recolor(`iron_${part}`, '#f2f6ff', '#9fc8f0');
  ICONS[`eiyu_${part}`] = (px) => ICONS[`iron_${part}`]((x, y, c) => px(x, y, c === IRON ? '#e8c04a' : c === IRON_D ? '#3a6ad0' : c));
}
// 英雄のよろいの胸に、オリジナルの「星と翼」のしるし
const eiyuChest = ICONS.eiyu_chestplate;
ICONS.eiyu_chestplate = (px) => { eiyuChest(px); px(7, 5, '#fff3b0'); px(8, 5, '#fff3b0'); px(7, 4, '#ffe070'); px(8, 6, '#ffe070'); px(6, 5, '#ffffff'); px(9, 5, '#ffffff'); };
// いにしえの英雄の剣：白銀の刃、金のつば、青い宝石
ICONS.eiyu_sword = (px) => { recolor('iron_sword', '#f4f8ff', '#b8c8e0')((x, y, c) => px(x, y, c === '#5a5a62' ? '#e8c04a' : c)); px(4, 10, '#3a8af0'); px(14, 1, '#ffffff'); px(13, 0, '#fff3b0'); };
// クレリアの剣：魔を払う光（白い光のつぶ）
ICONS.kureria_sword = (px) => { recolor('iron_sword', '#ffffff', '#9fc8f0')(px); px(11, 2, '#e8f4ff'); px(15, 5, '#ffffff'); px(8, 1, '#cfe8ff'); };

// 矢・盾・クロスボウ・トライデント・火打ち石（54 章）。オリジナルのドット絵
ICONS.flint = (px) => { for (let y = 4; y <= 12; y++) for (let x = 4; x <= 11; x++) if (Math.abs(x - 7.5) + Math.abs(y - 8) * 0.8 < 5) px(x, y, (x + y) % 4 ? '#3a3a40' : y < 7 ? '#6a6a74' : '#26262c'); };
ICONS.arrow = (px) => {
  for (let i = 3; i <= 12; i++) px(i, 15 - i, '#8d6639');
  for (const [x, y] of [[12, 2], [13, 2], [13, 3], [12, 1], [14, 1], [13, 1]]) px(x, y, '#d6d6dc');
  for (const [x, y] of [[2, 12], [3, 13], [2, 13], [1, 13], [2, 14], [4, 13]]) px(x, y, '#f2f2f2');
};
ICONS.shield = (px) => {
  for (let y = 1; y <= 14; y++) { const w = y < 10 ? 6 : 6 - (y - 9); for (let x = 8 - w; x <= 7 + w; x++) {
    const edge = x === 8 - w || x === 7 + w || y === 1 || y === 14;
    px(x, y, edge ? '#8f8f99' : (x === 7 || x === 8) ? '#d6d6dc' : (y + Math.floor(x / 3)) % 3 ? '#9a7044' : '#7a5633');
  } }
};
ICONS.crossbow = (px) => {
  for (let i = 3; i <= 13; i++) px(i, 16 - i, '#8d6639');
  for (let i = 0; i < 6; i++) { px(9 + i, 1 + i, '#5e3f22'); px(9 - i, 1 + i, '#5e3f22'); }
  for (let i = 0; i < 6; i++) px(9 - i + i, 1 + i, '#d6d6dc');
  for (let x = 4; x <= 14; x++) px(x, 6, '#e8e8e8');
  px(7, 8, '#8f8f99'); px(8, 8, '#8f8f99');
};
ICONS.trident = (px) => {
  for (let i = 1; i <= 10; i++) px(i, 15 - i, '#3f9a8c');
  for (const [x, y] of [[10, 5], [11, 4], [12, 3], [13, 2], [14, 1], [9, 4], [8, 3], [12, 6], [13, 7], [11, 5], [10, 4], [12, 4]]) px(x, y, '#6fe0d0');
  px(8, 2, '#c8fff6'); px(14, 7, '#c8fff6'); px(15, 0, '#c8fff6');
};

// ハルバード（斧＋槍）と和弓（55 の 3章）
ICONS.iron_halberd = (px) => {
  for (let i = 1; i <= 11; i++) px(i, 15 - i, '#8d6639');
  // 先の とがった穂先
  for (const [x, y] of [[12, 3], [13, 2], [14, 1], [15, 0]]) px(x, y, '#e8e8ee');
  // 右下へ広がる斧の刃（三日月）
  for (const [x, y] of [[11, 5], [12, 5], [13, 5], [12, 6], [13, 6], [14, 6], [13, 7], [14, 7], [12, 4], [14, 5], [15, 6], [15, 7]]) px(x, y, (x + y) % 3 ? IRON : IRON_D);
  // 左上の かぎ爪
  for (const [x, y] of [[10, 2], [9, 1], [10, 3]]) px(x, y, IRON_D);
};
ICONS.yumi = (px) => {
  // 上が長く下が短い（にぎりが下より）。竹の色と白い弦
  for (let y = 0; y <= 15; y++) { const x = 5 + Math.round(Math.sin((y / 15) * Math.PI) * 4); px(x, y, y % 5 === 0 ? '#3a2a1a' : '#c8a060'); }
  for (let y = 0; y <= 15; y++) px(4, y, '#f2f2f2');
  px(8, 10, '#7a2a2a'); px(8, 11, '#7a2a2a'); px(9, 10, '#7a2a2a');
};

// 鎧のいろいろ（55 の 4章）。鉄の防具の形を色がえ＋もよう
const armorSet = (pre: string, names: string[], c1: string, c2: string, deco?: (part: number, px: (x: number, y: number, c: string) => void) => void) => {
  names.forEach((n, i) => {
    const base = ['iron_helmet', 'iron_chestplate', 'iron_leggings', 'iron_boots'][i];
    ICONS[`${pre}_${n}`] = (px) => { ICONS[base]((x, y, c) => px(x, y, c === IRON ? c1 : c === IRON_D ? c2 : c)); deco?.(i, px); };
  });
};
const P4 = ['helmet', 'chestplate', 'leggings', 'boots'];
// 鎖：灰色に、点々の輪
armorSet('chain', P4, '#a8acb4', '#6e727a', (i, px) => { for (let y = 4; y <= 10; y += 2) for (let x = 5; x <= 10; x += 2) px(x, y + (i === 0 ? -1 : 0), '#d8dce4'); });
// 大鎧：黒うるしに赤いひもの横すじ、兜には金の くわがた
armorSet('oyoroi', ['kabuto', 'do', 'haidate', 'suneate'], '#c8303a', '#4a4250', (i, px) => {
  for (let x = 4; x <= 11; x++) { px(x, 6, '#d83a3a'); px(x, 9, '#d83a3a'); }
  if (i === 0) { px(5, 1, '#e8c04a'); px(4, 0, '#e8c04a'); px(10, 1, '#e8c04a'); px(11, 0, '#e8c04a'); }
});
// 板金：明るい銀に光のすじ
armorSet('plate', P4, '#eef0f6', '#9aa0aa', (_i, px) => { px(6, 4, '#ffffff'); px(7, 5, '#ffffff'); });
// バトル：赤黒に とげ
armorSet('battle', P4, '#7a1a1a', '#2a1a1a', (_i, px) => { px(3, 2, '#d8d8e0'); px(12, 2, '#d8d8e0'); px(7, 7, '#ff6a3a'); });
// リフレクトメイル：鏡のような水色に白い光
ICONS.reflect_mail = (px) => { ICONS.iron_chestplate((x, y, c) => px(x, y, c === IRON ? '#e8fcff' : c === IRON_D ? '#6fd0e8' : c)); for (const [x, y] of [[5, 4], [6, 5], [9, 7], [10, 8], [7, 9]]) px(x, y, '#ffffff'); };
ICONS.kusari = (px) => { for (let i = 0; i < 4; i++) { const cx = 4 + i * 2.5, cy = 4 + i * 2.5; for (let a = 0; a < 8; a++) px(Math.round(cx + Math.cos(a * Math.PI / 4) * 2), Math.round(cy + Math.sin(a * Math.PI / 4) * 1.5), i % 2 ? '#8f8f99' : '#d6d6dc'); } };
ICONS.kozane = (px) => { for (let y = 3; y <= 12; y++) for (let x = 5; x <= 10; x++) px(x, y, y % 3 === 0 ? '#b8202a' : (x + y) % 4 ? '#2a2a30' : '#4a4a52'); for (const y of [5, 8, 11]) { px(6, y, '#e8c04a'); px(9, y, '#e8c04a'); } };

// 盾のいろいろ（55 の 5章）
const shieldShape = (inside: (x: number, y: number) => boolean, fill: (x: number, y: number) => string, edge: string): Draw => (px) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!inside(x, y)) continue;
    const e = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    px(x, y, e ? edge : fill(x, y));
  }
};
const round = (r: number) => (x: number, y: number) => (x - 7.5) ** 2 + (y - 7.5) ** 2 <= r * r;
const kite = (x: number, y: number) => y >= 1 && y <= 14 && Math.abs(x - 7.5) <= (y < 6 ? 5.5 : 5.5 - (y - 6) * 0.65);
const rect = (x: number, y: number) => x >= 2 && x <= 13 && y >= 0 && y <= 15;
ICONS.buckler = shieldShape(round(4.6), (x, y) => (x - 7.5) ** 2 + (y - 7.5) ** 2 < 2 ? '#e8e8ee' : (x + y) % 3 ? '#9a7044' : '#7a5633', '#8f8f99');
ICONS.kite_shield = shieldShape(kite, (x, y) => (x === 7 || x === 8 || y === 5) ? '#e8c04a' : y < 5 ? '#2a4a9a' : '#c8ccd4', '#6e727a');
ICONS.pavise = shieldShape(rect, (x, y) => (y === 4 || y === 11) ? '#5a5a62' : (x + y) % 4 ? '#8a6238' : '#6b4a2a', '#4a3020');
ICONS.battle_shield = (px) => { shieldShape(kite, (x, y) => (x + y) % 3 ? '#7a1a1a' : '#4a1010', '#2a1a1a')(px); for (const [x, y] of [[1, 2], [14, 2], [7, 0], [8, 0], [7, 15]]) px(x, y, '#d8d8e0'); px(7, 6, '#ff6a3a'); px(8, 6, '#ff6a3a'); };
ICONS.reflect_shield = (px) => { shieldShape(round(6.8), () => '#bff0ff', '#6fd0e8')(px); for (const [x, y] of [[5, 4], [6, 5], [7, 6], [9, 8], [10, 9]]) px(x, y, '#ffffff'); };
ICONS.eiyu_shield = (px) => { shieldShape(kite, (x, y) => (Math.abs(x - 7.5) < 1 && y > 2 && y < 12) || (y === 6 && x > 3 && x < 12) ? '#e8c04a' : '#3a6ad0', '#e8c04a')(px); px(7, 6, '#fff3b0'); px(8, 6, '#fff3b0'); };
// クレリアの盾：赤い面に 銀のふちと 銀のしるし（79 章で 赤に）
ICONS.kureria_shield = (px) => { shieldShape(round(6.8), (x, y) => { const r = Math.hypot(x - 7.5, y - 7.5); return r > 5.6 ? '#e8eef8' : r < 1.6 ? '#f4f8ff' : (x + y) % 5 === 0 ? '#e0485a' : '#c0202e'; }, '#9aa4b4')(px); for (const [x, y] of [[7, 4], [8, 4], [4, 7], [4, 8], [11, 7], [11, 8], [7, 11], [8, 11]]) px(x, y, '#e8eef8'); px(5, 5, '#ff8a96'); };

// 染料（60 章）：小さなつぼに色の粉
for (const [c, h] of [['white', '#f4f4f0'], ['red', '#b83228'], ['orange', '#e87a1e'], ['yellow', '#f0c828'], ['green', '#4e8a2c'], ['blue', '#2e4aa8'], ['purple', '#7a3aa8'], ['black', '#24242a']] as [string, string][]) {
  ICONS[`dye_${c}`] = (px) => {
    for (let y = 6; y <= 13; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 / 14 + (y - 10) ** 2 / 12 <= 1) px(x, y, y < 8 ? '#e8e2d4' : h);
    for (let x = 5; x <= 10; x++) px(x, 5, '#c8b898');
    px(6, 9, '#ffffff');
  };
}

// 雪玉（63 章）
ICONS.snowball = (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 21) px(x, y, d < 6 && x < 8 && y < 8 ? '#ffffff' : (x + y) % 5 === 0 ? '#d0dcea' : '#eef4fb'); } };

// 作物（64 章）
const blob = (px: (x: number, y: number, c: string) => void, cx: number, cy: number, rx: number, ry: number, c1: string, c2: string) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d <= 1) px(x, y, d > 0.6 ? c2 : c1); }
};
ICONS.carrot = (px) => { for (let i = 0; i < 9; i++) for (let w = -1; w <= 1; w++) if (Math.abs(w) <= (8 - i) / 4) px(4 + i + w, 13 - i + w, i % 3 ? '#e8781e' : '#c85a10'); for (const [x, y] of [[12, 3], [13, 2], [11, 2], [13, 4], [14, 3]]) px(x, y, '#4e9a2c'); };
ICONS.potato = (px) => { blob(px, 7.5, 8, 5, 4, '#d8b070', '#b08a4a'); px(6, 7, '#8a6a3a'); px(9, 9, '#8a6a3a'); };
ICONS.baked_potato = (px) => { blob(px, 7.5, 8, 5, 4, '#e8b85a', '#a8702a'); px(6, 7, '#fff0a0'); px(8, 7, '#fff0a0'); };
ICONS.poisonous_potato = (px) => { blob(px, 7.5, 8, 5, 4, '#a8b860', '#7a8a3a'); px(6, 7, '#4a5a2a'); px(9, 9, '#4a5a2a'); };
ICONS.beetroot = (px) => { blob(px, 7.5, 9, 4.5, 4.5, '#a8203a', '#7a1428'); for (const [x, y] of [[7, 3], [8, 3], [7, 2], [6, 1], [9, 1]]) px(x, y, '#4e9a2c'); px(7, 14, '#7a1428'); };
ICONS.beetroot_seeds = (px) => { for (const [x, y] of [[5, 6], [9, 5], [7, 9], [11, 9], [6, 12], [10, 12]]) { px(x, y, '#b8a070'); px(x + 1, y, '#8a7448'); } };

// 砂糖・卵（65 章）
ICONS.sugar = (px) => { for (let y = 6; y <= 12; y++) for (let x = 3; x <= 12; x++) if (y >= 12 - Math.min(x - 2, 13 - x) * 0.7) px(x, y, (x + y) % 3 ? '#ffffff' : '#e4e8f0'); };
ICONS.egg = (px) => { for (let y = 2; y <= 14; y++) for (let x = 3; x <= 12; x++) { const d = ((x - 7.5) / 4.5) ** 2 + ((y - (y < 8 ? 8 : 8)) / (y < 8 ? 6 : 5.5)) ** 2; if (d <= 1) px(x, y, d > 0.65 ? '#d8c4a0' : x < 7 && y < 7 ? '#fffaf0' : '#f2e6cc'); } };

// 釣り竿と魚（66 章）
ICONS.fishing_rod = (px) => { for (let i = 1; i <= 13; i++) px(i, 15 - i, '#8d6639'); for (let y = 2; y <= 11; y++) px(14, y, '#e8e8e8'); px(14, 12, '#d83030'); px(13, 12, '#d83030'); px(14, 13, '#ffffff'); };
ICONS.tropical_fish = fishIcon('#f08a1e', '#3a6ad0');
ICONS.pufferfish = (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 21) px(x, y, d > 16 && (x + y) % 2 ? '#d8c060' : '#f0d860'); } px(5, 6, '#101010'); px(10, 6, '#101010'); };

export function toolIconURL(key: string, size = 64): string | null {
  return toolIconCanvas(key, size)?.toDataURL() ?? null;
}

type Pix = (string | null)[];
const pixCache = new Map<string, Pix | null>();
/** 描いたまま（影・ふちなし）の 16×16 */
function rawPixels(key: string): Pix | null {
  const d = ICONS[key];
  if (!d) return null;
  const out: Pix = new Array(256).fill(null);
  d((x, y, c) => { if (x >= 0 && x < 16 && y >= 0 && y < 16) out[y * 16 + x] = c; });
  return out;
}
const rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mul = (c: string, k: number) => { const [r, g, b] = rgb(c); return toHex(r * k, g * k, b * k); };

/** 16→32 に 広げる（Scale2x）。ななめの線が なめらかになる（80 章） */
export function scale2x(src: Pix, n = 16): Pix {
  const at = (x: number, y: number) => src[Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))];
  const out: Pix = new Array(n * n * 4).fill(null), m = n * 2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const P = src[y * n + x], A = y > 0 ? at(x, y - 1) : null, B2 = x < n - 1 ? at(x + 1, y) : null, C = x > 0 ? at(x - 1, y) : null, D = y < n - 1 ? at(x, y + 1) : null;
    out[(y * 2) * m + x * 2] = C === A && C !== D && A !== B2 ? A : P;
    out[(y * 2) * m + x * 2 + 1] = A === B2 && A !== C && B2 !== D ? B2 : P;
    out[(y * 2 + 1) * m + x * 2] = D === C && D !== B2 && C !== A ? C : P;
    out[(y * 2 + 1) * m + x * 2 + 1] = B2 === D && B2 !== A && D !== C ? D : P;
  }
  return out;
}

/** 仕上げ（79・80 章）：左上から光が当たる形の 明るい・暗いふち（2段）、材質の 細かいゆらぎ、こい りんかく線 */
export function finishIcon(raw: Pix, fine = false): Pix {
  const n = Math.round(Math.sqrt(raw.length));
  const at = (p: Pix, x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? null : p[y * n + x]);
  const out = raw.slice();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = raw[y * n + x];
    if (!c) continue;
    const tl = !at(raw, x - 1, y) || !at(raw, x, y - 1), br = !at(raw, x + 1, y) || !at(raw, x, y + 1);
    let k = 1;
    if (tl && !br) k = 1.18; else if (br && !tl) k = 0.8;
    else if (fine) {
      // 2段目：ふちの となりも 少しだけ
      const tl2 = !at(raw, x - 2, y) || !at(raw, x, y - 2), br2 = !at(raw, x + 2, y) || !at(raw, x, y + 2);
      if (tl2 && !br2) k = 1.07; else if (br2 && !tl2) k = 0.92;
    }
    if (fine) k *= 1 + (((x * 73856093) ^ (y * 19349663)) % 7 - 3) * 0.008; // 金属・木の 細かい むら
    if (k !== 1) out[y * n + x] = mul(c, k);
  }
  const fin = out.slice();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (out[y * n + x]) continue;
    let dark: string | null = null, lum = 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nb = at(out, x + dx, y + dy);
      if (!nb) continue;
      const [r, g, b] = rgb(nb), l = r * 0.3 + g * 0.59 + b * 0.11;
      if (l < lum) { lum = l; dark = nb; }
    }
    if (dark) fin[y * n + x] = mul(dark, 0.32);
  }
  return fin;
}

/** 仕上げた 32×32 の色（手に持つ物の 立体にも使う。80 章で 16→32） */
export const ICON_RES = 32;
export function toolIconPixels(key: string): Pix | null {
  if (pixCache.has(key)) return pixCache.get(key)!;
  const raw = rawPixels(key);
  const p = raw ? finishIcon(scale2x(raw), true) : null;
  pixCache.set(key, p);
  return p;
}

/** いちばん多い色（防具を 体に着せるときの色。79 章） */
export function iconMainColor(key: string): string | null {
  const raw = rawPixels(key);
  if (!raw) return null;
  const n = new Map<string, number>();
  for (const c of raw) if (c) n.set(c, (n.get(c) ?? 0) + 1);
  let best: string | null = null, bn = 0;
  for (const [c, k] of n) if (k > bn) { bn = k; best = c; }
  return best;
}

/** 道具のアイコンを canvas で返す */
export function toolIconCanvas(key: string, size = 64): HTMLCanvasElement | null {
  const p = toolIconPixels(key);
  if (!p) return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d')!;
  const s = size / ICON_RES;
  p.forEach((c, i) => { if (c) { ctx.fillStyle = c; ctx.fillRect((i % ICON_RES) * s, Math.floor(i / ICON_RES) * s, s, s); } });
  return cv;
}

// 69 章：本家の敵が落とす物（オリジナルの絵）
const ballIcon = (c: string, hi: string, dark: string): Draw => (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 21) px(x, y, d < 5 && x < 8 && y < 8 ? hi : d > 15 ? dark : c); } };
ICONS.warp_dama = ballIcon('#2f9a84', '#9af0dc', '#155a4c');
ICONS.purupuru_dama = ballIcon('#6fd06a', '#c8f7b8', '#3f9a40');
ICONS.yatsume = (px) => { for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 13) px(x, y, d < 3 ? '#1a0a0a' : d < 7 ? '#e0303a' : '#9a1a24'); } };
ICONS.yozora_maku = (px) => { for (let y = 3; y <= 12; y++) for (let x = 2; x <= 13; x++) if (Math.abs(x - 7.5) + Math.abs(y - 7.5) * 1.4 < 7.5) px(x, y, (x + y) % 4 === 0 ? '#8a9ad8' : '#5a6ab0'); };

// 70 章：金とダイヤの防具、つぶ、光る粉
armorSet('gold', P4, '#f2c83a', '#b8861e', (_i, px) => { px(6, 4, '#fff4b0'); });
armorSet('diamond', P4, '#5fe0e0', '#2a9aa8', (_i, px) => { px(6, 4, '#d8ffff'); px(9, 6, '#d8ffff'); });
const nugget = (c: string, d: string): Draw => (px) => { for (const [x, y] of [[6, 7], [7, 7], [8, 7], [6, 8], [7, 8], [8, 8], [9, 8], [7, 9], [8, 9], [7, 6]]) px(x, y, (x + y) % 3 ? c : d); };
ICONS.iron_nugget = nugget('#dcdee4', '#9a9ca4');
ICONS.gold_nugget = nugget('#f2c83a', '#b8861e');
ICONS.glowstone_dust = (px) => { for (const [x, y] of [[5, 9], [6, 8], [7, 9], [8, 8], [9, 9], [10, 10], [6, 10], [8, 10], [7, 7], [9, 7], [5, 11], [11, 11]]) px(x, y, (x * y) % 2 ? '#fff4b0' : '#f0c860'); };

// 71 章：紙・本・時計・名札・リード・額縁・絵画
ICONS.paper = (px) => { for (let y = 3; y <= 12; y++) for (let x = 4; x <= 11; x++) px(x, y, y % 3 === 0 && x > 4 && x < 11 ? '#c8c4b8' : '#f4f2ea'); };
ICONS.book = (px) => { for (let y = 3; y <= 12; y++) for (let x = 4; x <= 11; x++) px(x, y, x === 4 ? '#5a2a1a' : x === 11 ? '#f4f2ea' : '#8a3a2a'); for (let x = 6; x <= 9; x++) px(x, 6, '#f2c83a'); };
ICONS.clock = (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 21) px(x, y, d > 14 ? '#b8861e' : '#fff4d0'); } for (let y = 5; y <= 7; y++) px(7, y, '#2a2a2a'); px(8, 8, '#2a2a2a'); px(9, 8, '#2a2a2a'); };
ICONS.name_tag = (px) => { for (let y = 5; y <= 10; y++) for (let x = 5; x <= 12; x++) px(x, y, '#e8dcc0'); px(4, 7, '#e8dcc0'); px(4, 8, '#e8dcc0'); px(5, 7, '#6a4626'); for (let x = 7; x <= 11; x++) px(x, 8, '#8a7a5a'); };
ICONS.lead = (px) => { for (let i = 0; i < 9; i++) { px(4 + i, 11 - i, '#8a6436'); px(5 + i, 11 - i, '#a8804a'); } px(12, 3, '#6fd06a'); px(12, 4, '#6fd06a'); px(11, 3, '#6fd06a'); };
ICONS.item_frame = (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) px(x, y, x === 3 || y === 3 || x === 12 || y === 12 ? '#8a6436' : '#b08a5a'); };
ICONS.painting = (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) px(x, y, x === 3 || y === 3 || x === 12 || y === 12 ? '#6a4626' : y > 8 ? '#5aa04a' : y < 6 ? '#9ad8ff' : '#6a7a8a'); px(9, 4, '#ffe680'); };
ICONS.emerald = (px) => { for (let y = 3; y <= 12; y++) for (let x = 4; x <= 11; x++) if (Math.abs(x - 7.5) + Math.abs(y - 7.5) * 0.7 < 5) px(x, y, x < 7 && y < 7 ? '#a8ffd0' : (x + y) % 3 ? '#2ad07a' : '#16944e'); };

// 73 章：ボート・トロッコ・レール・エリトラ・ロケット花火
ICONS.boat = (px) => { for (let x = 2; x <= 13; x++) { px(x, 10, '#6a4626'); if (x > 2 && x < 13) px(x, 11, '#6a4626'); } for (let x = 2; x <= 13; x++) px(x, 8, '#9a6a38'); px(2, 9, '#9a6a38'); px(13, 9, '#9a6a38'); for (let x = 3; x <= 12; x++) px(x, 9, '#b8844a'); };
ICONS.minecart = (px) => { for (let x = 3; x <= 12; x++) for (let y = 6; y <= 10; y++) px(x, y, y === 6 || x === 3 || x === 12 ? '#a8aab2' : '#5a5c64'); for (const x of [5, 10]) { px(x, 11, '#2a2a30'); px(x, 12, '#2a2a30'); } };
ICONS.rail = (px) => { for (let y = 2; y <= 13; y++) { px(4, y, '#a8aab2'); px(11, y, '#a8aab2'); if (y % 3 === 0) for (let x = 3; x <= 12; x++) if (x !== 4 && x !== 11) px(x, y, '#7a5633'); } };
ICONS.gold_rail = (px) => { for (let y = 2; y <= 13; y++) { px(4, y, '#f2c83a'); px(11, y, '#f2c83a'); if (y % 3 === 0) for (let x = 3; x <= 12; x++) if (x !== 4 && x !== 11) px(x, y, y % 6 === 0 ? '#d8303a' : '#7a5633'); } };
ICONS.elytra = (px) => { for (let y = 3; y <= 12; y++) for (let x = 2; x <= 13; x++) { const w = Math.abs(x - 7.5); if (w > 1 && w < 6 - (y - 3) * 0.35 && y > 2) px(x, y, (x + y) % 4 === 0 ? '#8a9ad8' : '#5a6ab0'); } };
ICONS.rocket = (px) => { for (let y = 5; y <= 12; y++) for (let x = 6; x <= 9; x++) px(x, y, y % 3 === 0 ? '#d8303a' : '#f4f2ea'); px(7, 4, '#2a2a2a'); px(8, 3, '#2a2a2a'); };
ICONS.redstone = (px) => { for (const [x, y] of [[6, 7], [7, 7], [8, 8], [9, 7], [7, 9], [8, 10], [6, 10], [10, 9], [5, 8], [9, 11], [7, 11], [10, 6]]) px(x, y, (x + y) % 2 ? '#ff2a1a' : '#a8141a'); };

// 75 章：ネザーの物
ICONS.nether_wart = (px) => { for (const [x, y] of [[6, 9], [7, 8], [8, 9], [9, 8], [7, 10], [8, 11], [6, 11], [9, 10], [7, 6], [8, 7]]) px(x, y, (x + y) % 2 ? '#c8202a' : '#8a1a1a'); for (let y = 11; y <= 13; y++) px(7, y, '#6a2a1a'); };
ICONS.blaze_rod = (px) => { for (let i = 0; i < 10; i++) { px(4 + i, 12 - i, '#f2c040'); px(5 + i, 12 - i, '#c08020'); } };
ICONS.blaze_powder = (px) => { for (const [x, y] of [[6, 8], [7, 7], [8, 8], [9, 9], [7, 10], [8, 10], [6, 10], [10, 8], [5, 9]]) px(x, y, (x + y) % 2 ? '#ffd040' : '#f08a20'); };
ICONS.ghast_tear = (px) => { for (let y = 4; y <= 12; y++) for (let x = 5; x <= 10; x++) { const d = (x - 7.5) ** 2 / (y < 8 ? 1 + (y - 4) : 6) + (y - 9) ** 2 / 12; if (d < 1) px(x, y, x < 7 ? '#ffffff' : '#c8f0f4'); } };
ICONS.magma_cream = (px) => { for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 + (y - 8) ** 2 < 11) px(x, y, (x + y) % 3 ? '#e87a20' : '#f2d040'); };
ICONS.nether_brick = (px) => { for (let y = 6; y <= 10; y++) for (let x = 3; x <= 12; x++) px(x, y, y === 6 ? '#5a2028' : '#3a1418'); };
ICONS.netherite_scrap = (px) => { for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x + y) % 4 !== 0) px(x, y, (x * y) % 5 ? '#5a4238' : '#3a2a24'); };
ICONS.netherite_ingot = (px) => { for (let y = 6; y <= 10; y++) for (let x = 2; x <= 13; x++) if (x - 2 >= 10 - y - 4 && x <= 13 - (y - 6)) px(x, y, y === 6 ? '#6a5a5a' : '#3a3036'); };
ICONS.fire_charge = (px) => { for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 + (y - 7.5) ** 2 < 13) px(x, y, (x * 3 + y) % 4 ? '#3a2a20' : '#f08a20'); };
ICONS.wither_skull = (px) => { for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) px(x, y, (y === 7 && (x === 6 || x === 9)) || (y === 10 && x > 5 && x < 10 && x % 2 === 0) ? '#0a0a0a' : '#2e2e32'); };

// 76 章：くすり（色は効き目ごと）。投げるくすりは びんの口が横を向く
const potionIcon = (c: string, splash: boolean): Draw => (px) => { for (let y = 6; y <= 13; y++) for (let x = 4; x <= 11; x++) { const d = (x - 7.5) ** 2 + (y - 10) ** 2; if (d < 13) px(x, y, d > 9 ? '#d8e4f0' : c); } for (let y = splash ? 4 : 3; y <= 5; y++) px(splash ? 8 : 7, y, '#d8e4f0'); px(splash ? 9 : 7, splash ? 4 : 2, '#8a6436'); };
ICONS.potion_water = potionIcon('#3a6ad0', false);
ICONS.potion_awkward = potionIcon('#5a6ad8', false);
ICONS.potion_speed = potionIcon('#7cc8ff', false);
ICONS.splash_speed = potionIcon('#7cc8ff', true);
ICONS.potion_speed_long = potionIcon('#7cc8ff', false);
ICONS.splash_speed_long = potionIcon('#7cc8ff', true);
ICONS.potion_speed_strong = potionIcon('#7cc8ff', false);
ICONS.splash_speed_strong = potionIcon('#7cc8ff', true);
ICONS.potion_slowness = potionIcon('#5a6a8a', false);
ICONS.splash_slowness = potionIcon('#5a6a8a', true);
ICONS.potion_slowness_long = potionIcon('#5a6a8a', false);
ICONS.splash_slowness_long = potionIcon('#5a6a8a', true);
ICONS.potion_slowness_strong = potionIcon('#5a6a8a', false);
ICONS.splash_slowness_strong = potionIcon('#5a6a8a', true);
ICONS.potion_strength = potionIcon('#c83a3a', false);
ICONS.splash_strength = potionIcon('#c83a3a', true);
ICONS.potion_strength_long = potionIcon('#c83a3a', false);
ICONS.splash_strength_long = potionIcon('#c83a3a', true);
ICONS.potion_strength_strong = potionIcon('#c83a3a', false);
ICONS.splash_strength_strong = potionIcon('#c83a3a', true);
ICONS.potion_weakness = potionIcon('#4a4a52', false);
ICONS.splash_weakness = potionIcon('#4a4a52', true);
ICONS.potion_weakness_long = potionIcon('#4a4a52', false);
ICONS.splash_weakness_long = potionIcon('#4a4a52', true);
ICONS.potion_fire_res = potionIcon('#f0902a', false);
ICONS.splash_fire_res = potionIcon('#f0902a', true);
ICONS.potion_fire_res_long = potionIcon('#f0902a', false);
ICONS.splash_fire_res_long = potionIcon('#f0902a', true);
ICONS.potion_night_vision = potionIcon('#3a4ad0', false);
ICONS.splash_night_vision = potionIcon('#3a4ad0', true);
ICONS.potion_night_vision_long = potionIcon('#3a4ad0', false);
ICONS.splash_night_vision_long = potionIcon('#3a4ad0', true);
ICONS.potion_water_breathing = potionIcon('#2a7ad0', false);
ICONS.splash_water_breathing = potionIcon('#2a7ad0', true);
ICONS.potion_water_breathing_long = potionIcon('#2a7ad0', false);
ICONS.splash_water_breathing_long = potionIcon('#2a7ad0', true);
ICONS.potion_jump = potionIcon('#8aff6a', false);
ICONS.splash_jump = potionIcon('#8aff6a', true);
ICONS.potion_jump_long = potionIcon('#8aff6a', false);
ICONS.splash_jump_long = potionIcon('#8aff6a', true);
ICONS.potion_jump_strong = potionIcon('#8aff6a', false);
ICONS.splash_jump_strong = potionIcon('#8aff6a', true);
ICONS.potion_invisibility = potionIcon('#c8c8d0', false);
ICONS.splash_invisibility = potionIcon('#c8c8d0', true);
ICONS.potion_invisibility_long = potionIcon('#c8c8d0', false);
ICONS.splash_invisibility_long = potionIcon('#c8c8d0', true);
ICONS.potion_regen = potionIcon('#f07ab0', false);
ICONS.splash_regen = potionIcon('#f07ab0', true);
ICONS.potion_regen_long = potionIcon('#f07ab0', false);
ICONS.splash_regen_long = potionIcon('#f07ab0', true);
ICONS.potion_regen_strong = potionIcon('#f07ab0', false);
ICONS.splash_regen_strong = potionIcon('#f07ab0', true);
ICONS.potion_poison = potionIcon('#4e8a2a', false);
ICONS.splash_poison = potionIcon('#4e8a2a', true);
ICONS.potion_poison_long = potionIcon('#4e8a2a', false);
ICONS.splash_poison_long = potionIcon('#4e8a2a', true);
ICONS.potion_poison_strong = potionIcon('#4e8a2a', false);
ICONS.splash_poison_strong = potionIcon('#4e8a2a', true);
ICONS.potion_healing = potionIcon('#f84a4a', false);
ICONS.splash_healing = potionIcon('#f84a4a', true);
ICONS.potion_healing_strong = potionIcon('#f84a4a', false);
ICONS.splash_healing_strong = potionIcon('#f84a4a', true);
ICONS.potion_harming = potionIcon('#6a1a3a', false);
ICONS.splash_harming = potionIcon('#6a1a3a', true);
ICONS.potion_harming_strong = potionIcon('#6a1a3a', false);
ICONS.splash_harming_strong = potionIcon('#6a1a3a', true);
ICONS.golden_carrot = (px) => { for (let i = 0; i < 9; i++) { px(4 + i, 12 - i, '#f2c83a'); px(5 + i, 12 - i, '#d8a020'); } px(13, 3, '#5aa04a'); px(12, 2, '#5aa04a'); };
ICONS.glistering_apple = (px) => { for (let y = 5; y <= 12; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 + (y - 8.5) ** 2 < 12) px(x, y, (x + y) % 3 ? '#f2c83a' : '#fff4b0'); px(8, 4, '#6a4626'); };
ICONS.fermented_yatsume = (px) => { for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d <= 13) px(x, y, d < 3 ? '#1a0a0a' : d < 7 ? '#a05a3a' : '#6a3a2a'); } };
armorSet('netherite', P4, '#4a3e44', '#2a2228', (_i, px) => { px(6, 4, '#7a6a72'); });
ICONS.netherite_pickaxe = recolor('iron_pickaxe', '#4a3e44', '#2a2228');
ICONS.netherite_sword = recolor('iron_sword', '#4a3e44', '#2a2228');

// 77 章：ジ・エンドの物
ICONS.ender_eye = (px) => { for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) { const d = (x - 7.5) ** 2 + (y - 7.5) ** 2; if (d < 13) px(x, y, d < 3 ? '#1a3a24' : d < 7 ? '#5ad08a' : '#2f9a64'); } };
ICONS.chorus_fruit = (px) => { for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 + (y - 8) ** 2 < 11) px(x, y, (x + y) % 3 ? '#8a5aa0' : '#c8a0d8'); };
ICONS.popped_chorus_fruit = (px) => { for (let y = 5; y <= 11; y++) for (let x = 4; x <= 11; x++) if ((x - 7.5) ** 2 + (y - 8) ** 2 < 11) px(x, y, (x * y) % 4 ? '#b88ac8' : '#e8d0f0'); };
ICONS.shulker_shell = (px) => { for (let y = 5; y <= 11; y++) for (let x = 3; x <= 12; x++) if ((x - 7.5) ** 2 / 20 + (y - 11) ** 2 / 36 < 1 && y <= 11) px(x, y, y === 11 ? '#5a3a6a' : (x + y) % 2 ? '#9a6ab0' : '#8a5aa0'); };

// 82 章：宇宙・宝の地図・空とぶじゅうたん
ICONS.star_shard = (px) => { for (let y = 2; y <= 13; y++) { const w = y < 8 ? (y - 2) * 0.7 : (13 - y) * 0.7; for (let x = Math.round(7.5 - w); x <= Math.round(7.5 + w); x++) px(x, y, x < 7 ? '#fff3a0' : x === 7 || x === 8 ? '#ffffff' : '#f2c83a'); } for (const [x, y] of [[3, 7], [4, 7], [11, 8], [12, 8]]) px(x, y, '#ffd23a'); };
for (const t of ['pickaxe', 'sword', 'helmet', 'chestplate', 'leggings', 'boots']) ICONS[`star_${t}`] = (px) => { recolor(`iron_${t}`, '#fff6c0', '#e0b030')(px); px(t === 'sword' ? 12 : 8, t === 'sword' ? 3 : 4, '#ffffff'); };
ICONS.treasure_map = (px) => { for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) px(x, y, (x === 2 || x === 13 || y === 2 || y === 13) ? '#a8824a' : (x * 3 + y) % 7 === 0 ? '#d8c090' : '#e8d4a4'); for (let i = 0; i < 6; i++) px(4 + i, 10 - (i % 2), '#8a6a3a'); for (const [x, y] of [[9, 5], [10, 6], [11, 5], [9, 7], [11, 7]]) px(x, y, '#d8303a'); };
ICONS.flying_carpet = (px) => { for (let y = 5; y <= 11; y++) for (let x = 1; x <= 14; x++) { const wave = Math.round(Math.sin(x * 0.7) * 0.8); const yy = y + wave; px(x, yy, y === 5 || y === 11 ? '#f2d040' : (x + y) % 4 === 0 ? '#3a6ad0' : '#c8303a'); } for (const x of [0, 15]) for (const y of [6, 8, 10]) px(x, y, '#f2d040'); };
// 83 章：宇宙服。白い服に だいだいの すじ、ヘルメットは 青い ガラスの まど
ICONS.space_helmet = (px) => { recolor('iron_helmet', '#f4f6fa', '#b8c0cc')(px); for (let y = 6; y <= 9; y++) for (let x = 5; x <= 10; x++) px(x, y, y === 6 ? '#bfe8ff' : (x + y) % 5 === 0 ? '#ffffff' : '#3a8ad8'); px(5, 6, '#ffffff'); };
ICONS.space_suit = (px) => { recolor('iron_chestplate', '#f4f6fa', '#b8c0cc')(px); for (let x = 3; x <= 12; x++) px(x, 7, '#f08a2a'); for (const [x, y] of [[6, 9], [7, 9], [8, 9], [9, 9]]) px(x, y, '#3a8ad8'); px(7, 10, '#d8303a'); px(8, 10, '#f2d040'); };

// 87 章：自然の物
ICONS.pumpkin_seeds = (px) => { for (const [x, y] of [[5, 6], [9, 5], [7, 9], [11, 9], [5, 12], [10, 12]]) { px(x, y, '#f2e6b0'); px(x + 1, y, '#d8c890'); px(x, y + 1, '#c8b478'); } };
ICONS.melon_seeds = (px) => { for (const [x, y] of [[5, 6], [9, 5], [7, 9], [11, 9], [5, 12], [10, 12]]) { px(x, y, '#3a2a1a'); px(x + 1, y, '#5a4028'); } };
ICONS.melon_slice = (px) => { for (let y = 3; y <= 13; y++) for (let x = 2; x <= 13; x++) { const d = Math.hypot(x - 2, y - 13); if (d > 11.5 || x < 2 || y > 13) continue; px(x, y, d > 10.5 ? '#3a7a20' : d > 9.6 ? '#c8e890' : (x * 3 + y) % 7 === 0 && d < 8 ? '#2a1a10' : '#e84a4a'); } };
ICONS.pumpkin_pie = (px) => { for (let y = 6; y <= 12; y++) for (let x = 2; x <= 13; x++) { const top = y < 8; px(x, y, x === 2 || x === 13 || y === 12 ? '#b8782a' : top ? ((x + y) % 3 ? '#e0902a' : '#f0b060') : '#d88a30'); } for (let x = 3; x <= 12; x++) px(x, 5, '#c88430'); };
ICONS.amethyst_shard = (px) => { for (let y = 2; y <= 13; y++) { const w = Math.max(0, (y - 2) * 0.35); for (let x = Math.round(8 - w - (13 - y) * 0.15); x <= Math.round(8 + w - (13 - y) * 0.15); x++) px(x, y, x < 8 ? '#e4c4ff' : '#9a62e0'); } };
ICONS.dried_kelp = (px) => { for (let y = 3; y <= 12; y++) for (let x = 5; x <= 10; x++) { const wv = Math.round(Math.sin(y * 0.8) * 0.8); if (x + wv < 5 || x + wv > 10) continue; px(x, y, x === 5 || x === 10 ? '#1e3014' : (x + y) % 3 ? '#2e4a1c' : '#3e5e26'); } };

// 88〜90 章：道具・宝
ICONS.totem_of_undying = (px) => { for (let y = 2; y <= 13; y++) for (let x = 4; x <= 11; x++) { const head = y <= 6 && x >= 5 && x <= 10, body = y > 6 && y <= 13 && x >= 6 && x <= 9, arm = y >= 7 && y <= 8; if (head || body || arm) px(x, y, (y === 4 && (x === 6 || x === 9)) ? '#1a6a3a' : head ? '#f0d040' : '#d8a830'); } };
ICONS.spyglass = (px) => { for (let i = 2; i <= 13; i++) { const x = i, y = 15 - i; px(x, y, i < 6 ? '#d8f4ff' : '#c8704a'); px(x + 1, y, i < 6 ? '#8ab8d0' : '#9a4a2a'); } };
ICONS.bundle = (px) => { for (let y = 5; y <= 13; y++) for (let x = 3; x <= 12; x++) if ((x - 7.5) ** 2 / 25 + (y - 9.5) ** 2 / 20 < 1) px(x, y, y < 7 ? '#5a3a1a' : (x + y) % 5 ? '#a8784a' : '#8a5a2a'); for (let x = 6; x <= 9; x++) px(x, 4, '#e8d8b0'); };
ICONS.brush = (px) => { for (let y = 2; y <= 6; y++) for (let x = 5; x <= 10; x++) px(x, y, (x + y) % 2 ? '#e8e0d0' : '#c8b8a0'); for (let y = 7; y <= 8; y++) for (let x = 6; x <= 9; x++) px(x, y, '#c8704a'); for (let y = 9; y <= 14; y++) { px(7, y, '#8a5a32'); px(8, y, '#6a4224'); } };
for (const [k, c] of [['music_disc_1', '#3ac87a'], ['music_disc_2', '#7a8aff'], ['music_disc_3', '#c8a04a'], ['music_disc_4', '#f05a8a']] as const) ICONS[k] = (px) => { for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d > 6) continue; px(x, y, d < 1 ? '#000000' : d < 2.2 ? c : (Math.round(d * 2) % 2 ? '#1a1a1e' : '#2e2e34')); } };
ICONS.nether_star = (px) => { for (let y = 1; y <= 14; y++) for (let x = 1; x <= 14; x++) { const dx = Math.abs(x - 7.5), dy = Math.abs(y - 7.5); if (dx + dy < 3.5 || (dx < 1 && dy < 7) || (dy < 1 && dx < 7)) px(x, y, dx + dy < 2 ? '#ffffff' : '#e8f0ff'); } };
ICONS.trial_key = (px) => { for (let y = 2; y <= 6; y++) for (let x = 5; x <= 10; x++) if ((x - 7.5) ** 2 + (y - 4) ** 2 < 7 && (x - 7.5) ** 2 + (y - 4) ** 2 > 1.5) px(x, y, '#e8a03a'); for (let y = 7; y <= 14; y++) px(7, y, '#c8802a'); for (const y of [11, 13]) { px(8, y, '#c8802a'); px(9, y, '#c8802a'); } };
ICONS.heavy_core = (px) => { for (let y = 4; y <= 12; y++) for (let x = 4; x <= 12; x++) px(x, y, x === 4 || y === 4 ? '#7a7a84' : x === 12 || y === 12 ? '#3a3a40' : (x + y) % 4 ? '#5a5a62' : '#6a6a74'); };
ICONS.breeze_rod = (px) => { for (let i = 2; i <= 13; i++) { const x = i, y = 15 - i; px(x, y, '#9ad8e8'); if (i % 3 === 0) { px(x + 1, y + 1, '#d8f4ff'); px(x - 1, y - 1, '#d8f4ff'); } } };
ICONS.wind_charge = (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 4.8) px(x, y, Math.round(Math.atan2(y - 7.5, x - 7.5) * 2 + d) % 3 ? '#c8f0ff' : '#7ac8e8'); } };
ICONS.mace = (px) => { for (let y = 2; y <= 7; y++) for (let x = 4; x <= 9; x++) px(x, y, x === 4 || y === 2 ? '#d8d8e0' : '#8a8a94'); for (let i = 0; i < 7; i++) { px(9 + Math.floor(i / 2), 8 + i, '#8a5a32'); } };
ICONS.prismarine_shard = (px) => { for (let y = 3; y <= 12; y++) for (let x = 5; x <= 10; x++) if (Math.abs(x - 7.5) < (y < 8 ? (y - 2) * 0.6 : (13 - y) * 0.6)) px(x, y, x < 8 ? '#8ad8c0' : '#4a9a84'); };
ICONS.prismarine_crystals = (px) => { for (const [cx, cy] of [[5, 5], [10, 6], [7, 10]]) for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (Math.abs(x - cx) + Math.abs(y - cy) <= 2) px(x, y, (x + y) % 2 ? '#e8fff8' : '#a8e8d8'); };
ICONS.pottery_sherd = (px) => { for (let y = 4; y <= 12; y++) for (let x = 3; x <= 12; x++) if (x + y > 8 && x - y < 7) px(x, y, (x * 3 + y) % 7 === 0 ? '#5a2a1a' : '#b8603a'); };
ICONS.gold_nugget = (px) => { for (const [x, y] of [[6, 7], [7, 7], [8, 7], [7, 6], [7, 8], [9, 9], [10, 9], [9, 10]]) px(x, y, (x + y) % 2 ? '#f8e070' : '#d8b030'); };

// 96 章：三種の神器と 八塩折の酒
ICONS.kusanagi_sword = (px) => { for (let i = 0; i < 10; i++) { px(4 + i, 11 - i, i < 9 ? '#e8f4ff' : '#ffffff'); px(5 + i, 11 - i, '#a8c0d8'); } for (const [x, y] of [[2, 11], [3, 10], [4, 12], [5, 13], [3, 12]]) px(x, y, '#c8a040'); px(2, 13, '#7a4a2a'); px(1, 14, '#7a4a2a'); };
ICONS.yata_mirror = (px) => { for (let y = 1; y <= 14; y++) for (let x = 1; x <= 14; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d > 6.6) continue; px(x, y, d > 5.6 ? ((x + y) % 2 ? '#c89a2a' : '#a87a1a') : d < 2 ? '#ffffff' : x + y < 13 ? '#e8f4ff' : '#a8c8e0'); } };
ICONS.yasakani_magatama = (px) => { for (let y = 2; y <= 13; y++) for (let x = 3; x <= 12; x++) { const head = Math.hypot(x - 9, y - 5.5) < 3.6, tail = Math.hypot(x - 6.5, y - 9) < 3.8 && x < 9 && y > 6; if (!head && !tail) continue; if (Math.hypot(x - 9, y - 5) < 1.1) continue; px(x, y, x + y < 12 ? '#7af0a0' : '#2ab86a'); } };
ICONS.yashiori_sake = (px) => { for (let y = 5; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, x === 4 || x === 11 ? '#8a5a32' : y === 5 || y === 14 ? '#6a4224' : y === 9 ? '#c83a2a' : '#b8804a'); for (let x = 6; x <= 9; x++) px(x, 4, '#e8e0c8'); };

// 105 章：富士山の 金剛杖・お守り・手紙
const staff = (px: (x: number, y: number, c: string) => void, marks: number) => {
  for (let i = 0; i < 13; i++) { px(2 + i, 14 - i, '#c8a46a'); px(3 + i, 14 - i, '#a07a40'); }
  px(13, 1, '#e8e0c8'); px(14, 1, '#d83a3a'); px(14, 2, '#d83a3a'); // 先の すず と 旗
  for (let k = 0; k < marks; k++) { const i = 3 + k * 2; px(2 + i, 14 - i, '#4a2a14'); px(3 + i, 14 - i, '#4a2a14'); }
};
ICONS.kongo_zue = (px) => staff(px, 1);
ICONS.kongo_zue_full = (px) => { staff(px, 6); px(1, 15, '#f2d060'); px(15, 0, '#f2d060'); };
const charm = (px: (x: number, y: number, c: string) => void, base: string, mark: string) => {
  for (let y = 4; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, y === 4 || x === 4 || x === 11 || y === 14 ? '#c8a040' : base);
  for (let x = 6; x <= 9; x++) px(x, 3, '#e8e0c8'); px(7, 2, '#e8e0c8'); px(8, 2, '#e8e0c8'); // ひも
  for (let y = 7; y <= 11; y++) px(7, y, mark); for (let y = 7; y <= 11; y++) px(8, y, mark);
};
ICONS.tozan_omamori = (px) => { charm(px, '#3a5fb0', '#ffffff'); px(6, 11, '#ffffff'); px(9, 11, '#ffffff'); };
ICONS.hinode_omamori = (px) => { charm(px, '#d83a3a', '#f2d060'); px(6, 9, '#f2d060'); px(9, 9, '#f2d060'); };
ICONS.ohachi_omamori = (px) => { charm(px, '#3aa86a', '#ffffff'); px(6, 8, '#ffffff'); px(9, 10, '#ffffff'); };
ICONS.fuji_letter = (px) => {
  for (let y = 4; y <= 12; y++) for (let x = 1; x <= 14; x++) px(x, y, y === 4 || y === 12 || x === 1 || x === 14 ? '#b8a888' : '#f4efe0');
  for (let i = 0; i < 6; i++) { px(1 + i, 5 + i, '#b8a888'); px(14 - i, 5 + i, '#b8a888'); }
  for (let y = 7; y <= 10; y++) for (let x = 10 - (10 - y); x <= 10 + (10 - y) && x <= 13; x++) if (x >= 8) px(x, y, y <= 8 ? '#ffffff' : '#5a6b8a'); // 富士山の 切手
};

// 107 章：竹取物語の 5つの 宝・天の羽衣・不死の薬・月の おもち・宇宙食
ICONS.hotoke_hachi = (px) => { for (let y = 8; y <= 13; y++) for (let x = 3 + (y - 8); x <= 12 - (y - 8) / 2; x++) px(x, y, y === 8 ? '#5a5a62' : '#2e2e34'); for (let x = 2; x <= 13; x++) px(x, 8, '#6a6a74'); px(6, 10, '#8888a0'); };
ICONS.horai_eda = (px) => { for (let i = 0; i < 10; i++) px(3 + i, 14 - i, '#c8a040'); for (const [x, y] of [[6, 9], [9, 6], [11, 4], [5, 12], [8, 8], [12, 7]]) { px(x, y, '#ffffff'); px(x + 1, y, '#e0f0ff'); px(x, y - 1, '#f2d060'); } px(13, 3, '#5ad0ff'); px(4, 9, '#5ad0ff'); };
ICONS.hinezumi_kawa = (px) => { for (let y = 3; y <= 13; y++) for (let x = 4; x <= 11; x++) px(x, y, (x + y) % 3 ? '#e84a2a' : '#f2a040'); for (let y = 3; y <= 6; y++) { px(2, y + 1, '#e84a2a'); px(13, y + 1, '#e84a2a'); } px(7, 2, '#ffd060'); px(8, 2, '#ffd060'); };
ICONS.ryu_tama = (px) => { for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 4.8) px(x, y, d < 2 ? '#ffffff' : d < 3.5 ? '#9ff0e0' : '#3ab0a0'); } px(6, 5, '#ffffff'); for (let x = 2; x <= 13; x++) px(x, 14, '#c8a040'); };
ICONS.tsubame_kai = (px) => { for (let y = 5; y <= 12; y++) for (let x = 3; x <= 12; x++) { const d = Math.hypot((x - 7.5) / 1.2, y - 9); if (d < 4) px(x, y, (x % 2) ? '#f4e6d0' : '#e6c8a8'); } for (let x = 5; x <= 10; x++) px(x, 9, '#b08860'); px(7, 4, '#2a2a40'); px(8, 4, '#2a2a40'); px(6, 3, '#2a2a40'); px(9, 3, '#2a2a40'); };
ICONS.hagoromo = (px) => { for (let y = 2; y <= 14; y++) { const w = 3 + Math.round(Math.sin(y * 0.6) * 2); for (let x = 8 - w; x <= 7 + w; x++) px(x, y, y % 3 ? '#e8f4ff' : '#c8e0ff'); } for (let y = 2; y <= 14; y += 3) px(2, y, '#f2d060'); for (let y = 3; y <= 14; y += 3) px(13, y, '#f2d060'); };
ICONS.fushi_kusuri = (px) => { for (let y = 6; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, y === 6 || x === 4 || x === 11 || y === 14 ? '#7a5a2a' : '#c8a040'); for (let x = 6; x <= 9; x++) for (let y = 3; y <= 5; y++) px(x, y, '#d83a3a'); px(7, 9, '#ffffff'); px(8, 9, '#ffffff'); px(7, 10, '#ffffff'); px(8, 11, '#ffffff'); };
ICONS.tsuki_mochi = (px) => { for (let y = 6; y <= 13; y++) for (let x = 2; x <= 13; x++) { const d = Math.hypot((x - 7.5) / 1.4, (y - 10) / 0.9); if (d < 4) px(x, y, d < 3 ? '#fbfbf6' : '#e8e4d8'); } for (let y = 3; y <= 8; y++) for (let x = 5; x <= 10; x++) { const d = Math.hypot(x - 7.5, y - 6); if (d < 2.8) px(x, y, '#fbfbf6'); } px(7, 5, '#f2b8c8'); };
ICONS.space_food = (px) => { for (let y = 2; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, y <= 3 ? '#b8bcc4' : y === 8 ? '#3a6ad0' : '#e8e8ec'); px(6, 10, '#e0a030'); px(9, 11, '#d83a3a'); px(7, 12, '#3aa86a'); };
