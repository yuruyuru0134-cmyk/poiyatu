// 実績と記録の画面（71 章）
import { t } from '../core/i18n';
import { ACHIEVEMENTS, STAT_KEYS } from '../gameplay/achievements';
import type { Game } from '../game';

export class AchScreen {
  private el = document.getElementById('achieve')!;
  constructor(private game: Game) {
    this.el.querySelector('[data-act="ac-close"]')!.addEventListener('click', () => this.close());
    this.el.addEventListener('click', (e) => { if (e.target === this.el) this.close(); });
  }
  get isOpen(): boolean { return !this.el.hidden; }
  open() { this.el.hidden = false; this.render(); }
  close() { this.el.hidden = true; }
  private render() {
    const a = this.game.ach;
    document.getElementById('ac-count')!.textContent = t('ach.count', { n: a.done.size, all: ACHIEVEMENTS.length });
    const list = document.getElementById('ac-list')!;
    list.innerHTML = '';
    for (const d of ACHIEVEMENTS) {
      const row = document.createElement('div');
      const ok = a.done.has(d.key);
      row.className = 'ac-row' + (ok ? ' ok' : '');
      row.innerHTML = '<b></b><span></span>';
      row.querySelector('b')!.textContent = (ok ? '🏆 ' : '・ ') + d.name;
      let desc = d.desc;
      if (d.stat && !ok) desc += `（${Math.min(a.stats[d.stat] ?? 0, d.count ?? 0)} / ${d.count}）`;
      row.querySelector('span')!.textContent = desc;
      list.appendChild(row);
    }
    const st = document.getElementById('ac-stats')!;
    st.innerHTML = '';
    for (const k of STAT_KEYS) {
      const v = a.stats[k] ?? 0;
      const p = document.createElement('p');
      p.textContent = `${t('stat.' + k)}：${k === 'playTicks' ? Math.floor(v / 1200) : Math.floor(v)}`;
      st.appendChild(p);
    }
  }
}
