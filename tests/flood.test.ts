import { describe, it, expect } from 'vitest';
import { blockId } from '../src/core/registry';

// 水の流れ込み（13 の 2.3）は Game の中の処理なので、ここではルールに使う番号だけ確かめる
describe('データ', () => {
  it('修理台と修理キットが登録されている', async () => {
    const { item } = await import('../src/core/registry');
    expect(blockId('repair_table')).toBe(24);
    expect(item('repair_kit')?.repairKit).toBe(true);
  });
});
