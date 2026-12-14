import './style.css';
import { t } from './core/i18n';
import { Game } from './game';
import { chooseCharacter, confirmDialog, confirmDialogInfo } from './ui/charScreens';
import { Sfx } from './audio/sfx';
import { FORMAT_VERSION, decodeFile, newWorldId, versionCheck, type PlayerSave, type WorldInfo } from './save/saveData';
import { askPersist, deleteWorld, listWorlds, loadWorld, saveWorld } from './save/store';

const sfx = new Sfx();

// 文言を入れる（data-t="キー"）
document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t!); });
(document.getElementById('seed') as HTMLInputElement).placeholder = t('title.seed');

const title = document.getElementById('title')!;
const loading = document.getElementById('loading')!;
const bar = document.getElementById('loadbar')!;
const worldsEl = document.getElementById('worlds')!;

async function play(info: WorldInfo, saved: { player: PlayerSave | null; chunks: Map<string, Uint8Array> } | null) {
  // 音の準備は「画面に触れた瞬間」にしかできないので、ここで作っておく（02 の 14.5）
  sfx.start();
  askPersist();
  title.hidden = true;
  // キャラを選ぶ（なければ作る）→ 遊ぶ（14 の 4章）
  const character = await chooseCharacter();
  if (!character) { title.hidden = false; return; }
  loading.hidden = false;
  const game = new Game(document.getElementById('game') as HTMLCanvasElement, info, character, saved);
  game.sfx = sfx;
  sfx.resume();
  (window as unknown as { __poi: Game }).__poi = game;
  await game.load((p) => { bar.style.width = `${Math.round(p * 100)}%`; });
  loading.hidden = true;
  document.getElementById('hud')!.hidden = false;
  game.hud.toast(`${character.name} で${saved ? '続きから' : '開始'}。${t('notice.prototype')}`, 3500);
  game.start();
  if (!saved) void game.saveNow(); // 作った世界をすぐ一覧に出す
}

function fmtDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** タイトル画面の「続きから遊ぶ」一覧（03 の S-02） */
async function renderWorlds() {
  let list: WorldInfo[] = [];
  try { list = await listWorlds(); } catch (e) { console.error(e); }
  worldsEl.innerHTML = '';
  if (!list.length) return;
  const h = document.createElement('h2');
  h.textContent = t('title.worlds');
  worldsEl.appendChild(h);
  for (const w of list) {
    const row = document.createElement('div');
    row.className = 'world';
    const info = document.createElement('div');
    info.className = 'winfo';
    info.innerHTML = '<b></b><span></span>';
    info.querySelector('b')!.textContent = w.name;
    info.querySelector('span')!.textContent = `最後に遊んだ日 ${fmtDate(w.lastPlayedAt)}・シード ${w.seed}`;
    const go = document.createElement('button');
    go.className = 'btn small go';
    go.textContent = '続きから';
    go.onclick = async () => {
      if (versionCheck(w.formatVersion) === 'too_new') { await confirmDialogInfo('新しい版で保存された世界です。アプリを更新してください'); return; }
      play(w, await loadWorld(w.worldId));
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
  play({ worldId: newWorldId(), formatVersion: FORMAT_VERSION, name: `世界 ${n}`, seed, createdAt: now, lastPlayedAt: now, lootedChests: [] }, null);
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
