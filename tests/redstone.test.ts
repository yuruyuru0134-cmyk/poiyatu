import { describe, expect, it } from 'vitest';
import { World } from '../src/world/world';
import { Redstone, type RsHost } from '../src/gameplay/redstone';
import { blockId, block, isSolid } from '../src/core/registry';
import { B } from '../src/core/balance';

function setup() {
  const w = new World('rs-test');
  for (let cx = -1; cx <= 1; cx++) for (let cz = -1; cz <= 1; cz++) w.ensureChunk(cx, cz);
  const Y = 100;
  for (let x = -2; x < 30; x++) for (let z = -3; z < 4; z++) { w.set(x, Y - 1, z, blockId('stone')); for (let y = Y; y < Y + 5; y++) w.set(x, y, z, 0); }
  const fired: string[] = [];
  const host: RsHost = { world: w, occupied: () => false, ignite: (x, y, z) => fired.push(`bomb ${x},${y},${z}`), setDoor: () => {}, dispense: () => {}, hopper: () => {} };
  const rs = new Redstone(host);
  w.onSet = (x, y, z, o, n) => rs.changed(x, y, z, o, n);
  return { w, rs, Y, fired };
}
const run = (rs: Redstone, n: number) => { for (let i = 0; i < n; i++) rs.tick(); };

describe('74 レッドストーン', () => {
  it('T-74-1 線は1マスごとに1へる。15マス先まで届き、16マス目は消える（本家と同じ）', () => {
    const { w, rs, Y } = setup();
    w.set(0, Y, 0, blockId('redstone_block'));
    for (let x = 1; x <= 17; x++) w.set(x, Y, 0, blockId('redstone_wire'));
    run(rs, 2);
    expect(rs.power.get(`1,${Y},0`)).toBe(15);
    expect(rs.power.get(`15,${Y},0`)).toBe(1);
    expect(rs.power.get(`16,${Y},0`) ?? 0).toBe(0);
    expect(w.get(1, Y, 0)).toBe(blockId('redstone_wire_on'));
  });
  it('T-74-2 レバーでランプがつく・消える', () => {
    const { w, rs, Y } = setup();
    w.set(0, Y, 0, blockId('lever'));
    w.set(1, Y, 0, blockId('redstone_wire'));
    w.set(2, Y, 0, blockId('redstone_lamp'));
    run(rs, 2);
    expect(w.get(2, Y, 0)).toBe(blockId('redstone_lamp'));
    rs.press(0, Y, 0); run(rs, 2);
    expect(w.get(2, Y, 0)).toBe(blockId('redstone_lamp_on'));
    rs.press(0, Y, 0); run(rs, 2);
    expect(w.get(2, Y, 0)).toBe(blockId('redstone_lamp'));
  });
  it('T-74-3 たいまつは くっついているブロックが動くと消える（逆にする）', () => {
    const { w, rs, Y } = setup();
    w.set(5, Y, 0, blockId('stone'));
    w.set(5, Y + 1, 0, blockId('redstone_torch'));
    w.set(3, Y, 0, blockId('lever'));
    w.set(4, Y, 0, blockId('redstone_wire'));
    run(rs, 2);
    expect(block(w.get(5, Y + 1, 0))!.on).toBe(true);
    rs.press(3, Y, 0); run(rs, 3);
    expect(block(w.get(5, Y + 1, 0))!.on).toBeFalsy();
  });
  it('T-74-4 ボタンは石1秒（20ティック）でもどる', () => {
    const { w, rs, Y } = setup();
    w.set(0, Y, 0, blockId('stone_button'));
    rs.press(0, Y, 0);
    expect(block(w.get(0, Y, 0))!.on).toBe(true);
    run(rs, B.redstone.stoneButton + 1);
    expect(block(w.get(0, Y, 0))!.on).toBeFalsy();
  });
  it('T-74-5 ピストンは前のブロックを押す。粘着ピストンは引っぱる。黒曜石は押せない', () => {
    const { w, rs, Y } = setup();
    w.set(0, Y, 0, blockId('sticky_piston_e'));
    w.set(1, Y, 0, blockId('cobblestone'));
    w.set(0, Y, 1, blockId('lever'));
    run(rs, 2);
    rs.press(0, Y, 1); run(rs, 3);
    expect(w.get(2, Y, 0)).toBe(blockId('cobblestone'));
    expect(w.get(1, Y, 0)).toBe(blockId('sticky_piston_head_e'));
    rs.press(0, Y, 1); run(rs, 3);
    expect(w.get(1, Y, 0)).toBe(blockId('cobblestone'));
    expect(w.get(0, Y, 0)).toBe(blockId('sticky_piston_e'));
    w.set(1, Y, 0, blockId('obsidian'));
    rs.press(0, Y, 1); run(rs, 3);
    expect(w.get(1, Y, 0)).toBe(blockId('obsidian'));
    expect(isSolid(w.get(0, Y, 0))).toBe(true);
  });
  it('T-74-6 リピーターは遅れて伝え、爆弾に火がつく', () => {
    const { w, rs, Y, fired } = setup();
    w.set(0, Y, 0, blockId('lever'));
    w.set(1, Y, 0, blockId('repeater_e'));
    w.set(2, Y, 0, blockId('bomb'));
    run(rs, 2);
    rs.press(0, Y, 0); run(rs, 1);
    expect(fired.length).toBe(0);
    run(rs, 4);
    expect(fired.length).toBe(1);
  });
});
