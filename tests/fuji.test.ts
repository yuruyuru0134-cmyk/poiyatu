import { describe, it, expect } from 'vitest';
import { FUJI, fujiHeight } from '../src/world/japan';
import { HEIGHT, SEA } from '../src/core/balance';
describe('104 富士山', () => {
  it('T-104-1 静岡と 山梨の さかいの 場所（経度 138.73・緯度 35.36）に ある', () => {
    expect(fujiHeight(FUJI.x, FUJI.z)).toBeGreaterThan(SEA + 40);
    expect(fujiHeight(FUJI.x + 200, FUJI.z)).toBe(-1);
  });
  it('T-104-2 すそは ひろく、上ほど 急。てっぺんは 火口で くぼむ', () => {
    const at = (d: number) => fujiHeight(FUJI.x + d, FUJI.z);
    expect(at(60) - at(70)).toBeLessThan(at(10) - at(20)); // 下は ゆるやか
    expect(at(0)).toBeLessThan(FUJI.rimY); // 火口
    expect(FUJI.rimY).toBeLessThanOrEqual(HEIGHT - 4);
    expect(FUJI.rimY).toBeGreaterThan(SEA + 50);
  });
  it('T-104-3 地形でも いちばん 高く なる（ふつうの 上限 108 を こえる）', async () => {
    const { TerrainGenerator } = await import('../src/world/terrain');
    const t = new TerrainGenerator('fuji');
    expect(t.heightAt(FUJI.x + 5, FUJI.z)).toBeGreaterThan(HEIGHT - 20);
  });
});

describe('104 富士山の 湧き水', () => {
  it('T-104-4 富士山には 湧き水（滝）を 置かない', async () => {
    const { TerrainGenerator } = await import('../src/world/terrain');
    const { CHUNK } = await import('../src/core/balance');
    const t = new TerrainGenerator('fuji');
    let n = 0;
    for (let cx = -3; cx <= 3; cx++) for (let cz = -3; cz <= 3; cz++) n += t.generate(Math.floor(FUJI.x / CHUNK) + cx, Math.floor(FUJI.z / CHUNK) + cz).springs.length;
    expect(n).toBe(0);
  });
});
