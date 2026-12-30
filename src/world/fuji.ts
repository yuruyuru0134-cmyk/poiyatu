// 富士山の 登山道・山小屋・頂上の お社と 郵便局・お鉢巡りの 灯籠（105 章）
import { B } from '../core/balance';
import { AIR, blockId } from '../core/registry';
import { FUJI } from './japan';
import type { SiteTerrain } from './sites';
import type { Plan } from './villages';

const id = (k: string) => blockId(k);
type Put = (x: number, y: number, z: number, b: number) => void;
const F = B.fuji;

/** 山小屋（5合目〜9合目）。登山道は 南がわ（本物の 富士宮口と 同じ がわ） */
export const STATIONS = F.stations.map((s: { name: string; d: number; dx: number }, i: number) => ({ i, name: s.name, x: FUJI.x + s.dx, z: FUJI.z + s.d }));
/** 頂上の お社（浅間大社の 奥宮に ならった）と 郵便局 */
export const SUMMIT = { shrine: { x: FUJI.x, z: FUJI.z + F.shrineD }, post: { x: FUJI.x + 7, z: FUJI.z + F.shrineD } };
/** お鉢巡りの 灯籠（火口の ふちに 8つ。本物は 8つの 峰を めぐる「お八巡り」が 名前の もとと いう 説が ある） */
export const OHACHI = Array.from({ length: 8 }, (_, k) => {
  const a = (k / 8) * Math.PI * 2, r = F.crater + 1;
  return { k, x: Math.round(FUJI.x + Math.sin(a) * r), z: Math.round(FUJI.z - Math.cos(a) * r) };
});
/** 金剛杖の 焼印の 数：山小屋 5つ ＋ 頂上 1つ */
export const STAMPS = STATIONS.length + 1;

/** 平らな 台：上の 面が Y-1。下は 石で うめ、上の 斜面は けずる */
function pad(t: SiteTerrain, put: Put, cx: number, cz: number, x0: number, x1: number, z0: number, z1: number, Y: number, top = 'stone_bricks') {
  for (let dx = x0; dx <= x1; dx++) for (let dz = z0; dz <= z1; dz++) {
    const x = cx + dx, z = cz + dz, h = t.heightAt(x, z);
    for (let y = Math.min(h, Y - 1) - 2; y < Y - 1; y++) put(x, y, z, id('stone_bricks'));
    put(x, Y - 1, z, id(top));
    for (let y = Y; y <= Math.max(h, Y) + 1 && y <= 126; y++) put(x, y, z, AIR);
  }
}

function hut(t: SiteTerrain, put: Put, plan: Plan, s: { i: number; x: number; z: number }) {
  const Y = Math.min(118, t.heightAt(s.x, s.z) + 1);
  pad(t, put, s.x, s.z, -3, 3, -3, 4, Y);
  const wall = id('spruce_planks'), post = id('spruce_log'), roof = id('deepslate_bricks');
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 1; dz++) for (let h = 0; h < 3; h++) {
    const edge = Math.abs(dx) === 2 || dz === -2 || dz === 1;
    const door = dz === 1 && dx === 0 && h < 2;
    put(s.x + dx, Y + h, s.z + dz, edge && !door ? (Math.abs(dx) === 2 && (dz === -2 || dz === 1) ? post : wall) : AIR);
  }
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 2; dz++) put(s.x + dx, Y + 3, s.z + dz, roof);
  put(s.x - 1, Y, s.z - 1, id('smithing_table')); // 焼印の 台
  put(s.x + 1, Y, s.z - 1, id('lantern'));
  // 入口の 前の 柱と 明かり（登山道の 目じるし）
  for (let h = 0; h < 2; h++) put(s.x + 2, Y + h, s.z + 4, id('cobblestone_wall'));
  put(s.x + 2, Y + 2, s.z + 4, id('lantern'));
  plan.houses.push({ x: s.x + 0.5, y: Y, z: s.z + 2.5, job: 'koyaban' });
}

/** 頂上：お社・鳥居・郵便局・お鉢巡りの 灯籠 */
function summit(t: SiteTerrain, put: Put, plan: Plan) {
  const Y = FUJI.rimY - 1;
  const { shrine: sh, post: po } = SUMMIT;
  pad(t, put, sh.x, sh.z, -4, 10, -2, 6, Y);
  // お社（白い かべ・こげ茶の 柱・黒い 屋根・金の かざり）
  const wall = id('concrete_white'), pst = id('dark_planks'), roof = id('deepslate_bricks');
  for (let dx = -3; dx <= 3; dx++) for (let dz = -2; dz <= 2; dz++) for (let h = 0; h < 3; h++) {
    const edge = Math.abs(dx) === 3 || Math.abs(dz) === 2;
    const door = dz === 2 && Math.abs(dx) <= 1 && h < 2;
    put(sh.x + dx, Y + h, sh.z + dz, edge && !door ? (Math.abs(dx) === 3 && Math.abs(dz) === 2 ? pst : wall) : AIR);
  }
  for (let k = 0; k < 3; k++) for (let dx = -4 + k; dx <= 4 - k; dx++) for (let dz = -3; dz <= 3; dz++) put(sh.x + dx, Y + 3 + k, sh.z + dz, roof);
  put(sh.x, Y + 6, sh.z, id('gold_block'));
  put(sh.x, Y, sh.z - 1, id('gold_block')); put(sh.x, Y + 1, sh.z - 1, id('bell'));
  for (let dx = -1; dx <= 1; dx++) put(sh.x + dx, Y + 2, sh.z + 3, id('wata_yellow')); // しめなわ
  // 鳥居（入口の 前）
  const red = id('wata_red'), black = id('wata_black');
  for (let h = 0; h <= 3; h++) for (const s of [-2, 2]) put(sh.x + s, Y + h, sh.z + 5, red);
  for (let k = -3; k <= 3; k++) { put(sh.x + k, Y + 4, sh.z + 5, black); if (Math.abs(k) <= 2) put(sh.x + k, Y + 2, sh.z + 5, red); }
  plan.houses.push({ x: sh.x + 0.5, y: Y, z: sh.z + 3.5, job: 'kannushi' });
  // 郵便局（白い 小屋と 赤い ポスト）
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 1; dz++) for (let h = 0; h < 3; h++) {
    const edge = Math.abs(dx) === 2 || dz === -2 || dz === 1;
    const door = dz === 1 && dx === 0 && h < 2;
    put(po.x + dx, Y + h, po.z + dz, edge && !door ? wall : AIR);
  }
  for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 2; dz++) put(po.x + dx, Y + 3, po.z + dz, id('concrete_red'));
  put(po.x + 2, Y, po.z + 3, id('cobblestone_wall'));
  put(po.x + 2, Y + 1, po.z + 3, id('concrete_red')); // ポスト
  plan.landmark = [po.x + 2, Y + 1, po.z + 3];
  // お鉢巡りの 灯籠
  for (const o of OHACHI) {
    const h = t.heightAt(o.x, o.z);
    put(o.x, h + 1, o.z, id('cobblestone_wall'));
    put(o.x, h + 2, o.z, id('lantern'));
  }
}

export function buildFuji(t: SiteTerrain, put: Put, plan: Plan) {
  for (const s of STATIONS) hut(t, put, plan, s);
  summit(t, put, plan);
}

/** ポストの 場所（郵便局。タップで 手紙を 出す） */
export const isPostBox = (plan: Plan, x: number, y: number, z: number) => !!plan.landmark && plan.landmark[0] === x && plan.landmark[1] === y && plan.landmark[2] === z;
/** いちばん 近い 山小屋（なければ null） */
export function stationNear(x: number, z: number, r = 10) {
  let best: (typeof STATIONS)[number] | null = null, bd = r;
  for (const s of STATIONS) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; best = s; } }
  return best;
}
