// 全画面表示（26 章）：基本は全画面。最初のタップで全画面にし、横向きに固定する
// （ブラウザの決まりで、全画面はタップなどの操作のあとでないと始められない）
// iPhone の Safari は全画面の命令に対応していないので、「ホーム画面に追加」を案内する
import { t } from '../core/i18n';

const KEY = 'poi.fullscreen';
type FsDoc = Document & { webkitFullscreenElement?: Element; webkitFullscreenEnabled?: boolean };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

const doc = document as FsDoc;
export const fullscreenSupported = (): boolean => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const isFullscreen = (): boolean => !!(doc.fullscreenElement || doc.webkitFullscreenElement);
/** ホーム画面から開いた（アプリのように動いている）か */
export const isStandalone = (): boolean =>
  window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function fullscreenWanted(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
export function setFullscreenWanted(on: boolean) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* 保存できなくても動く */ }
  if (on) enterFullscreen(); else exitFullscreen();
}

export function enterFullscreen() {
  if (!fullscreenSupported() || isFullscreen() || isStandalone()) return;
  const el = document.documentElement as FsEl;
  try {
    const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : (el.webkitRequestFullscreen?.(), undefined);
    Promise.resolve(p)
      .then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => { /* 枠の中（claude.ai など）では断られることがある。そのまま遊べる */ });
  } catch { /* 同上 */ }
}

export function exitFullscreen() {
  if (isFullscreen()) void document.exitFullscreen?.().catch(() => {});
}

/** タップのたびに、全画面でなければ全画面にする（設定がオンのとき） */
export function initFullscreen() {
  const onTap = () => { if (fullscreenWanted()) enterFullscreen(); };
  window.addEventListener('touchend', onTap, { passive: true, capture: true });
  window.addEventListener('click', onTap, { capture: true });
  // iPhone など全画面の命令が使えないとき：タイトルに案内を出す
  const hint = document.getElementById('fs-hint');
  if (hint && !fullscreenSupported() && !isStandalone()) { hint.textContent = t('fs.iosHint'); hint.hidden = false; }
}
