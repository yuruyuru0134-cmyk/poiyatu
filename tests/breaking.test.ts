import { describe, it, expect } from 'vitest';
import { breakTicks } from '../src/gameplay/breaking';
import { blockId } from '../src/core/registry';

// 13 の 2.1：アイテムが出るなら 硬さ×1.5秒÷速さ、出ないなら 硬さ×5秒÷速さ
// 試作版は全体を 2倍速にしている（balance.json の speedMultiplier）
describe('壊れるまでの時間', () => {
  it('土を素手で：0.5×1.5÷2＝0.375秒→8ティック', () => {
    expect(breakTicks(blockId('dirt'), null)).toBe(8);
  });
  it('石を素手で：アイテムが出ないので 1.5×5÷2＝3.75秒＝75ティック', () => {
    expect(breakTicks(blockId('stone'), null)).toBe(75);
  });
  it('石を鉄のツルハシで：1.5×1.5÷6÷2＝0.1875秒→4ティック', () => {
    expect(breakTicks(blockId('stone'), 'iron_pickaxe')).toBe(4);
  });
  it('岩盤は壊せない', () => {
    expect(breakTicks(blockId('bedrock'), 'iron_pickaxe')).toBe(Infinity);
  });
  it('爆弾は一瞬で壊れる', () => {
    expect(breakTicks(blockId('bomb'), null)).toBe(1);
  });
});
