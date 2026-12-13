import './style.css';
import { t } from './core/i18n';
import { Game } from './game';

// 文言を入れる（data-t="キー"）
document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t!); });
(document.getElementById('seed') as HTMLInputElement).placeholder = t('title.seed');

const title = document.getElementById('title')!;
const loading = document.getElementById('loading')!;
const bar = document.getElementById('loadbar')!;

document.getElementById('btn-play')!.addEventListener('click', async () => {
  const input = (document.getElementById('seed') as HTMLInputElement).value.trim();
  const seed = input || String(Math.floor(Math.random() * 1e9));
  title.hidden = true;
  loading.hidden = false;
  const game = new Game(document.getElementById('game') as HTMLCanvasElement, seed);
  game.sfx.start(); // 画面に触れたこの瞬間に音の準備をする（02 の 14.5）
  (window as unknown as { __poi: Game }).__poi = game;
  await game.load((p) => { bar.style.width = `${Math.round(p * 100)}%`; });
  loading.hidden = true;
  document.getElementById('hud')!.hidden = false;
  game.hud.toast(t('notice.prototype'), 3500);
  game.start();
});
