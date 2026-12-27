import { describe, it, expect } from 'vitest';
import { sortQueue, type Notice } from '../src/ui/notice';

describe('お知らせ（92 章）', () => {
  it('T-92-1：通信のお知らせ（3）が いちばん先、同じ優先度は 来た順', () => {
    const q: Notice[] = [
      { id: 'news:a', level: 1, title: '', body: '' },
      { id: 'update:1', level: 2, title: '', body: '' },
      { id: 'net:off', level: 3, title: '', body: '' },
      { id: 'news:b', level: 1, title: '', body: '' },
    ];
    expect(sortQueue(q).map((n) => n.id)).toEqual(['net:off', 'update:1', 'news:a', 'news:b']);
  });
});
