import { describe, expect, it } from 'vitest';
import { B } from '../src/core/balance';
import { anglesFor, frameOf, lookDir, toWorld, type Up } from '../src/gameplay/spaceGravity';
import { camUp, rotate, steer, turnSpeed, upForHead } from '../src/gameplay/spaceSteer';
import { repairMaterial } from '../src/gameplay/anvil';
import ja from '../src/i18n/ja.json';
import items from '../src/data/items.json';

const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

describe('110 章 宇宙の 向きかえと 防具の 修理', () => {
  it('T-110-1 回す 式：上の まわりに 90° で 前（-z）が 左（-x）へ', () => {
    const v = rotate([0, 0, -1], [0, 1, 0], Math.PI / 2);
    expect(v[0]).toBeCloseTo(-1); expect(v[2]).toBeCloseTo(0);
  });
  it('T-110-2 上を 向いていても 左右は 画面の 左右に 回る（頭の 向きは かわらない）', () => {
    const m = frameOf('py'), yaw = 0.4, pitch = 0.8;
    const head = camUp(m, yaw, pitch);
    const r = steer(m, yaw, pitch, 0.2, 0);
    expect(dot(r.up, head)).toBeCloseTo(1, 5);
    // 見る向きの かわった 角度が 回した 角度と 同じ（前は 上を 向くと 小さく なっていた）
    expect(Math.acos(Math.min(1, dot(r.look, lookDir(m, yaw, pitch))))).toBeCloseTo(0.2, 5);
  });
  it('T-110-3 上へ 回しつづけると 体の 上が 切りかわって 一回りできる（89° で 止まらない）', () => {
    let u: Up = 'py', yaw = 0, pitch = 0, total = 0;
    const start = lookDir(frameOf(u), yaw, pitch);
    let prev = start;
    for (let i = 0; i < 360; i++) {
      const r = steer(frameOf(u), yaw, pitch, 0, Math.PI / 180);
      u = upForHead(r.up, u);
      const a = anglesFor(frameOf(u), r.look); yaw = a.yaw; pitch = a.pitch;
      const now = lookDir(frameOf(u), yaw, pitch);
      total += Math.acos(Math.min(1, dot(now, prev))); prev = now;
      expect(Math.abs(pitch)).toBeLessThan(1.2); // 真上・真下に はりつかない
    }
    expect(total).toBeCloseTo(2 * Math.PI, 1);
    expect(dot(prev, start)).toBeCloseTo(1, 3);
  });
  it('T-110-4 頭が 少し ずれた くらいでは 上を かえない', () => {
    expect(upForHead(toWorld(frameOf('py'), 0, 0.9, 0.43), 'py')).toBe('py');
    expect(upForHead([0, 0.3, 0.95], 'py')).toBe('pz');
  });
  it('T-110-5 押しはじめは ゆっくり、押しつづけると 速く', () => {
    const S = B.space.steer;
    expect(turnSpeed(0)).toBeCloseTo(S.min);
    expect(turnSpeed(S.rampSec / 2)).toBeGreaterThan(S.min);
    expect(turnSpeed(10)).toBeCloseTo(S.max);
    expect(S.min).toBeLessThan(B.space.turnRate);
  });
  it('T-110-6 防具の 修理：材料が 決まっていて、修理台の 数値と 言葉が ある', () => {
    for (const k of ['leather_helmet', 'iron_chestplate', 'gold_leggings', 'diamond_boots']) expect(repairMaterial(k)).toBeTruthy();
    expect(B.repair.armor.count).toBeGreaterThan(0);
    expect(B.repair.armor.restore).toBeGreaterThan(0);
    for (const k of ['repair.pick', 'repair.need', 'repair.armorDone', 'repair.kitArmor', 'inv.armorWorn']) expect((ja as Record<string, string>)[k]).toBeTruthy();
  });
  it('T-110-7 どの 防具も 直す 材料が ある（宝の 防具や 宇宙服も）', () => {
    const none = (items as { key: string; armor?: unknown }[]).filter((i) => i.armor && !repairMaterial(i.key)).map((i) => i.key);
    expect(none).toEqual([]);
  });
});
