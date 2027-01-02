// ワールドマップ（38 の 1章）。歩いた所のまわりだけを、上から見た色で覚える
import { B } from '../core/balance';

const T = 16;
/** 1点の色と高さ。null＝まだ読み込まれていない（あとで描く） */
export type Sampler = (x: number, z: number) => { r: number; g: number; b: number; h: number } | null;

export class WorldMap {
  /** 16×16マスごと。1点 4バイト（赤・緑・青・高さ+1。高さ+1 が 0＝まだ見ていない） */
  readonly tiles = new Map<string, Uint8Array>();
  /** 保存してから 描きたした タイル（100 の 2：変わった タイルだけ 保存する） */
  readonly dirty = new Set<string>();
  private lastX = NaN;
  private lastZ = NaN;

  private tile(tx: number, tz: number, make: boolean): Uint8Array | undefined {
    const k = tx + ':' + tz;
    let t = this.tiles.get(k);
    if (!t && make) { t = new Uint8Array(T * T * 4); this.tiles.set(k, t); }
    return t;
  }

  /** その点を見たか。見ていれば [赤, 緑, 青, 高さ] */
  get(x: number, z: number): [number, number, number, number] | null {
    const tx = Math.floor(x / T), tz = Math.floor(z / T);
    const t = this.tile(tx, tz, false);
    if (!t) return null;
    const i = ((z - tz * T) * T + (x - tx * T)) * 4;
    return t[i + 3] ? [t[i], t[i + 1], t[i + 2], t[i + 3] - 1] : null;
  }

  /** 自分のいるマスが変わったら、まわりの円のうちまだ描いていない点を調べる。調べた点の数を返す */
  reveal(px: number, pz: number, sample: Sampler, radius = B.map.radius): number {
    const cx = Math.floor(px), cz = Math.floor(pz);
    if (cx === this.lastX && cz === this.lastZ) return 0;
    let n = 0;
    let missing = false;
    const r2 = radius * radius;
    for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dz * dz > r2) continue;
      const x = cx + dx, z = cz + dz;
      const tx = Math.floor(x / T), tz = Math.floor(z / T);
      const i = ((z - tz * T) * T + (x - tx * T)) * 4;
      const old = this.tile(tx, tz, false);
      if (old && old[i + 3]) continue;
      const s = sample(x, z);
      n++;
      if (!s) { missing = true; continue; }
      const t = this.tile(tx, tz, true)!;
      this.dirty.add(tx + ':' + tz);
      t[i] = s.r; t[i + 1] = s.g; t[i + 2] = s.b; t[i + 3] = Math.max(0, Math.min(254, s.h)) + 1;
    }
    // 読み込まれていない所があったら、次のティックでもう一度
    if (!missing) { this.lastX = cx; this.lastZ = cz; }
    return n;
  }

  /** その 点を 忘れる（掘った・置いた ときに 描き直す ため。109 章） */
  forget(x: number, z: number) {
    const tx = Math.floor(x / T), tz = Math.floor(z / T);
    const t = this.tile(tx, tz, false);
    if (!t) return;
    const i = ((z - tz * T) * T + (x - tx * T)) * 4;
    if (!t[i + 3]) return;
    t[i + 3] = 0; this.lastX = NaN; this.dirty.add(tx + ':' + tz);
  }

  /** 保存する タイル（コピー）を とりだして、しるしを 消す */
  takeDirty(): Map<string, Uint8Array> {
    const o = new Map<string, Uint8Array>();
    for (const k of this.dirty) { const t = this.tiles.get(k); if (t) o.set(k, t.slice()); }
    this.dirty.clear();
    return o;
  }

  /** 古い 保存（base64）から 読んだ ときは ぜんぶ 書きなおす */
  markAllDirty() { for (const k of this.tiles.keys()) this.dirty.add(k); }

  /** 保存用（タイルごとに base64）。古い 形。いまは 読むときだけ 使う */
  encode(): Record<string, string> {
    const o: Record<string, string> = {};
    for (const [k, t] of this.tiles) {
      let s = '';
      for (let i = 0; i < t.length; i++) s += String.fromCharCode(t[i]);
      o[k] = btoa(s);
    }
    return o;
  }

  static decode(o: Record<string, string> | undefined): WorldMap {
    const m = new WorldMap();
    for (const [k, v] of Object.entries(o ?? {})) {
      const s = atob(v);
      if (s.length !== T * T * 4) continue;
      const t = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
      m.tiles.set(k, t);
    }
    return m;
  }
}
