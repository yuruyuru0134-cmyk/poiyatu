import { describe, it, expect } from 'vitest';
import { Player } from '../src/entity/player';
import { World } from '../src/world/world';
import { B } from '../src/core/balance';
import { item } from '../src/core/registry';

describe('T-86 潜水ヘルメット・浮遊のブーツ（仕様書34）', () => {
  it('ヘルメットは頭、ブーツは足の防具', () => {
    expect(item('sensui_helmet')?.armor?.slot).toBe(0);
    expect(item('fuyu_boots')?.armor?.slot).toBe(3);
  });
  it('ブーツ：空中でジャンプを押すと上がり、落ちる速さはゆっくり', () => {
    const w = new World('gear');
    const p = new Player();
    p.x = 0.5; p.z = 0.5; p.y = 120; p.vy = 0;
    p.floatBoots = true;
    const inp = { forward: 0, strafe: 0, jump: true, sneak: false, sprint: false };
    p.update(w, inp, 0.05);
    expect(p.vy).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) p.update(w, { ...inp, jump: false }, 0.05);
    expect(p.vy).toBeGreaterThanOrEqual(-B.gear.floatFall - 1e-6);
    p.floatBoots = false;
    for (let i = 0; i < 40; i++) p.update(w, { ...inp, jump: false }, 0.05);
    expect(p.vy).toBeLessThan(-B.gear.floatFall);
  });
});
