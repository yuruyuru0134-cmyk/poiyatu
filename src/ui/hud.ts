// 画面の表示（HUD・ポーズ・拾った物の一覧）。文言は ja.json から（03 UI設計書）
import { block, blockId, item } from '../core/registry';
import { t } from '../core/i18n';
import { tileDataURL } from '../render/atlas';
import { toolIconURL } from './icons';
import type { Game } from '../game';

export interface Slot {
  key: string;
  count: number;
  dur?: number;
  /** 耐久値が 0 になった道具（修理するまで使えない） */
  broken?: boolean;
}

const iconCache = new Map<string, string>();

// ハートと泡の絵（9×9 のドット絵を描く。オリジナル）
const HEART = ['.##...##.', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....', '.........'];
const BUBBLE = ['...###...', '..#...#..', '.#.##..#.', '.#.#...#.', '.#.....#.', '..#...#..', '...###...', '.........', '.........'];
function pixelIcon(rows: string[], fill: (x: number) => string | null): string {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 9;
  const c = cv.getContext('2d')!;
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch !== '#') return;
    const col = fill(x);
    if (col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }
  }));
  return cv.toDataURL();
}
const ICON = {
  full: pixelIcon(HEART, () => '#e3262a'),
  half: pixelIcon(HEART, (x) => (x < 5 ? '#e3262a' : '#3a1214')),
  empty: pixelIcon(HEART, () => '#3a1214'),
  bubble: pixelIcon(BUBBLE, () => '#9fd8ff'),
};

export class Hud {
  private hotbar = document.getElementById('hotbar')!;
  private toastEl = document.getElementById('toast')!;
  private fpsEl = document.getElementById('fps')!;
  private pauseEl = document.getElementById('pause')!;
  private invEl = document.getElementById('inventory')!;
  private toastTimer = 0;
  private heartsEl = document.getElementById('hearts')!;
  private bubblesEl = document.getElementById('bubbles')!;
  private hurtEl = document.getElementById('hurt')!;
  private deathEl = document.getElementById('death')!;
  private lastStatus = '';

  constructor(private game: Game) {
    document.getElementById('btn-pause')!.addEventListener('click', () => this.togglePause());
    document.getElementById('btn-inv')!.addEventListener('click', () => this.toggleInventory());
    document.getElementById('btn-view')!.addEventListener('click', () => this.game.toggleView());
    const ctl = this.pauseEl.querySelector('[data-act="control"]') as HTMLElement;
    const ctlLabel = () => { ctl.textContent = `操作方式：${this.game.settings.control === 'tap' ? 'タップで操作' : '十字線＋ボタン'}`; };
    ctl.addEventListener('click', () => {
      this.game.setControl(this.game.settings.control === 'tap' ? 'crosshair' : 'tap');
      ctlLabel();
    });
    ctlLabel();
    this.pauseEl.querySelector('[data-act="resume"]')!.addEventListener('click', () => this.togglePause());
    // 保存して終了：保存できたらタイトルに戻る（04 の 5章）
    this.pauseEl.querySelector('[data-act="quit"]')!.addEventListener('click', async () => {
      if (await this.game.saveNow()) location.reload();
    });
    // ワールドを書き出す（機種変更用の .poiworld ファイル）
    this.pauseEl.querySelector('[data-act="export"]')!.addEventListener('click', async () => {
      try {
        const name = this.game.info.name.replace(/[^\p{L}\p{N} _-]/gu, '');
        // claude.ai の中では、ファイルは downloads 機能で渡す（.poiworld は使えない形式なので .json にする）
        const rt = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
        const dl = rt?.use ? ((await Promise.race([rt.use('downloads'), new Promise((r) => setTimeout(() => r(null), 3000))])) as { save(r: { filename: string; data: Blob }): Promise<unknown> } | null) : null;
        if (dl) {
          await dl.save({ filename: `${name}.poiworld.json`, data: await this.game.exportFile(false) });
        } else {
          const blob = await this.game.exportFile();
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${name}.poiworld`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        }
        this.toast(t('save.exported'), 1500);
      } catch (e) {
        console.error(e);
        this.toast(t('save.failed'), 3500);
      }
    });
    this.pauseEl.querySelector('[data-act="help"]')!.addEventListener('click', () => {
      const h = this.pauseEl.querySelector('.help') as HTMLElement;
      h.hidden = !h.hidden;
    });
    this.invEl.addEventListener('click', () => this.toggleInventory());
    this.deathEl.querySelector('[data-act="respawn"]')!.addEventListener('click', () => this.game.respawn());
    this.renderHotbar();
    this.renderStatus();
  }

  icon(key: string): string {
    let u = iconCache.get(key);
    if (u) return u;
    const def = item(key);
    if (def?.placeBlock) {
      const b = block(blockId(def.placeBlock))!;
      u = tileDataURL(this.game.renderer.atlasCanvas, b.textures.side ?? b.textures.all!);
    } else u = toolIconURL(key) ?? '';
    if (!u) {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 48;
      const c = cv.getContext('2d')!;
      if (key === 'repair_kit') {
        // 修理キット：緑の箱に白い十字
        c.fillStyle = '#3f8f4e'; c.fillRect(8, 12, 32, 26);
        c.fillStyle = '#ffffff'; c.fillRect(21, 16, 6, 18); c.fillRect(15, 22, 18, 6);
      } else {
        c.fillStyle = key === 'coal' ? '#2a2a2e' : '#c8986a';
        c.fillRect(12, 12, 24, 24);
      }
      u = cv.toDataURL();
    }
    iconCache.set(key, u);
    return u;
  }

  renderHotbar() {
    const g = this.game;
    this.hotbar.innerHTML = '';
    g.slots.forEach((s, i) => {
      const el = document.createElement('button');
      el.className = 'slot' + (i === g.selected ? ' sel' : '') + (s.broken ? ' broken' : '');
      el.dataset.ui = 'slot';
      if (s.count > 0) {
        el.style.backgroundImage = `url(${this.icon(s.key)})`;
        const def = item(s.key);
        if (s.count !== Infinity && s.count > 1) el.insertAdjacentHTML('beforeend', `<span class="cnt">${s.count}</span>`);
        if (s.dur !== undefined && def?.tool) {
          const r = Math.max(0, s.dur / def.tool.durability);
          if (r < 1) el.insertAdjacentHTML('beforeend', `<span class="dur"><i style="width:${r * 100}%;background:${r > 0.5 ? '#5bbf3a' : r > 0.2 ? '#e6c229' : '#c0392b'}"></i></span>`);
        }
        el.title = def?.name ?? s.key;
      }
      el.addEventListener('pointerdown', (e) => { e.stopPropagation(); g.select(i); this.showName(i); });
      this.hotbar.appendChild(el);
    });
  }

  private showName(i: number) {
    const s = this.game.slots[i];
    if (s.count > 0) this.toast(item(s.key)?.name ?? s.key, 900);
  }

  toast(msg: string, ms = 1400) {
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }

  /** 時計（17 の 1章） */
  renderClock(day: number, clock: string, night: boolean) {
    const el = document.getElementById('clock')!;
    el.textContent = `${night ? '☾' : '☀'} ${t('time.day').replace('{n}', String(day))} ${clock}`;
  }

  /** 大きい敵の体力ゲージ（17 の 4章）。name が null なら隠す */
  renderBoss(name: string | null, ratio = 1) {
    const el = document.getElementById('bossbar')!;
    if (!name) { el.hidden = true; return; }
    el.hidden = false;
    el.querySelector('span')!.textContent = name;
    (el.querySelector('i') as HTMLElement).style.width = `${Math.max(0, ratio) * 100}%`;
  }

  /** ハート10個と、水中の泡10個（16 の 2章） */
  renderStatus() {
    const h = this.game.health;
    const bubbles = h.air < 300 ? Math.ceil((h.air / 300) * 10) : -1;
    const key = h.hp + ':' + bubbles;
    if (key === this.lastStatus) return;
    this.lastStatus = key;
    let html = '';
    for (let i = 0; i < 10; i++) html += `<img src="${h.hp >= i * 2 + 2 ? ICON.full : h.hp === i * 2 + 1 ? ICON.half : ICON.empty}" alt="">`;
    this.heartsEl.innerHTML = html;
    this.bubblesEl.innerHTML = bubbles < 0 ? '' : Array.from({ length: bubbles }, () => `<img src="${ICON.bubble}" alt="">`).join('');
  }

  /** ダメージを受けた：画面のふちが赤くなり、ハートが揺れる（03 の 4章） */
  hurt() {
    this.renderStatus();
    this.hurtEl.classList.add('on');
    requestAnimationFrame(() => requestAnimationFrame(() => this.hurtEl.classList.remove('on')));
    this.heartsEl.classList.remove('shake');
    void this.heartsEl.offsetWidth;
    this.heartsEl.classList.add('shake');
  }

  showDeath(cause: string) {
    (document.getElementById('death-cause') as HTMLElement).textContent = cause ? `原因：${cause}` : '';
    this.deathEl.hidden = false;
  }

  hideDeath() {
    this.deathEl.hidden = true;
  }

  setFps(fps: number) {
    this.fpsEl.textContent = `${fps} fps`;
  }

  togglePause() {
    const g = this.game;
    g.paused = !g.paused;
    this.pauseEl.hidden = !g.paused;
    if (g.paused) { g.input.releaseAll(); void g.saveNow(); } // ポーズしたら保存（04 の 5章）
  }

  toggleInventory() {
    this.invEl.hidden = !this.invEl.hidden;
    if (!this.invEl.hidden) this.renderInventory();
  }

  renderInventory() {
    if (this.invEl.hidden) return;
    const list = this.invEl.querySelector('.list')!;
    const entries = [...this.game.picked.entries()];
    // 持ち物：タップで選んでいるホットバーの枠と入れ替える（17 の 7章）
    const stock = document.createElement('div');
    stock.className = 'stock';
    this.game.storage.forEach((sl, i) => {
      const b = document.createElement('button');
      b.className = 'slot' + (sl.broken ? ' broken' : '');
      b.style.backgroundImage = `url(${this.icon(sl.key)})`;
      b.title = item(sl.key)?.name ?? sl.key;
      const def = item(sl.key);
      if (sl.dur !== undefined && def?.tool) {
        const r = Math.max(0, sl.dur / def.tool.durability);
        if (r < 1) b.insertAdjacentHTML('beforeend', `<span class="dur"><i style="width:${r * 100}%;background:${r > 0.5 ? '#5bbf3a' : r > 0.2 ? '#e6c229' : '#c0392b'}"></i></span>`);
      }
      b.addEventListener('click', (e) => { e.stopPropagation(); this.game.swapStorage(i); this.renderInventory(); this.toast(item(this.game.slots[this.game.selected].key)?.name ?? '', 900); });
      stock.appendChild(b);
    });
    const h1 = document.createElement('p');
    h1.textContent = t('inv.stock');
    const h2 = document.createElement('p');
    h2.textContent = t('inv.picked');
    list.innerHTML = entries.length
      ? entries.map(([k, n]) => `<div class="row${k === 'repair_kit' ? ' usable' : ''}" data-key="${k}"><img src="${this.icon(k)}" alt=""><span>${item(k)?.name ?? k}${k === 'repair_kit' ? '（タップで今の道具を直す）' : ''}</span><b>×${n}</b></div>`).join('')
      : `<p>${t('inv.empty')}</p>`;
    list.prepend(h1, stock, h2);
    list.querySelectorAll<HTMLElement>('.row.usable').forEach((row) => row.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.useRepairKit();
    }));
  }
}
