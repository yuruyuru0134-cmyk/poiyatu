// 看板に文字を書く画面（61 章）。スマホのキーボードで打つ
import { t } from '../core/i18n';
import { SIGN_COLS, SIGN_LINES, fitSignText } from '../render/signs';

export class SignEditor {
  private el: HTMLDivElement;
  private area: HTMLTextAreaElement;
  private done: ((text: string | null) => void) | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.id = 'sign-editor';
    this.el.hidden = true;
    this.el.innerHTML = `<div class="se-card"><div class="se-title"></div><textarea rows="${SIGN_LINES}" maxlength="${SIGN_LINES * (SIGN_COLS + 1)}"></textarea><div class="se-hint"></div><div class="se-row"><button class="btn se-cancel"></button><button class="btn primary se-ok"></button></div></div>`;
    document.body.appendChild(this.el);
    this.area = this.el.querySelector('textarea')!;
    (this.el.querySelector('.se-title') as HTMLElement).textContent = t('sign.title');
    (this.el.querySelector('.se-hint') as HTMLElement).textContent = t('sign.hint', { lines: SIGN_LINES, cols: SIGN_COLS });
    (this.el.querySelector('.se-ok') as HTMLElement).textContent = t('sign.ok');
    (this.el.querySelector('.se-cancel') as HTMLElement).textContent = t('sign.cancel');
    this.el.querySelector('.se-ok')!.addEventListener('click', (e) => { e.stopPropagation(); this.finish(fitSignText(this.area.value)); });
    this.el.querySelector('.se-cancel')!.addEventListener('click', (e) => { e.stopPropagation(); this.finish(null); });
    // 画面の下の操作に、指の動きを通さない
    for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) this.el.addEventListener(ev, (e) => e.stopPropagation());
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  /** title・hint を変えれば、名札の名前を書く画面にも使える（71 章） */
  open(text: string, done: (text: string | null) => void, opt?: { title: string; hint: string }) {
    (this.el.querySelector('.se-title') as HTMLElement).textContent = opt?.title ?? t('sign.title');
    (this.el.querySelector('.se-hint') as HTMLElement).textContent = opt?.hint ?? t('sign.hint', { lines: SIGN_LINES, cols: SIGN_COLS });
    this.done = done;
    this.area.value = text;
    this.el.hidden = false;
    setTimeout(() => this.area.focus(), 50);
  }

  private finish(v: string | null) {
    this.el.hidden = true;
    this.area.blur();
    const d = this.done;
    this.done = null;
    d?.(v);
  }
}
