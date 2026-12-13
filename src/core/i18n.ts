// 表示文言はすべて ja.json から取る（03 UI設計書 6章）
import ja from '../i18n/ja.json';

const dict = ja as Record<string, string>;

export function t(key: string, vars: Record<string, string | number> = {}): string {
  let s = dict[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
