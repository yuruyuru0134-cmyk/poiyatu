// 図鑑の画面（32 の 5章）。分類のタブ → 一覧 → 説明
import { t } from '../core/i18n';
import { CATS, ZUKAN_ENTRIES, learnLevel, type ZukanCat, type ZukanEntry } from '../gameplay/learn';
import { ANIMAL_DEFS } from '../entity/mobs';
import type { Game } from '../game';
import type { Hud } from './hud';

export class ZukanScreen {
  private el = document.getElementById('zukan')!;
  private tabs = document.getElementById('zk-tabs')!;
  private list = document.getElementById('zk-list')!;
  private detail = document.getElementById('zk-detail')!;
  private cat: ZukanCat = 'mineral';
  private sel: string | null = null;

  constructor(private hud: Hud, private game: Game) {
    this.el.querySelector('[data-act="zk-close"]')!.addEventListener('click', () => this.close());
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
  }

  open() { this.el.hidden = false; this.render(); }
  close() { this.el.hidden = true; }

  private icon(z: ZukanEntry): string | null {
    const k = z.items.find((i) => this.hud.icon(i)) ?? null;
    return k ? this.hud.icon(k) : null;
  }

  private render() {
    const found = this.game.discovered;
    document.getElementById('zk-count')!.textContent = t('zukan.count', { n: ZUKAN_ENTRIES.filter((z) => found.has(z.key)).length, all: ZUKAN_ENTRIES.length });
    this.tabs.innerHTML = '';
    for (const c of CATS) {
      const b = document.createElement('button');
      b.className = 'btn small' + (c === this.cat ? ' on' : '');
      b.textContent = t('zukan.cat.' + c);
      b.addEventListener('click', (e) => { e.stopPropagation(); this.cat = c; this.sel = null; this.render(); });
      this.tabs.appendChild(b);
    }
    this.list.innerHTML = '';
    for (const z of ZUKAN_ENTRIES.filter((x) => x.cat === this.cat)) {
      const known = found.has(z.key);
      const b = document.createElement('button');
      b.className = 'zk-item' + (z.key === this.sel ? ' sel' : '') + (known ? '' : ' unknown');
      const ic = known ? this.icon(z) : null;
      b.innerHTML = `<i${ic ? ` style="background-image:url(${ic})"` : ''}></i><span></span><b></b>`;
      b.querySelector('span')!.textContent = known ? z.name : t('zukan.unknown');
      b.querySelector('b')!.textContent = '★'.repeat(z.rarity);
      b.addEventListener('click', (e) => { e.stopPropagation(); this.sel = z.key; this.render(); });
      this.list.appendChild(b);
    }
    this.renderDetail();
  }

  private renderDetail() {
    this.detail.innerHTML = '';
    const z = ZUKAN_ENTRIES.find((x) => x.key === this.sel);
    if (!z) return;
    const known = this.game.discovered.has(z.key);
    const add = (tag: string, cls: string, text: string) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; this.detail.appendChild(e); };
    add('h3', 'zk-name', known ? `${z.name}　${'★'.repeat(z.rarity)}` : t('zukan.unknown'));
    if (!known) { add('p', 'zk-text', t('zukan.unknownText')); return; }
    if (z.legend) add('p', 'zk-legend', t('zukan.legend', { src: z.legend }));
    if (z.cat === 'creature') add('p', 'zk-meta', z.real ? t('zukan.real', { name: z.real }) : t('zukan.original'));
    if (z.formula) add('p', 'zk-meta', `${t('zukan.formula')}：${z.formula}`);
    if (z.mohs) add('p', 'zk-meta', `${t('zukan.mohs')}：${z.mohs}`);
    if (z.cat === 'creature' && ANIMAL_DEFS[z.key]) add('p', 'zk-meta', `体力 ${ANIMAL_DEFS[z.key].hp}`);
    add('p', 'zk-text', z.text[learnLevel()]);
  }
}
