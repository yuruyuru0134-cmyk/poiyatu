import './style.css';
import { t } from './core/i18n';
import { Game } from './game';
import { applyLayout } from './ui/layout';
import { pushNotice, watchNotices } from './ui/notice';
import { QUALITY_NAME, crashedBefore } from './render/quality';
import { blockId } from './core/registry';
import { characterForWorld, confirmDialog, confirmDialogInfo } from './ui/charScreens';
import { Sfx } from './audio/sfx';
import { Bgm } from './audio/bgm';
import { FORMAT_VERSION, decodeFile, newWorldId, versionCheck, type PlayerSave, type WorldInfo } from './save/saveData';
import { askPersist, deleteWorld, listWorlds, loadWorld, saveWorld, store } from './save/store';
import { initFullscreen } from './ui/fullscreen';
applyLayout(); // 91 章：最初の画面から 画面に合わせる
window.addEventListener('resize', () => applyLayout());
watchNotices(typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : ''); // 92 章：通信のお知らせ
// 101 章：前回 とつぜん 終わっていたら 知らせる（画質は 1だん 下げて ある）
if (crashedBefore) pushNotice({ id: 'crash:' + crashedBefore.at, level: 3, title: t('crash.title'), body: t('crash.body', { q: t('gfx.' + QUALITY_NAME) }) });

// 全画面表示：最初のタップから（26 章）
initFullscreen();

const sfx = new Sfx();
const bgm = new Bgm();
(window as unknown as { __Bgm: typeof Bgm }).__Bgm = Bgm; // 確認・試聴用
// タイトルの曲：画面に一度触れたら流す（02 の 14.5）
const titleMusic = () => { sfx.start(); bgm.attach(sfx.ctx); sfx.resume(); if (!bgm.scene) bgm.play('title'); };
document.addEventListener('pointerdown', titleMusic, { once: true });

// 文言を入れる（data-t="キー"）
document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t!); });
(document.getElementById('seed') as HTMLInputElement).placeholder = t('title.seed');

const title = document.getElementById('title')!;
const loading = document.getElementById('loading')!;
const bar = document.getElementById('loadbar')!;
const worldsEl = document.getElementById('worlds')!;
// 遊び方の選択（19 の 5章）：サバイバル／クリエイティブ
let mode: 'survival' | 'creative' | 'hardcore' = 'survival';
document.querySelectorAll<HTMLButtonElement>('#modes [data-mode]').forEach((b) => b.addEventListener('click', async () => {
  // ハードコア（68 章）：うっかり選ばないよう 2回たしかめる
  if (b.dataset.mode === 'hardcore' && mode !== 'hardcore' && !(await confirmDialog(t('hc.confirm1')) && await confirmDialog(t('hc.confirm2')))) return;
  mode = b.dataset.mode as typeof mode;
  document.querySelectorAll('#modes [data-mode]').forEach((x) => x.classList.toggle('on', x === b));
}));

async function play(info: WorldInfo, saved: { player: PlayerSave | null; chunks: Map<string, Uint8Array> } | null) {
  // 音の準備は「画面に触れた瞬間」にしかできないので、ここで作っておく（02 の 14.5）
  sfx.start();
  askPersist();
  title.hidden = true;
  // キャラ：世界ごと（14 の 4章 v0.8.3）。その世界のキャラがなければ作る → 世界の保存データに入れる
  const character = await characterForWorld(info.character);
  if (!character) { title.hidden = false; return; }
  info.character = character;
  loading.hidden = false;
  const game = new Game(document.getElementById('game') as HTMLCanvasElement, info, character, saved);
  game.sfx = sfx;
  bgm.attach(sfx.ctx);
  bgm.setSeed(String(info.seed));
  game.bgm = bgm;
  sfx.resume();
  (window as unknown as { __poi: Game }).__poi = game;
  (window as unknown as { __poiId: typeof blockId }).__poiId = blockId; // 確認用
  await game.load((p) => { bar.style.width = `${Math.round(p * 100)}%`; });
  loading.hidden = true;
  document.getElementById('hud')!.hidden = false;
  game.hud.toast(`${character.name} で${saved ? '続きから' : '開始'}。${t('notice.prototype')}`, 3500);
  game.start();
  if (game.spectator) game.hud.toast(t('hc.spectate'), 4000); // ハードコアで倒れた世界（68 章）
  else game.hud.mquiz.show(saved ? 'resume' : 'start'); // 始める時のクイズ（48 章）
  if (!saved) void game.saveNow(); // 作った世界をすぐ一覧に出す
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** タイトル画面の「続きから遊ぶ」一覧（03 の S-02） */
async function renderWorlds() {
  worldsEl.textContent = '保存データを読み込み中…';
  let list: WorldInfo[] = [];
  let failed = false;
  try { list = await listWorlds(); } catch (e) { console.error(e); failed = true; }
  const kind = (await store()).kind;
  worldsEl.innerHTML = '';
  const where = document.createElement('p');
  where.className = 'note';
  where.textContent = failed ? '保存データを読み込めませんでした' : kind === 'cloud' ? '保存先：Claude のアカウント（別の端末でも続きから遊べます）' : '保存先：このブラウザの中';
  worldsEl.appendChild(where);
  if (!list.length) return;
  const h = document.createElement('h2');
  h.textContent = `${t('title.worlds')}（${list.length}件）`;
  worldsEl.appendChild(h);
  for (const w of list) {
    const row = document.createElement('div');
    row.className = 'world';
    const info = document.createElement('div');
    info.className = 'winfo';
    info.innerHTML = '<b></b><span></span>';
    info.querySelector('b')!.textContent = w.name;
    info.querySelector('span')!.textContent = `${(w.hardcoreOver ? t('hc.badge') : t('title.mode.' + (w.mode ?? 'creative')))}・最後に遊んだ日 ${fmtDate(w.lastPlayedAt)}・シード ${w.seed}`;
    const go = document.createElement('button');
    go.className = 'btn small go';
    go.textContent = '続きから';
    go.onclick = async () => {
      if (versionCheck(w.formatVersion) === 'too_new') { await confirmDialogInfo('新しい版で保存された世界です。アプリを更新してください'); return; }
      go.disabled = true;
      go.textContent = '読み込み中…';
      try {
        play(w, await loadWorld(w.worldId));
      } catch (e) {
        console.error(e);
        await confirmDialogInfo(`読み込めませんでした：${e instanceof Error ? e.message : String(e)}`);
      } finally {
        go.disabled = false;
        go.textContent = '続きから';
      }
    };
    const del = document.createElement('button');
    del.className = 'btn small danger';
    del.textContent = '消す';
    del.onclick = async () => {
      if (await confirmDialog(`「${w.name}」を消しますか？元に戻せません。`)) { await deleteWorld(w.worldId); renderWorlds(); }
    };
    row.append(info, go, del);
    worldsEl.appendChild(row);
  }
}

document.getElementById('btn-play')!.addEventListener('click', async () => {
  const input = (document.getElementById('seed') as HTMLInputElement).value.trim();
  const seed = input || String(Math.floor(Math.random() * 1e9));
  let n = 1;
  try { n = (await listWorlds()).length + 1; } catch { /* 保存できない環境でも遊べるようにする */ }
  const now = new Date().toISOString();
  play({ worldId: newWorldId(), formatVersion: FORMAT_VERSION, name: `世界 ${n}`, seed, createdAt: now, lastPlayedAt: now, lootedChests: [], mode }, null);
});

// ファイルから読み込む（機種変更用。04 の 5章）
const fileInput = document.getElementById('import-file') as HTMLInputElement;
document.getElementById('btn-import')!.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const f = fileInput.files?.[0];
  fileInput.value = '';
  if (!f) return;
  try {
    const { world, player, chunks } = await decodeFile(new Uint8Array(await f.arrayBuffer()));
    // 同じ世界を2回読み込んでも上書きしないよう、新しい番号を付ける
    world.worldId = newWorldId();
    world.lastPlayedAt = new Date().toISOString();
    await saveWorld(world, player, chunks);
    await confirmDialogInfo(`「${world.name}」を${t('save.imported')}`);
    renderWorlds();
  } catch (e) {
    await confirmDialogInfo(e instanceof Error ? e.message : '読み込めませんでした');
  }
});

renderWorlds();
