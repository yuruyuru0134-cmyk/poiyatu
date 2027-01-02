import { describe, expect, it } from 'vitest';
import { B } from '../src/core/balance';
import { aimDir, angleDiff, offAngle, pickEnemy } from '../src/gameplay/faceEnemy';
import { anglesFor, IDENTITY, lookDir } from '../src/gameplay/spaceGravity';
import ja from '../src/i18n/ja.json';

const front = lookDir(IDENTITY, 0, 0); // -z を 見ている
const mob = (x: number, z: number, hostile = true) => ({ x, y: 0, z, h: 1.8, hostile });

describe('111 章 敵の ほうを むく', () => {
  it('T-111-1 うしろの 敵を えらび、その ほうへ 向く 角度が 出る', () => {
    const t = pickEnemy(0, 1.6, 0, front, [mob(0, 6)])!;
    expect(t).toBeTruthy();
    const a = anglesFor(IDENTITY, aimDir(0, 1.6, 0, t));
    expect(Math.abs(angleDiff(0, a.yaw))).toBeCloseTo(Math.PI, 1);
    expect(offAngle(0, 1.6, 0, lookDir(IDENTITY, a.yaw, a.pitch), t)).toBeLessThan(0.01);
  });
  it('T-111-2 正面に いない 敵を 先に：正面の 近い 敵より うしろの 敵', () => {
    const f = mob(0, -3), b = mob(0, 10);
    expect(pickEnemy(0, 1.6, 0, front, [f, b])).toBe(b);
    // 全部 正面なら いちばん 近い 敵
    expect(pickEnemy(0, 1.6, 0, front, [mob(0, -8), f])).toBe(f);
  });
  it('T-111-3 動物・遠すぎる 敵は えらばない', () => {
    expect(pickEnemy(0, 1.6, 0, front, [mob(0, 5, false), mob(0, B.faceEnemy.range + 5)])).toBeNull();
  });
  it('T-111-4 近い 回り方：350° でなく -10°', () => {
    expect(angleDiff(0.1, -0.1 + Math.PI * 2)).toBeCloseTo(-0.2);
    expect(angleDiff(3, -3)).toBeCloseTo(2 * Math.PI - 6);
  });
  it('T-111-5 数値と 言葉', () => {
    expect(B.faceEnemy.turnMs).toBeGreaterThan(0);
    for (const k of ['face.turned', 'face.none']) expect((ja as Record<string, string>)[k]).toBeTruthy();
  });
});
