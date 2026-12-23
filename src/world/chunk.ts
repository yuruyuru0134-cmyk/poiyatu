// チャンク：世界を 16×16×128 ブロックずつに区切った箱（04 技術設計書 3章）
import { CHUNK, HEIGHT } from '../core/balance';

export class Chunk {
  /** ブロック番号。256種類を超えたので 16ビット（74 章）。保存は 2バイトずつ（古い保存は1バイト） */
  readonly blocks = new Uint16Array(CHUNK * CHUNK * HEIGHT);
  /** プレイヤーが変更したか（保存対象になる） */
  modified = false;
  /** 形の作り直しが必要か */
  dirty = true;
  /** 湧き水の場所（ワールド座標。15 の 6章） */
  springs: [number, number, number][] = [];
  /** 前回の保存のあとにプレイヤーが変えた（次の保存で書く） */
  saveDirty = false;

  constructor(readonly cx: number, readonly cz: number) {}

  static index(x: number, y: number, z: number): number {
    return (y * CHUNK + z) * CHUNK + x;
  }

  get(x: number, y: number, z: number): number {
    if (y < 0 || y >= HEIGHT) return 0;
    return this.blocks[Chunk.index(x, y, z)];
  }

  set(x: number, y: number, z: number, id: number): void {
    if (y < 0 || y >= HEIGHT) return;
    this.blocks[Chunk.index(x, y, z)] = id;
  }
}

export function chunkKey(cx: number, cz: number): string {
  return cx + ',' + cz;
}
