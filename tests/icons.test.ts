import { describe, expect, it } from 'vitest';
import { finishIcon, iconMainColor, toolIconPixels } from '../src/ui/icons';
import items from '../src/data/items.json';

describe('79 道具・武具の見た目', () => {
  it('T-79-1 道具・武器・防具は 全部 アイコンがある', () => {
    const list = (items as { key: string; placeBlock?: string; tool?: unknown; weapon?: unknown; armor?: unknown }[]).filter((i) => !i.placeBlock && (i.tool || i.weapon || i.armor));
    for (const i of list) expect(toolIconPixels(i.key), i.key).toBeTruthy();
  });
  it('T-79-2 仕上げ：まわりに こい りんかく、左上は明るく 右下は暗く', () => {
    const raw: (string | null)[] = new Array(256).fill(null);
    for (let y = 6; y <= 9; y++) for (let x = 6; x <= 9; x++) raw[y * 16 + x] = '#808080';
    const f = finishIcon(raw);
    expect(f[5 * 16 + 7]).toBe('#303030'); // 上の りんかく（明るくした ふちの 0.32 倍）
    expect(f[6 * 16 + 9]).toBe('#808080'); // 右上のかど（明るい側と暗い側の 両方）は そのまま
    expect(f[6 * 16 + 7]).toBe('#979797'); // 上のふちは 明るく
    expect(f[9 * 16 + 7]).toBe('#666666'); // 下のふちは 暗く
    expect(f[0]).toBeNull();
  });
  it('T-79-3 木・石・鉄・ダイヤ・ネザライトの つるはしは 同じ形で 色だけちがう', () => {
    const shapeOf = (k: string) => toolIconPixels(k)!.map((c) => !!c).join('');
    const base = shapeOf('iron_pickaxe');
    for (const k of ['wooden_pickaxe', 'stone_pickaxe', 'diamond_pickaxe', 'netherite_pickaxe']) expect(shapeOf(k)).toBe(base);
    expect(iconMainColor('netherite_pickaxe')).not.toBe(iconMainColor('diamond_pickaxe'));
  });
});
