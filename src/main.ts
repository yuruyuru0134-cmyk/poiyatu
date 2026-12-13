import './style.css';
import { t } from './core/i18n';
import { Game } from './game';
import { chooseCharacter } from './ui/charScreens';
import { Sfx } from './audio/sfx';

const sfx = new Sfx();

// 文言を入れる（data-t="キー"）
document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t!); });
(document.getElementById('seed') as HTMLInputElement).placeholder = t('title.seed');

const title = document.getElementById('title')!;
const loading = document.getElementById('loading')!;
const bar = document.getElementById('loadbar')!;

document.getElementById('btn-play')!.addEventListener('click', async () => {
  const input = (document.getElementById('seed') as HTMLInputElement).value.trim();
  const seed = input || String(Math.floor(Math.random() * 1e9));
  // 音の準備は「画面に触れた瞬間」にしかできないので、ここで作っておく（02 の 14.5）
  sfx.start();
  title.hidden = true;
  // キャラを選ぶ（なければ作る）→ 遊ぶ（14 の 4章）
  const character = await chooseCharacter();
  if (!character) { title.hidden = false; return; }
  loading.hidden = false;
  const game = new Game(document.getElementById('game') as HTMLCanvasElement, seed, character);
  game.sfx = sfx;
  sfx.resume();
  (window as unknown as { __poi: Game }).__poi = game;
  await game.load((p) => { bar.style.width = `${Math.round(p * 100)}%`; });
  loading.hidden = true;
  document.getElementById('hud')!.hidden = false;
  game.hud.toast(`${character.name} で開始。${t('notice.prototype')}`, 3500);
  game.start();
});
