// レッドストーン（74 章）。本家の決まりを かんたんにしたもの：
// ・線は 動力源から 1マスごとに強さが 1へる（15→0）。横と、1段上・1段下の線につながる
// ・動力源（レバー・ボタン・感圧板・レッドストーンのたいまつ・レッドストーンブロック）は、となりと「くっついているブロック」を動かす
// ・動いたブロック（強い）は、となりの線や装置を動かす。線がとなりにあるブロック（弱い）は、となりの装置だけを動かす
// ・たいまつは くっついているブロックが動くと消える（逆にする）。リピーターは 後ろから前へ、遅らせて強さ15で伝える
import { B } from '../core/balance';
import { AIR, block, blockId, isSolid, type BlockDef } from '../core/registry';
import type { World } from '../world/world';

export type Face = 'n' | 's' | 'e' | 'w' | 'u' | 'd';
export const FV: Record<Face, [number, number, number]> = { n: [0, 0, -1], s: [0, 0, 1], e: [1, 0, 0], w: [-1, 0, 0], u: [0, 1, 0], d: [0, -1, 0] };
export const FOPP: Record<Face, Face> = { n: 's', s: 'n', e: 'w', w: 'e', u: 'd', d: 'u' };
const SIX: [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const R = B.redstone;
const k3 = (x: number, y: number, z: number) => `${x},${y},${z}`;

/** その場所の動きを外へ知らせる物（ゲーム側でする事） */
export interface RsHost {
  world: World;
  /** その マスの上に 人か生き物が乗っているか（感圧板） */
  occupied(x: number, y: number, z: number, wood: boolean): boolean;
  ignite(x: number, y: number, z: number, id: number): void;
  setDoor(x: number, y: number, z: number, open: boolean): void;
  dispense(x: number, y: number, z: number, face: Face, dropper: boolean): void;
  hopper(x: number, y: number, z: number): void;
}

export class Redstone {
  /** レッドストーンの部品がある場所 */
  comps = new Set<string>();
  /** 線の強さ */
  power = new Map<string, number>();
  /** ボタンの のこり時間 */
  private buttons = new Map<string, number>();
  /** リピーターの遅れ（2・4・6・8ティック）と、出力が変わるまで */
  delays = new Map<string, number>();
  private pending = new Map<string, { t: number; on: boolean }>();
  /** 観察者：前のブロック・合図の残り */
  private watch = new Map<string, number>();
  private pulse = new Map<string, number>();
  /** 前の ティックで動いていたか（ドア・爆弾・ディスペンサーは 変わった時だけ） */
  private wasPowered = new Map<string, boolean>();
  private tickN = 0;
  dirty = true;

  constructor(private host: RsHost) {}

  static isComp(d: BlockDef | undefined): boolean {
    return !!d && (!!d.rs || !!d.door || !!d.explosive);
  }

  /** ブロックが変わった（world.onSet から） */
  changed(x: number, y: number, z: number, _old: number, id: number) {
    const k = k3(x, y, z);
    if (Redstone.isComp(block(id))) this.comps.add(k); else this.comps.delete(k);
    this.dirty = true;
  }

  /** 読み込んだチャンクの中の部品を覚える */
  scanChunk(cx: number, cz: number, blocks: Uint16Array) {
    const C = 16;
    for (let i = 0; i < blocks.length; i++) {
      const id = blocks[i];
      if (!id) continue;
      const d = block(id);
      if (!d?.rs) continue;
      const lx = i % C, lz = Math.floor(i / C) % C, y = Math.floor(i / (C * C));
      this.comps.add(k3(cx * C + lx, y, cz * C + lz));
    }
    this.dirty = true;
  }

  private def(x: number, y: number, z: number) { return block(this.host.world.get(x, y, z)); }

  /** そのマスが「動力源としてオン」か（自分が出す） */
  private sourceOn(d: BlockDef | undefined): boolean {
    return !!d && !!d.on && (d.rs === 'lever' || d.rs === 'button' || d.rs === 'plate' || d.rs === 'torch' || d.rs === 'source');
  }

  /** 強く動いているブロック（くっついている動力源・前のリピーター・後ろの観察者・上のたいまつ） */
  strong(x: number, y: number, z: number): boolean {
    const me = this.def(x, y, z);
    if (!me || !isSolid(this.host.world.get(x, y, z)) || me.rs) return false;
    // 上に乗っているレバー・ボタン・感圧板
    const up = this.def(x, y + 1, z);
    if (this.sourceOn(up) && (up!.rs === 'lever' || up!.rs === 'button' || up!.rs === 'plate')) return true;
    // 下のたいまつ（たいまつは上のブロックを強く動かす）
    const dn = this.def(x, y - 1, z);
    if (dn?.rs === 'torch' && dn.on) return true;
    for (const f of ['n', 's', 'e', 'w', 'u', 'd'] as Face[]) {
      const [dx, dy, dz] = FV[f];
      const n = this.def(x + dx, y + dy, z + dz);
      if (n?.rs === 'repeater' && n.on && n.facing === FOPP[f]) return true; // リピーターの前
      if (n?.rs === 'observer' && (this.pulse.get(k3(x + dx, y + dy, z + dz)) ?? 0) > 0 && FOPP[n.facing as Face] === FOPP[f]) return true;
    }
    return false;
  }

  /** 弱く動いているブロック：線が上にある、または となりの線がある */
  weak(x: number, y: number, z: number): boolean {
    if (!isSolid(this.host.world.get(x, y, z)) || this.def(x, y, z)?.rs) return false;
    for (const [dx, dy, dz] of SIX) if ((this.power.get(k3(x + dx, y + dy, z + dz)) ?? 0) > 0) return true;
    return false;
  }

  /** 装置（ランプ・ピストン・ドアなど）が 動かされているか */
  powered(x: number, y: number, z: number): boolean {
    for (const [dx, dy, dz] of SIX) {
      const nx = x + dx, ny = y + dy, nz = z + dz, n = this.def(nx, ny, nz);
      if (!n) continue;
      if (this.sourceOn(n)) { if (n.rs === 'torch' && dy === 1) continue; return true; } // たいまつは自分の下（くっついている所）は動かさない
      if ((this.power.get(k3(nx, ny, nz)) ?? 0) > 0) return true;
      if (n.rs === 'repeater' && n.on) { const [fx, , fz] = FV[n.facing as Face]; if (nx + fx === x && nz + fz === z && ny === y) return true; }
      if (n.rs === 'observer' && (this.pulse.get(k3(nx, ny, nz)) ?? 0) > 0) { const [bx, by, bz] = FV[FOPP[n.facing as Face]]; if (nx + bx === x && ny + by === y && nz + bz === z) return true; }
      if (this.strong(nx, ny, nz) || this.weak(nx, ny, nz)) return true;
    }
    return false;
  }

  /** 線の強さを 動力源から広げる */
  private spread() {
    const w = this.host.world;
    this.power.clear();
    const wires: [number, number, number][] = [];
    for (const k of this.comps) { const [x, y, z] = k.split(',').map(Number); if (this.def(x, y, z)?.rs === 'wire') wires.push([x, y, z]); }
    const q: [number, number, number, number][] = [];
    for (const [x, y, z] of wires) {
      let best = 0;
      for (const [dx, dy, dz] of SIX) {
        const nx = x + dx, ny = y + dy, nz = z + dz, n = this.def(nx, ny, nz);
        if (this.sourceOn(n)) best = 15;
        else if (n?.rs === 'repeater' && n.on) { const [fx, , fz] = FV[n.facing as Face]; if (nx + fx === x && nz + fz === z && ny === y) best = 15; }
        else if (n && isSolid(w.get(nx, ny, nz)) && this.strong(nx, ny, nz)) best = 15;
      }
      if (best) { this.power.set(k3(x, y, z), best); q.push([x, y, z, best]); }
    }
    while (q.length) {
      const [x, y, z, p] = q.shift()!;
      if (p <= 1) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        for (const dy of [0, 1, -1]) {
          const nx = x + dx, ny = y + dy, nz = z + dz;
          if (this.def(nx, ny, nz)?.rs !== 'wire') continue;
          if (dy === 1 && isSolid(w.get(x, y + 1, z))) continue; // 上がる所に ふたがある
          if (dy === -1 && isSolid(w.get(nx, y, nz))) continue; // 下がる所に かべがある
          const k = k3(nx, ny, nz);
          if ((this.power.get(k) ?? 0) >= p - 1) continue;
          this.power.set(k, p - 1);
          q.push([nx, ny, nz, p - 1]);
        }
      }
    }
    // 線の見た目（オン・オフ）
    const on = blockId('redstone_wire_on'), off = blockId('redstone_wire');
    for (const [x, y, z] of wires) {
      const want = (this.power.get(k3(x, y, z)) ?? 0) > 0 ? on : off;
      if (w.get(x, y, z) !== want) w.set(x, y, z, want);
    }
  }

  /** ボタンを押す・レバーを切りかえる（タップ） */
  press(x: number, y: number, z: number): boolean {
    const w = this.host.world, d = this.def(x, y, z);
    if (!d) return false;
    if (d.rs === 'lever') { w.set(x, y, z, blockId(d.on ? 'lever' : 'lever_on')); return true; }
    if (d.rs === 'button') {
      const base = d.key.replace(/_on$/, '');
      w.set(x, y, z, blockId(base + '_on'));
      this.buttons.set(k3(x, y, z), base === 'stone_button' ? R.stoneButton : R.woodButton);
      return true;
    }
    if (d.rs === 'repeater') {
      const k = k3(x, y, z), cur = this.delays.get(k) ?? R.repeaterDelays[0];
      const i = (R.repeaterDelays.indexOf(cur) + 1) % R.repeaterDelays.length;
      this.delays.set(k, R.repeaterDelays[i]);
      return true;
    }
    return false;
  }

  /** 1ティック */
  tick() {
    const w = this.host.world;
    this.tickN++;
    // ボタンが もどる・感圧板
    for (const [k, t] of [...this.buttons]) {
      if (t > 1) { this.buttons.set(k, t - 1); continue; }
      this.buttons.delete(k);
      const [x, y, z] = k.split(',').map(Number), d = this.def(x, y, z);
      if (d?.rs === 'button') w.set(x, y, z, blockId(d.key.replace(/_on$/, '')));
    }
    for (const k of this.comps) {
      const [x, y, z] = k.split(',').map(Number), d = this.def(x, y, z);
      if (d?.rs === 'plate') {
        const base = d.key.replace(/_on$/, '');
        const occ = this.host.occupied(x, y, z, base === 'wood_plate');
        if (occ !== !!d.on) w.set(x, y, z, blockId(occ ? base + '_on' : base));
      }
      if (d?.rs === 'observer') {
        const [fx, fy, fz] = FV[d.facing as Face];
        const front = w.get(x + fx, y + fy, z + fz);
        const last = this.watch.get(k);
        if (last !== undefined && last !== front) { this.pulse.set(k, R.observerPulse); this.dirty = true; }
        this.watch.set(k, front);
        const p = this.pulse.get(k) ?? 0;
        if (p > 0) { this.pulse.set(k, p - 1); if (p === 1) this.dirty = true; }
      }
    }
    // リピーターの おくれた変化
    for (const [k, p] of [...this.pending]) {
      if (--p.t > 0) continue;
      this.pending.delete(k);
      const [x, y, z] = k.split(',').map(Number), d = this.def(x, y, z);
      if (d?.rs !== 'repeater') continue;
      w.set(x, y, z, blockId(`repeater_${d.facing}${p.on ? '_on' : ''}`));
    }
    if (this.tickN % R.hopperEvery === 0) for (const k of this.comps) { const [x, y, z] = k.split(',').map(Number); if (this.def(x, y, z)?.rs === 'hopper' && !this.powered(x, y, z)) this.host.hopper(x, y, z); }
    if (!this.dirty) return;
    this.dirty = false;
    this.spread();
    // 装置
    for (const k of [...this.comps]) {
      const [x, y, z] = k.split(',').map(Number), d = this.def(x, y, z);
      if (!d) continue;
      if (d.rs === 'torch') {
        const off = this.strong(x, y - 1, z) || this.weak(x, y - 1, z);
        if (off === !!d.on) w.set(x, y, z, blockId(off ? 'redstone_torch_off' : 'redstone_torch'));
        continue;
      }
      if (d.rs === 'repeater') {
        const [bx, , bz] = FV[FOPP[d.facing as Face]];
        const back = this.def(x + bx, y, z + bz);
        const inp = (this.power.get(k3(x + bx, y, z + bz)) ?? 0) > 0 || this.sourceOn(back) || (back?.rs === 'repeater' && back.on && back.facing === d.facing) || this.strong(x + bx, y, z + bz);
        if (inp !== !!d.on && !this.pending.has(k)) this.pending.set(k, { t: this.delays.get(k) ?? R.repeaterDelays[0], on: inp });
        continue;
      }
      const pw = this.powered(x, y, z);
      if (d.rs === 'lamp') { if (pw !== !!d.on) w.set(x, y, z, blockId(pw ? 'redstone_lamp_on' : 'redstone_lamp')); continue; }
      if (d.rs === 'piston') { if (pw && !d.extended) this.extend(x, y, z, d); else if (!pw && d.extended) this.retract(x, y, z, d); continue; }
      const was = this.wasPowered.get(k) ?? false;
      this.wasPowered.set(k, pw);
      if (pw === was) continue;
      if (d.door) this.host.setDoor(x, y, z, pw);
      else if (d.explosive && pw) this.host.ignite(x, y, z, w.get(x, y, z));
      else if ((d.rs === 'dispenser' || d.rs === 'dropper') && pw) this.host.dispense(x, y, z, d.facing as Face, d.rs === 'dropper');
    }
  }

  /** ピストンで押せるか */
  static movable(d: BlockDef | undefined): boolean {
    if (!d) return true;
    if (d.hardness < 0 || d.key === 'obsidian' || d.key === 'bedrock' || d.container || d.key === 'chest' || d.key === 'furnace' || d.door || d.sign || d.deco) return false;
    if (d.rs === 'head' || (d.rs === 'piston' && d.extended)) return false;
    return true;
  }

  /** のびる：前の 12こまでのブロックを1マス押す（本家と同じ） */
  extend(x: number, y: number, z: number, d: BlockDef): boolean {
    const w = this.host.world, f = d.facing as Face, [dx, dy, dz] = FV[f];
    const line: [number, number, number, number][] = [];
    let cx = x + dx, cy = y + dy, cz = z + dz;
    for (let i = 0; i <= R.pushLimit; i++) {
      const id = w.get(cx, cy, cz);
      if (id === AIR || !isSolid(id)) break; // 空気・草・水は押しつぶす
      if (i === R.pushLimit || !Redstone.movable(block(id))) return false;
      line.push([cx, cy, cz, id]);
      cx += dx; cy += dy; cz += dz;
    }
    if (cy < 1 || cy > 126) return false;
    for (let i = line.length - 1; i >= 0; i--) { const [bx, by, bz, id] = line[i]; w.set(bx + dx, by + dy, bz + dz, id); }
    const pre = d.sticky ? 'sticky_piston' : 'piston';
    w.set(x + dx, y + dy, z + dz, blockId(`${pre}_head_${f}`));
    w.set(x, y, z, blockId(`${pre}_ext_${f}`));
    return true;
  }

  /** ちぢむ：粘着ピストンは 前のブロックを引っぱる */
  retract(x: number, y: number, z: number, d: BlockDef) {
    const w = this.host.world, f = d.facing as Face, [dx, dy, dz] = FV[f];
    const pre = d.sticky ? 'sticky_piston' : 'piston';
    const hx = x + dx, hy = y + dy, hz = z + dz;
    if (this.def(hx, hy, hz)?.rs === 'head') w.set(hx, hy, hz, AIR);
    if (d.sticky) {
      const id = w.get(hx + dx, hy + dy, hz + dz);
      if (id !== AIR && isSolid(id) && Redstone.movable(block(id))) { w.set(hx, hy, hz, id); w.set(hx + dx, hy + dy, hz + dz, AIR); }
    }
    w.set(x, y, z, blockId(`${pre}_${f}`));
  }
}

/** 置く時の向き（6方向）：見ている向きの反対（ピストン・ディスペンサーは こちらを向く。観察者は見ている向き） */
export function placeFacing(yaw: number, pitch: number, away = false): Face {
  let f: Face;
  if (pitch > 0.8) f = 'd'; else if (pitch < -0.8) f = 'u';
  else { const fx = -Math.sin(yaw), fz = -Math.cos(yaw); f = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 'e' : 'w') : (fz > 0 ? 's' : 'n'); }
  return away ? f : FOPP[f];
}
