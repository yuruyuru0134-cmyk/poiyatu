import { describe, it, expect } from 'vitest';
import { mobFallHurt } from '../src/entity/mobs';

describe('97 敵の落下ダメージ', () => {
  it('T-97-1 敵は 3マスまで平気、それより上は 1マスごとに 1', () => {
    expect(mobFallHurt('zombie', 3)).toBe(0);
    expect(mobFallHurt('zombie', 4)).toBe(1);
    expect(mobFallHurt('zombie', 10)).toBe(7);
    expect(mobFallHurt('tsuchigumo', 23)).toBe(20);
  });
  it('T-97-2 本家で落下に強い敵・ボス・空や水の敵は 0', () => {
    for (const k of ['magma_l', 'kazemaru', 'giant', 'yamata_orochi', 'hinokosei', 'umimori']) expect(mobFallHurt(k, 30)).toBe(0);
  });
  it('T-97-3 おとなしい動物と村人・テツノマモリは 0', () => {
    for (const k of ['nohara_gyu', 'mura_noufu', 'tetsu_mamori', 'yuki_bouzu', 'pig', 'chicken']) expect(mobFallHurt(k, 30)).toBe(0);
  });
});
