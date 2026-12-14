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

export class Hud {
  private hotbar = document.getElementById('hotbar')!;
  private toastEl = document.getElementById('toast')!;
  private fpsEl = document.getElementById('fps')!;
  private pauseEl = document.getElementById('pause')!;
  private invEl = document.getElementById('inventory')!;
  private toastTimer = 0;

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
    this.pauseEl.querySelector('[data-act="new"]')!.addEventListener('click', () => { location.hash = ''; location.reload(); });
    this.pauseEl.querySelector('[data-act="help"]')!.addEventListener('click', () => {
      const h = this.pauseEl.querySelector('.help') as HTMLElement;
      h.hidden = !h.hidden;
    });
    this.invEl.addEventListener('click', () => this.toggleInventory());
    this.renderHotbar();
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

  setFps(fps: number) {
    this.fpsEl.textContent = `${fps} fps`;
  }

  togglePause() {
    const g = this.game;
    g.paused = !g.paused;
    this.pauseEl.hidden = !g.paused;
    if (g.paused) g.input.releaseAll();
  }

  toggleInventory() {
    this.invEl.hidden = !this.invEl.hidden;
    if (!this.invEl.hidden) this.renderInventory();
  }

  renderInventory() {
    if (this.invEl.hidden) return;
    const list = this.invEl.querySelector('.list')!;
    const entries = [...this.game.picked.entries()];
    list.innerHTML = entries.length
      ? entries.map(([k, n]) => `<div class="row${k === 'repair_kit' ? ' usable' : ''}" data-key="${k}"><img src="${this.icon(k)}" alt=""><span>${item(k)?.name ?? k}${k === 'repair_kit' ? '（タップで今の道具を直す）' : ''}</span><b>×${n}</b></div>`).join('')
      : `<p>${t('inv.empty')}</p>`;
    list.querySelectorAll<HTMLElement>('.row.usable').forEach((row) => row.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.useRepairKit();
    }));
  }
}
