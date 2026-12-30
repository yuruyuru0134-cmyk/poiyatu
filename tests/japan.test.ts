import { describe, it, expect } from 'vitest';
import { TerrainGenerator } from '../src/world/terrain';
import { CITIES, inland, japanInfluence, toBlock, latOf } from '../src/world/japan';
import { cityPlan } from '../src/world/villages';
import { ANIMAL_DEFS } from '../src/entity/mobs';
import { item } from '../src/core/registry';
import { SEA } from '../src/core/balance';
import B from '../src/data/balance.json';

describe('日本列島（96 章）', () => {
  const t = new TerrainGenerator('japan-seed');
  it('T-96-1：都市は 島の上で 平ら、まわりの都市と 重ならない', () => {
    for (const c of CITIES) {
      expect(t.heightAt(c.x, c.z), c.name).toBe(SEA + B.japan.cityAbove);
      for (const d of CITIES) if (d !== c) expect(Math.hypot(c.x - d.x, c.z - d.z), `${c.name}-${d.name}`).toBeGreaterThan(c.size + d.size);
    }
  });
  it('T-96-2：京都・大阪・東京・広島・青森が 本州に、各島に 町がある', () => {
    const honshu = CITIES.filter((c) => c.island === 'honshu').map((c) => c.key);
    for (const k of ['kyoto', 'osaka', 'tokyo', 'hiroshima', 'aomori']) expect(honshu).toContain(k);
    for (const isl of ['hokkaido', 'shikoku', 'kyushu', 'okinawa', 'sado', 'awaji']) expect(CITIES.some((c) => c.island === isl), isl).toBe(true);
  });
  it('T-96-3：島の まん中は 陸、島と島の間は 海。スポーンの あたりは ふつうの世界', () => {
    const [kx, kz] = toBlock(137.9, 35.9); // 中部地方
    expect(inland(kx, kz).v).toBeGreaterThan(0);
    expect(t.heightAt(kx, kz)).toBeGreaterThan(SEA);
    const [sx, sz] = toBlock(136.0, 31.0); // 太平洋
    expect(t.heightAt(sx, sz)).toBeLessThan(SEA);
    expect(japanInfluence(0, 0)).toBe(0);
    expect(Math.round(latOf(toBlock(135, 40)[1]))).toBe(40);
  });
  it('T-96-4：都市には 住む人の家と 名物がある', () => {
    for (const c of CITIES) {
      const p = cityPlan(t, c);
      expect(p.houses.length, c.name).toBeGreaterThan(0);
      expect(p.houses.length).toBeLessThanOrEqual(B.japan.maxResidents);
      if (c.style !== 'town' || c.size >= 8) expect(p.landmark, c.name).toBeTruthy();
    }
  });
  it('T-96-5：ヤマタノオロチと 三種の神器', () => {
    const o = ANIMAL_DEFS.yamata_orochi;
    expect(o.boss).toBe(true);
    expect(o.parts.filter((p) => p.r === 'head' || (p.r === 'deco' && p.s[0] === 0.75)).length).toBe(8); // 頭が 8つ
    expect(o.drops.some((d) => d.item === 'kusanagi_sword')).toBe(true);
    for (const k of ['kusanagi_sword', 'yata_mirror', 'yasakani_magatama', 'yashiori_sake']) expect(item(k), k).toBeTruthy();
    expect(CITIES.some((c) => c.style === 'izumo')).toBe(true);
  });
});

