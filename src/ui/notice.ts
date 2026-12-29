// お知らせ（92 章）：通信に関する知らせを いちばん上に出す。出ている間は ゲームを止める
// 優先度：3＝通信（インターネットが切れた・つながった・ほかのアプリから もどった）、2＝新しい版、1＝作り手からのお知らせ
import { clearAlive } from '../render/quality';
import { B } from '../core/balance';
import { t } from '../core/i18n';

export interface Notice { id: string; level: 1 | 2 | 3; title: string; body: string; button?: string; action?: () => void }

const queue: Notice[] = [];
let shown: Notice | null = null;
let el: HTMLElement | null = null;

/** お知らせが出ているか（出ている間は ゲームの時間を止める） */
export const noticeOpen = () => !!shown;

/** 優先度の高い順にならべる（同じなら 来た順） */
export function sortQueue(q: Notice[]): Notice[] {
  return q.map((n, i) => [n, i] as const).sort((a, b) => b[0].level - a[0].level || a[1] - b[1]).map(([n]) => n);
}

/** お知らせを出す。もっと高い優先度が来たら、今のを うしろへ回して 先に出す */
export function pushNotice(n: Notice) {
  if (shown?.id === n.id || queue.some((q) => q.id === n.id)) return;
  // 「切れた」と「つながった」のように 同じ種類は 新しい方だけ
  const kind = n.id.split(':')[0];
  for (let i = queue.length - 1; i >= 0; i--) if (queue[i].id.split(':')[0] === kind) queue.splice(i, 1);
  if (shown && shown.id.split(':')[0] === kind) { shown = null; }
  if (shown && n.level > shown.level) { queue.unshift(shown); shown = null; }
  queue.push(n);
  const s = sortQueue(queue); queue.length = 0; queue.push(...s);
  if (!shown) next();
}

function next() {
  shown = queue.shift() ?? null;
  const box = root();
  if (!shown) { box.hidden = true; return; }
  box.hidden = false;
  box.className = `lv${shown.level}`;
  box.querySelector('h3')!.textContent = shown.title;
  box.querySelector('p')!.textContent = shown.body;
  const btn = box.querySelector('button')!;
  btn.textContent = shown.button ?? t('notice.ok');
  btn.focus();
}

function root(): HTMLElement {
  if (el) return el;
  el = document.createElement('section');
  el.id = 'notice';
  el.hidden = true;
  el.innerHTML = '<div class="nbox" role="alertdialog" aria-live="assertive"><h3></h3><p></p><button class="btn"></button></div>';
  el.querySelector('button')!.addEventListener('click', () => { const a = shown?.action; shown = null; a?.(); next(); });
  document.body.appendChild(el);
  return el;
}

/** 見はり：インターネットの つながり・ほかのアプリから もどった・新しい版・作り手からのお知らせ */
export function watchNotices(buildId: string) {
  const N = B.notice;
  addEventListener('offline', () => pushNotice({ id: 'net:off', level: 3, title: t('notice.offTitle'), body: t('notice.offBody') }));
  addEventListener('online', () => pushNotice({ id: 'net:on', level: 3, title: t('notice.onTitle'), body: t('notice.onBody') }));
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > N.awayMs) pushNotice({ id: 'away:' + hiddenAt, level: 3, title: t('notice.awayTitle'), body: t('notice.awayBody') });
    hiddenAt = 0;
    void poll();
  });
  const seen = new Set<string>(readSeen());
  async function poll() {
    if (!navigator.onLine) return;
    // 新しい版
    try {
      const v = await (await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' })).json() as { build?: string };
      if (v.build && buildId && v.build !== buildId) pushNotice({ id: 'update:' + v.build, level: 2, title: t('notice.updTitle'), body: t('notice.updBody'), button: t('notice.reload'), action: () => { clearAlive(); location.reload(); } });
    } catch { /* このページには 版の ファイルが無い（Claude版など） */ }
    // 作り手からの お知らせ（public/news.json）
    try {
      const list = await (await fetch(`news.json?t=${Date.now()}`, { cache: 'no-store' })).json() as { id: string; title: string; body: string; until?: string }[];
      for (const n of list) {
        if (seen.has(n.id) || (n.until && Date.now() > Date.parse(n.until))) continue;
        seen.add(n.id); writeSeen([...seen]);
        pushNotice({ id: 'news:' + n.id, level: 1, title: n.title, body: n.body });
      }
    } catch { /* お知らせの ファイルが無い */ }
  }
  setTimeout(() => void poll(), N.firstMs);
  setInterval(() => { if (!document.hidden) void poll(); }, N.everyMs);
}

function readSeen(): string[] { try { return JSON.parse(localStorage.getItem('poi.newsSeen') ?? '[]'); } catch { return []; } }
function writeSeen(a: string[]) { try { localStorage.setItem('poi.newsSeen', JSON.stringify(a.slice(-100))); } catch { /* 保存できない */ } }
