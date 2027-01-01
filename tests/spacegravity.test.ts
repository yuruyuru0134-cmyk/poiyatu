import { describe, it, expect } from 'vitest';
import { turnWith, frameOf, toLocal, toWorld, cellToWorld, lookDir, anglesFor, upFor, nearestRock, surfaceDist, frameWorld, type Up } from '../src/gameplay/spaceGravity';
import { Player } from '../src/entity/player';
import { B } from '../src/core/balance';

const UPS: Up[] = ['px', 'nx', 'py', 'ny', 'pz', 'nz'];
const rock = { x: 0, y: 50, z: 0, r: 6 };

describe('106 衛星の 重さ', () => {
  it('T-106-1 6つの 向き：自分の「上」が その向きに なり、行って もどると 同じ 場所', () => {
    const want: Record<Up, number[]> = { px: [1, 0, 0], nx: [-1, 0, 0], py: [0, 1, 0], ny: [0, -1, 0], pz: [0, 0, 1], nz: [0, 0, -1] };
    for (const u of UPS) {
      const m = frameOf(u);
      expect(toWorld(m, 0, 1, 0).map((v) => v + 0)).toEqual(want[u]);
      const w = toWorld(m, ...(toLocal(m, 3.2, -7.5, 12.25) as [number, number, number]));
      expect(w[0]).toBeCloseTo(3.2); expect(w[1]).toBeCloseTo(-7.5); expect(w[2]).toBeCloseTo(12.25);
    }
  });
  it('T-106-2 マスの 番号の 変換は 点の 変換と 合う（逆さでも 同じ ブロックを 読む）', () => {
    for (const u of UPS) {
      const m = frameOf(u);
      for (const pt of [[0.3, 0.7, 0.2], [-4.6, 2.1, 9.9], [7.5, -3.25, -0.4]]) {
        const l = toLocal(m, pt[0], pt[1], pt[2]);
        const c = cellToWorld(m, Math.floor(l[0]), Math.floor(l[1]), Math.floor(l[2]));
        expect(c).toEqual(pt.map(Math.floor));
      }
    }
  });
  it('T-106-3 体の 向きを かえても 見ている 向きは そのまま', () => {
    const d = lookDir(frameOf('py'), 0.7, -0.3);
    for (const u of UPS) {
      const a = anglesFor(frameOf(u), d);
      const d2 = lookDir(frameOf(u), a.yaw, a.pitch);
      for (let i = 0; i < 3; i++) expect(d2[i]).toBeCloseTo(d[i], 3);
    }
  });
  it('T-106-4 立つ 面：上・下・横。かどでは 今の 面を 少し ひいき', () => {
    expect(upFor(rock, 0.5, 60, 0.5, null)).toBe('py');
    expect(upFor(rock, 0.5, 40, 0.5, null)).toBe('ny');
    expect(upFor(rock, 9, 50.5, 0.5, null)).toBe('px');
    expect(upFor(rock, 0.5, 50.5, -9, null)).toBe('nz');
    expect(upFor(rock, 7, 54.4, 0.5, 'py')).toBe('py'); // ほぼ かど：今の まま
  });
  it('T-106-5 重さが とどくのは 表面から field マスまで。飛び出した 衛星は のぞく', () => {
    const F = B.space.field;
    expect(nearestRock([rock], 0.5, 56 + F / 2, 0.5, F)).toBeTruthy();
    expect(nearestRock([rock], 0.5, 90, 0.5, F)).toBeNull();
    expect(nearestRock([rock], 0.5, 58, 0.5, F, rock)).toBeNull();
    expect(surfaceDist(rock, 0.5, 50.5, 0.5)).toBeLessThan(0);
  });
  it('T-106-6 逆さの 世界で 歩く 計算：衛星の 下に 立っても 落ちない', () => {
    // 世界の y=49 より下は 岩（逆さの 足場）。体の 上は 下向き（ny）
    const solid = (x: number, y: number, _z: number) => (y >= 49 && y <= 52 && Math.abs(x) < 10 ? 1 : 0);
    const m = frameOf('ny');
    const w = frameWorld(solid, m) as unknown as Parameters<Player['update']>[0];
    const p = new Player(); p.gravityMul = B.space.gravity; p.up = [0, -1, 0];
    [p.x, p.y, p.z] = toLocal(m, 0.5, 48.9, 0.5);
    for (let i = 0; i < 60; i++) p.update(w, { forward: 0, strafe: 0, jump: false, sneak: false, sprint: false }, 1 / 60);
    const [, wy] = toWorld(m, p.x, p.y, p.z);
    expect(p.onGround).toBe(true);
    expect(wy).toBeCloseTo(49, 1); // 足は 岩の 下の 面に ついた まま
  });
});

describe('106 かどを こえる', () => {
  it('T-106-7 上から 北の 面へ こえると、北を 向いていた 目は 下（衛星の 横の 面の 前）を 向く', () => {
    const v = turnWith([0, 1, 0], [0, 0, -1], [0, 0, -1]);
    expect(v.map((x) => Math.round(x) + 0)).toEqual([0, -1, 0]);
    // 横を 向いていた 目は そのまま
    expect(turnWith([0, 1, 0], [0, 0, -1], [1, 0, 0]).map((x) => Math.round(x) + 0)).toEqual([1, 0, 0]);
  });
});
